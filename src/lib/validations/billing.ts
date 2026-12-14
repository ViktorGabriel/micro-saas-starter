import { z } from "zod";

export const planSchema = z.enum(["FREE", "PRO"]);

export const createCheckoutSchema = z.object({
  plan: z.literal("PRO", { error: "Só é possível assinar o plano Pro." }),
});

/** Algoritmo de Luhn: rejeita números de cartão digitados errado antes de "cobrar". */
function passesLuhn(digits: string) {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return sum % 10 === 0;
}

export const cardSchema = z.object({
  cardholder: z
    .string({ error: "Informe o nome impresso no cartão." })
    .trim()
    .min(3, "Informe o nome impresso no cartão.")
    .max(60, "O nome pode ter no máximo 60 caracteres."),
  number: z
    .string({ error: "Informe o número do cartão." })
    .transform((value) => value.replace(/\s+/g, ""))
    .pipe(
      z
        .string()
        .regex(/^\d{13,19}$/, "O número do cartão tem de 13 a 19 dígitos.")
        .refine(passesLuhn, "Esse número de cartão não é válido. Confira os dígitos."),
    ),
  expiry: z
    .string({ error: "Informe a validade." })
    .trim()
    .regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Use o formato MM/AA.")
    .refine((value) => {
      const [mm, yy] = value.split("/").map(Number) as [number, number];
      const endOfMonth = new Date(2000 + yy, mm, 0, 23, 59, 59);
      return endOfMonth >= new Date();
    }, "Este cartão está vencido."),
  cvc: z
    .string({ error: "Informe o código de segurança." })
    .trim()
    .regex(/^\d{3,4}$/, "O código de segurança tem 3 ou 4 dígitos."),
});

export type CardInput = z.input<typeof cardSchema>;

/* ------------------------------------------------------------------ */
/* Webhook: envelope + eventos tipados (discriminated union por `type`) */
/* ------------------------------------------------------------------ */

const checkoutCompleted = z.object({
  type: z.literal("checkout.completed"),
  data: z.object({
    checkoutSessionId: z.string().min(1),
    userId: z.string().min(1),
    plan: planSchema,
    amountCents: z.number().int().positive(),
    currency: z.string().length(3),
    paymentId: z.string().min(1),
    subscriptionId: z.string().min(1),
    cardLast4: z.string().regex(/^\d{4}$/),
    currentPeriodEnd: z.iso.datetime(),
  }),
});

const paymentFailed = z.object({
  type: z.literal("payment.failed"),
  data: z.object({
    checkoutSessionId: z.string().min(1),
    userId: z.string().min(1),
    amountCents: z.number().int().positive(),
    currency: z.string().length(3),
    paymentId: z.string().min(1),
    cardLast4: z.string().regex(/^\d{4}$/),
    reason: z.string().min(1),
  }),
});

const subscriptionCanceled = z.object({
  type: z.literal("subscription.canceled"),
  data: z.object({
    subscriptionId: z.string().min(1),
    userId: z.string().min(1),
  }),
});

export const webhookEventSchema = z
  .object({
    id: z.string().min(1),
    createdAt: z.iso.datetime(),
  })
  .and(z.discriminatedUnion("type", [checkoutCompleted, paymentFailed, subscriptionCanceled]));

export type WebhookEvent = z.infer<typeof webhookEventSchema>;
export type WebhookEventType = WebhookEvent["type"];
