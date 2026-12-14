import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { Errors } from "@/lib/errors";

export const SIGNATURE_HEADER = "x-webhook-signature";
const TOLERANCE_SECONDS = 5 * 60;

function hmac(secret: string, timestamp: number, payload: string) {
  return createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
}

/**
 * Assina o corpo no formato `t=<unix>,v1=<hex>` (o mesmo esquema do Stripe),
 * cobrindo timestamp + corpo para impedir replay e adulteração.
 */
export function signPayload(payload: string, secret: string, timestamp = Math.floor(Date.now() / 1000)) {
  return `t=${timestamp},v1=${hmac(secret, timestamp, payload)}`;
}

/** Verifica a assinatura em tempo constante e rejeita eventos fora da janela de 5 minutos. */
export function verifySignature(payload: string, header: string | null, secret: string) {
  if (!header) throw Errors.invalidSignature("Cabeçalho de assinatura ausente.");

  const parts = Object.fromEntries(
    header.split(",").map((part) => {
      const [key, ...rest] = part.trim().split("=");
      return [key, rest.join("=")];
    }),
  );
  const timestamp = Number(parts.t);
  const provided = parts.v1;
  if (!Number.isInteger(timestamp) || !provided) {
    throw Errors.invalidSignature("Cabeçalho de assinatura malformado.");
  }
  if (Math.abs(Date.now() / 1000 - timestamp) > TOLERANCE_SECONDS) {
    throw Errors.invalidSignature("Evento fora da janela de tolerância (5 min).");
  }

  const expected = Buffer.from(hmac(secret, timestamp, payload), "hex");
  const received = Buffer.from(provided, "hex");
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
    throw Errors.invalidSignature();
  }
}
