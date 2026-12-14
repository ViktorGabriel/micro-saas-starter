"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { signupAction } from "../actions";

export function SignupForm({ next }: { next?: string }) {
  const [state, formAction] = useActionState(signupAction, { status: "idle" });
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4" noValidate>
      {state.status === "error" && !state.fieldErrors ? <Alert tone="danger">{state.message}</Alert> : null}
      <input type="hidden" name="next" value={next ?? "/dashboard"} />
      <Field label="Nome" name="name" autoComplete="name" required defaultValue={state.values?.name} errors={errors.name} />
      <Field
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        errors={errors.email}
      />
      <Field
        label="Senha"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        hint="Mínimo de 8 caracteres, com letras e números."
        errors={errors.password}
      />
      <SubmitButton pendingLabel="Criando conta..." className="mt-2 w-full">
        Criar conta
      </SubmitButton>
    </form>
  );
}
