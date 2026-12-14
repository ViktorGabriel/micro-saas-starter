import "server-only";
import { getDb } from "@/lib/db";
import { Errors } from "@/lib/errors";

/**
 * Busca uma sessão de checkout do usuário que ainda aceita pagamento.
 * Sessões de outro usuário respondem 404 (não revelamos que existem).
 */
export async function getOpenCheckoutSession(id: string, userId: string) {
  const db = getDb();
  const checkout = await db.checkoutSession.findUnique({ where: { id } });
  if (!checkout || checkout.userId !== userId) throw Errors.notFound("Sessão de checkout não encontrada.");

  if (checkout.status === "COMPLETED") throw Errors.conflict("Este checkout já foi pago.");
  if (checkout.status === "EXPIRED" || checkout.expiresAt < new Date()) {
    if (checkout.status !== "EXPIRED") {
      await db.checkoutSession.update({ where: { id }, data: { status: "EXPIRED" } });
    }
    throw Errors.gone("Este checkout expirou. Volte aos planos e comece de novo.");
  }
  // FAILED continua pagável: o usuário pode tentar outro cartão na mesma sessão.
  if (checkout.status === "FAILED") {
    await db.checkoutSession.update({ where: { id }, data: { status: "PENDING" } });
  }
  return checkout;
}
