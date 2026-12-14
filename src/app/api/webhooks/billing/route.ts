import { ok, withApiHandler } from "@/lib/api";
import { SIGNATURE_HEADER } from "@/lib/billing/signature";
import { handleWebhook } from "@/lib/billing/webhook";

/**
 * Endpoint de webhook do provedor de pagamento (mockado).
 * - Lê o corpo CRU: a assinatura HMAC é calculada sobre os bytes exatos.
 * - Responde 2xx para eventos novos e duplicados (o provedor para de reenviar).
 * - Responde 401 para assinatura inválida e 422 para payload fora do schema.
 * Veja o README para testar com curl + openssl.
 */
export const POST = withApiHandler(async (request) => {
  const rawBody = await request.text();
  const result = await handleWebhook(rawBody, request.headers.get(SIGNATURE_HEADER));
  return ok({ received: true, ...result });
});
