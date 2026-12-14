import { ok, parseJson, withApiHandler } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { CHECKOUT_TTL_MINUTES, CURRENCY, PLANS } from "@/lib/billing/plans";
import { getDb } from "@/lib/db";
import { Errors } from "@/lib/errors";
import { createCheckoutSchema } from "@/lib/validations/billing";

/** Cria uma sessão de checkout (como o Stripe Checkout) e devolve a URL de pagamento. */
export const POST = withApiHandler(async (request) => {
  const user = await requireApiUser();
  const { plan } = await parseJson(request, createCheckoutSchema);

  if (user.plan === plan) throw Errors.conflict("Você já está no plano Pro.");

  const session = await getDb().checkoutSession.create({
    data: {
      userId: user.id,
      plan,
      amountCents: PLANS[plan].priceCents,
      currency: CURRENCY,
      expiresAt: new Date(Date.now() + CHECKOUT_TTL_MINUTES * 60 * 1000),
    },
    select: { id: true },
  });

  return ok({ checkoutSessionId: session.id, url: `/checkout/${session.id}` }, { status: 201 });
});
