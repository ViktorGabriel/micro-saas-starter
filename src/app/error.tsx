"use client";

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-start justify-center gap-4 px-6">
      <h1 className="text-2xl font-semibold">Não foi possível carregar esta página.</h1>
      <p className="text-muted">
        Tente de novo. Se o problema continuar, informe o código abaixo ao suporte.
      </p>
      {error.digest ? <code className="rounded-control bg-ink/5 px-2 py-1 text-xs text-muted">{error.digest}</code> : null}
      <div className="flex gap-2">
        <Button onClick={reset}>Tentar de novo</Button>
        <ButtonLink href="/" variant="secondary">
          Ir para o início
        </ButtonLink>
      </div>
    </main>
  );
}
