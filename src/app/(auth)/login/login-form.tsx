"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { loginAction } from "../actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction] = useActionState(loginAction, { status: "idle" });
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4" noValidate>
      {state.status === "error" && !state.fieldErrors ? <Alert tone="danger">{state.message}</Alert> : null}
      <input type="hidden" name="next" value={next ?? "/dashboard"} />
      <Field
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        errors={errors.email}
      />
      <Field label="Senha" name="password" type="password" autoComplete="current-password" required errors={errors.password} />
      <SubmitButton pendingLabel="Entrando..." className="mt-2 w-full">
        Entrar
      </SubmitButton>
      <p className="text-xs text-muted">
        Quer só explorar? Use <span className="font-medium text-ink">demo@exemplo.com</span> e a senha{" "}
        <span className="font-medium text-ink">demo12345</span> (depois de rodar o seed).
      </p>
    </form>
  );
}
