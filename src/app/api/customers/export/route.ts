import { withApiHandler } from "@/lib/api";
import { requireApiUser } from "@/lib/auth/session";
import { PLAN_LIMITS } from "@/lib/billing/plans";
import { exportCustomers } from "@/lib/dashboard";
import { Errors } from "@/lib/errors";
import { customerFiltersSchema } from "@/lib/validations/customers";

function csvCell(value: string | number | null) {
  if (value === null) return "";
  const text = String(value);
  // Aspas duplas escapadas e prefixo contra injeção de fórmulas no Excel/Sheets.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n;]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** CSV dos clientes com os mesmos filtros da tabela. Recurso exclusivo do plano Pro. */
export const GET = withApiHandler(async (request) => {
  const user = await requireApiUser();
  if (!PLAN_LIMITS[user.plan].csvExport) throw Errors.planRequired("Exportar CSV faz parte do plano Pro.");

  const params = Object.fromEntries(request.nextUrl.searchParams);
  const { q, status, tier } = customerFiltersSchema.parse({ ...params, status: params.status || undefined, tier: params.tier || undefined });
  const rows = await exportCustomers(user.id, { q, status, tier });

  const header = ["nome", "email", "empresa", "status", "faixa", "mrr_centavos", "criado_em", "cancelado_em"];
  const lines = rows.map((row) =>
    [row.name, row.email, row.company, row.status, row.tier, row.mrrCents, row.createdAt.toISOString(), row.churnedAt?.toISOString() ?? null]
      .map(csvCell)
      .join(","),
  );
  const csv = `﻿${[header.join(","), ...lines].join("\n")}\n`;
  const date = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="clientes-${date}.csv"`,
      "cache-control": "no-store",
    },
  });
});
