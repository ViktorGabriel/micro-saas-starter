"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { z } from "zod";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import type { FieldErrors } from "@/lib/errors";
import { cardSchema } from "@/lib/validations/billing";

function formatCardNumber(value: string) {
  return value
    .replace(/\D/g, "")
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiry(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

type Props = { sessionId: string; amountLabel: string; defaultName: string };

/**
 * O mesmo schema Zod valida aqui (feedback imediato) e na API (a validação que vale).
 */
export function CheckoutForm({ sessionId, amountLabel, defaultName }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [number, setNumber] = useState("4242 4242 4242 4242");
  const [expiry, setExpiry] = useState("12/30");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;

    const parsed = cardSchema.safeParse(values);
    if (!parsed.success) {
      setFieldErrors(z.flattenError(parsed.error).fieldErrors);
      return;
    }
    setFieldErrors({});

    startTransition(async () => {
      try {
        const result = await apiFetch<{ redirectTo: string }>(`/api/checkout/${sessionId}/confirm`, {
          method: "POST",
          json: values,
        });
        router.push(result.redirectTo);
        router.refresh();
      } catch (error) {
        if (error instanceof ApiClientError && error.fieldErrors) {
          setFieldErrors(error.fieldErrors);
        }
        setFormError(error instanceof Error ? error.message : "Não foi possível concluir o pagamento.");
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4" noValidate>
      {formError ? <Alert tone="danger">{formError}</Alert> : null}
      <Field label="Nome no cartão" name="cardholder" autoComplete="cc-name" defaultValue={defaultName} errors={fieldErrors.cardholder} />
      <Field
        label="Número do cartão"
        name="number"
        inputMode="numeric"
        autoComplete="cc-number"
        value={number}
        onChange={(event) => setNumber(formatCardNumber(event.target.value))}
        errors={fieldErrors.number}
      />
      <div className="grid grid-cols-2 gap-4">
        <Field
          label="Validade"
          name="expiry"
          placeholder="MM/AA"
          inputMode="numeric"
          autoComplete="cc-exp"
          value={expiry}
          onChange={(event) => setExpiry(formatExpiry(event.target.value))}
          errors={fieldErrors.expiry}
        />
        <Field label="CVC" name="cvc" inputMode="numeric" autoComplete="cc-csc" maxLength={4} defaultValue="123" errors={fieldErrors.cvc} />
      </div>
      <Button type="submit" size="lg" disabled={isPending} className="mt-2 w-full">
        {isPending ? "Processando pagamento..." : `Pagar ${amountLabel}`}
      </Button>
    </form>
  );
}
