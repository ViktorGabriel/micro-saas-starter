"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { apiFetch, ApiClientError } from "@/lib/api-client";

/** Cria a sessão de checkout e leva o usuário até a página de pagamento. */
export function SubscribeButton({ className, variant = "primary" }: { className?: string; variant?: "primary" | "secondary" }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function subscribe() {
    setError(null);
    startTransition(async () => {
      try {
        const { url } = await apiFetch<{ url: string }>("/api/checkout", { method: "POST", json: { plan: "PRO" } });
        router.push(url);
      } catch (err) {
        if (err instanceof ApiClientError && err.code === "UNAUTHORIZED") {
          router.push("/signup?next=/pricing");
          return;
        }
        if (err instanceof ApiClientError && err.code === "CONFLICT") {
          router.push("/dashboard/billing");
          return;
        }
        setError(err instanceof Error ? err.message : "Não foi possível iniciar o checkout.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <Button onClick={subscribe} disabled={isPending} size="lg" variant={variant} className={className}>
        {isPending ? "Abrindo checkout..." : "Assinar o Pro"}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-[#ffb4ab]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
