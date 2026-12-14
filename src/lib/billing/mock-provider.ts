import "server-only";
import { randomUUID } from "node:crypto";
import { BILLING_PERIOD_DAYS } from "@/lib/billing/plans";
import { signPayload } from "@/lib/billing/signature";
import { handleWebhook, type WebhookResult } from "@/lib/billing/webhook";
import { getEnv } from "@/lib/env";
import type { WebhookEvent } from "@/lib/validations/billing";

/**
 * Provedor de pagamento SIMULADO. Ele faz o papel do Stripe/Mercado Pago/Asaas:
 * decide se o cartão passa e entrega um webhook assinado. Para integrar um
 * provedor real, substitua este arquivo pela SDK dele e mantenha /api/webhooks/billing.
 *
 * Cartões de teste:
 *   4242 4242 4242 4242 -> aprovado
 *   4000 0000 0000 0002 -> recusado (cartão recusado pelo emissor)
 *   4000 0000 0000 9995 -> recusado (saldo insuficiente)
 */
const DECLINES: Record<string, string> = {
  "4000000000000002": "Cartão recusado pelo emissor.",
  "4000000000009995": "Saldo insuficiente.",
};

type ChargeInput = {
  checkoutSessionId: string;
  userId: string;
  plan: "PRO";
  amountCents: number;
  currency: string;
  cardNumber: string;
};

export type ChargeResult =
  | { status: "succeeded"; paymentId: string; webhook: WebhookResult }
  | { status: "failed"; paymentId: string; reason: string; webhook: WebhookResult };

const providerId = (prefix: string) => `${prefix}_${randomUUID().replaceAll("-", "").slice(0, 24)}`;

export async function chargeCard(input: ChargeInput): Promise<ChargeResult> {
  const paymentId = providerId("pay");
  const cardLast4 = input.cardNumber.slice(-4);
  const declineReason = DECLINES[input.cardNumber];

  if (declineReason) {
    const webhook = await deliver({
      id: providerId("evt"),
      createdAt: new Date().toISOString(),
      type: "payment.failed",
      data: {
        checkoutSessionId: input.checkoutSessionId,
        userId: input.userId,
        amountCents: input.amountCents,
        currency: input.currency,
        paymentId,
        cardLast4,
        reason: declineReason,
      },
    });
    return { status: "failed", paymentId, reason: declineReason, webhook };
  }

  const periodEnd = new Date(Date.now() + BILLING_PERIOD_DAYS * 24 * 60 * 60 * 1000);
  const webhook = await deliver({
    id: providerId("evt"),
    createdAt: new Date().toISOString(),
    type: "checkout.completed",
    data: {
      checkoutSessionId: input.checkoutSessionId,
      userId: input.userId,
      plan: input.plan,
      amountCents: input.amountCents,
      currency: input.currency,
      paymentId,
      subscriptionId: providerId("sub"),
      cardLast4,
      currentPeriodEnd: periodEnd.toISOString(),
    },
  });
  return { status: "succeeded", paymentId, webhook };
}

export async function cancelSubscription(input: { subscriptionId: string; userId: string }) {
  return deliver({
    id: providerId("evt"),
    createdAt: new Date().toISOString(),
    type: "subscription.canceled",
    data: input,
  });
}

/**
 * "Entrega" o webhook: serializa, assina com WEBHOOK_SECRET e passa pelo mesmo
 * handler usado por POST /api/webhooks/billing (verificação de assinatura incluída).
 * É síncrono para a demo ficar determinística; um provedor real faria um POST HTTP.
 */
async function deliver(event: WebhookEvent): Promise<WebhookResult> {
  const body = JSON.stringify(event);
  const signature = signPayload(body, getEnv().WEBHOOK_SECRET);
  return handleWebhook(body, signature);
}
