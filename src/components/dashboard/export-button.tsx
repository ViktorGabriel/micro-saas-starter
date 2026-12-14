"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { buttonClass } from "@/components/ui/button";

/**
 * Exportação em CSV é um recurso Pro. A API também bloqueia (403 PLAN_REQUIRED),
 * então esconder o botão é só conveniência — a regra vive no servidor.
 */
export function ExportButton({ canExport }: { canExport: boolean }) {
  const searchParams = useSearchParams();

  if (!canExport) {
    return (
      <Link href="/pricing" className={buttonClass({ variant: "secondary", size: "sm" })}>
        Exportar CSV (Pro)
      </Link>
    );
  }

  const params = new URLSearchParams(searchParams.toString());
  params.delete("page");
  const qs = params.toString();
  return (
    <a href={`/api/customers/export${qs ? `?${qs}` : ""}`} className={buttonClass({ variant: "secondary", size: "sm" })} download>
      Exportar CSV
    </a>
  );
}
