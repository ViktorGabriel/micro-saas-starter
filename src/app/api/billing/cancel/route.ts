import { ok, withApiHandler } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { cancelSubscription } from "@/lib/billing/mock-provider";
import { getDb } from "@/lib/db";
import { Errors } from "@/lib/errors";

/** Pede ao provedor o cancelamento; o downgrade acontece via webhook `subscription.canceled`. */
export const POST = withApiHandler(async () => {
  const user = await requireApiUser();
  const subscription = await getDb().subscription.findUnique({ where: { userId: user.id } });
  if (!subscription || subscription.status === "CANCELED") {
    throw Errors.conflict("Você não tem uma assinatura ativa para cancelar.");
  }

  await cancelSubscription({ subscriptionId: subscription.providerSubscriptionId, userId: user.id });
  return ok({ status: "canceled" });
});
