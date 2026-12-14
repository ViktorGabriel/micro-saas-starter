"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api-client";

export function CancelSubscriptionButton() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function cancel() {
    setError(null);
    startTransition(async () => {
      try {
        await apiFetch("/api/billing/cancel", { method: "POST" });
        setConfirming(false);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Não foi possível cancelar a assinatura.");
      }
    });
  }

  if (!confirming) {
    return (
      <Button variant="danger" size="sm" onClick={() => setConfirming(true)}>
        Cancelar assinatura
      </Button>
    );
  }

  return (
    <div className="flex flex-col items-end gap-2" role="group" aria-label="Confirmar cancelamento">
      <p className="text-sm text-ink">Voltar para o Free agora? Seus dados continuam salvos.</p>
      <div className="flex gap-2">
        <Button variant="ghost" size="sm" onClick={() => setConfirming(false)} disabled={isPending}>
          Manter o Pro
        </Button>
        <Button variant="danger" size="sm" onClick={cancel} disabled={isPending}>
          {isPending ? "Cancelando..." : "Cancelar assinatura"}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
