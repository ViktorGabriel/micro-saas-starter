import { ok, parseJson, withApiHandler } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { getOpenCheckoutSession } from "@/lib/billing/checkout";
import { chargeCard } from "@/lib/billing/mock-provider";
import { Errors } from "@/lib/errors";
import { cardSchema } from "@/lib/validations/billing";

/**
 * Confirma o pagamento de uma sessão de checkout. O cartão é validado com Zod,
 * enviado ao provedor simulado e nunca é salvo (só os 4 últimos dígitos).
 * O plano do usuário só muda quando o webhook `checkout.completed` é processado.
 */
export const POST = withApiHandler<{ sessionId: string }>(async (request, { params }) => {
  const user = await requireApiUser();
  const { sessionId } = await params;
  const card = await parseJson(request, cardSchema);
  const checkout = await getOpenCheckoutSession(sessionId, user.id);

  const result = await chargeCard({
    checkoutSessionId: checkout.id,
    userId: user.id,
    plan: "PRO",
    amountCents: checkout.amountCents,
    currency: checkout.currency,
    cardNumber: card.number,
  });

  if (result.status === "failed") {
    throw Errors.paymentFailed(`${result.reason} Nenhum valor foi cobrado. Tente outro cartão.`);
  }
  return ok({ status: "succeeded", paymentId: result.paymentId, redirectTo: "/dashboard/billing?checkout=success" });
});
