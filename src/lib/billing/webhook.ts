import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { verifySignature } from "@/lib/billing/signature";
import { getDb } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { Errors } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { webhookEventSchema, type WebhookEvent } from "@/lib/validations/billing";

type TransactionClient = Prisma.TransactionClient;

export type WebhookResult = { eventId: string; type: WebhookEvent["type"]; duplicate: boolean };

/**
 * Ponto de entrada único para eventos do provedor de pagamento:
 * 1. verifica a assinatura HMAC sobre o corpo cru;
 * 2. valida o evento com Zod;
 * 3. aplica os efeitos em uma transação, registrando o id do evento para
 *    que reentregas (o provedor reenvia em caso de timeout) sejam ignoradas.
 */
export async function handleWebhook(rawBody: string, signatureHeader: string | null): Promise<WebhookResult> {
  verifySignature(rawBody, signatureHeader, getEnv().WEBHOOK_SECRET);

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    throw Errors.badRequest("O corpo do webhook precisa ser um JSON válido.");
  }
  const event = webhookEventSchema.parse(json);

  const alreadyProcessed = await getDb().webhookEvent.findUnique({ where: { id: event.id }, select: { id: true } });
  if (alreadyProcessed) {
    logger.info("Webhook duplicado ignorado", { eventId: event.id, type: event.type });
    return { eventId: event.id, type: event.type, duplicate: true };
  }

  try {
    await getDb().$transaction(async (tx) => {
      await tx.webhookEvent.create({
        data: { id: event.id, type: event.type, payload: rawBody },
      });
      await applyEvent(tx, event);
    });
  } catch (error) {
    // Corrida: duas entregas simultâneas do mesmo evento. A chave primária garante que só uma aplica.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      logger.info("Webhook duplicado ignorado", { eventId: event.id, type: event.type });
      return { eventId: event.id, type: event.type, duplicate: true };
    }
    throw error;
  }

  logger.info("Webhook processado", { eventId: event.id, type: event.type });
  return { eventId: event.id, type: event.type, duplicate: false };
}

async function applyEvent(tx: TransactionClient, event: WebhookEvent) {
  switch (event.type) {
    case "checkout.completed": {
      const { data } = event;
      const checkout = await tx.checkoutSession.findUnique({ where: { id: data.checkoutSessionId } });
      if (!checkout || checkout.userId !== data.userId) {
        throw Errors.notFound("Sessão de checkout do evento não encontrada.");
      }
      const currentPeriodEnd = new Date(data.currentPeriodEnd);

      await tx.checkoutSession.update({
        where: { id: checkout.id },
        data: { status: "COMPLETED", completedAt: new Date() },
      });
      await tx.payment.create({
        data: {
          userId: data.userId,
          checkoutSessionId: checkout.id,
          providerPaymentId: data.paymentId,
          amountCents: data.amountCents,
          currency: data.currency,
          status: "SUCCEEDED",
          cardLast4: data.cardLast4,
        },
      });
      await tx.subscription.upsert({
        where: { userId: data.userId },
        create: {
          userId: data.userId,
          plan: data.plan,
          status: "ACTIVE",
          providerSubscriptionId: data.subscriptionId,
          currentPeriodEnd,
        },
        update: {
          plan: data.plan,
          status: "ACTIVE",
          providerSubscriptionId: data.subscriptionId,
          currentPeriodEnd,
          canceledAt: null,
        },
      });
      await tx.user.update({ where: { id: data.userId }, data: { plan: data.plan } });
      return;
    }

    case "payment.failed": {
      const { data } = event;
      await tx.checkoutSession.updateMany({
        where: { id: data.checkoutSessionId, userId: data.userId, status: "PENDING" },
        data: { status: "FAILED" },
      });
      await tx.payment.create({
        data: {
          userId: data.userId,
          checkoutSessionId: data.checkoutSessionId,
          providerPaymentId: data.paymentId,
          amountCents: data.amountCents,
          currency: data.currency,
          status: "FAILED",
          cardLast4: data.cardLast4,
          failureReason: data.reason,
        },
      });
      return;
    }

    case "subscription.canceled": {
      const { data } = event;
      const updated = await tx.subscription.updateMany({
        where: { providerSubscriptionId: data.subscriptionId, userId: data.userId },
        data: { status: "CANCELED", canceledAt: new Date() },
      });
      if (updated.count === 0) throw Errors.notFound("Assinatura do evento não encontrada.");
      await tx.user.update({ where: { id: data.userId }, data: { plan: "FREE" } });
      return;
    }
  }
}
