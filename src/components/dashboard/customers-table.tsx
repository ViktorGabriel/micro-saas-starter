import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import type { CustomerFilters } from "@/lib/validations/customers";

type Customer = {
  id: string;
  name: string;
  email: string;
  company: string;
  status: "ACTIVE" | "TRIAL" | "CHURNED";
  tier: "STARTER" | "GROWTH" | "SCALE";
  mrrCents: number;
  createdAt: Date;
};

const STATUS = {
  ACTIVE: { label: "Ativo", tone: "success" },
  TRIAL: { label: "Em teste", tone: "brand" },
  CHURNED: { label: "Cancelado", tone: "neutral" },
} as const;

const TIER_LABEL = { STARTER: "Starter", GROWTH: "Growth", SCALE: "Scale" } as const;

type Props = {
  items: Customer[];
  total: number;
  page: number;
  pageCount: number;
  filters: CustomerFilters;
};

function pageHref(filters: CustomerFilters, page: number) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status) params.set("status", filters.status);
  if (filters.tier) params.set("tier", filters.tier);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/dashboard?${qs}` : "/dashboard";
}

export function CustomersTable({ items, total, page, pageCount, filters }: Props) {
  const hasFilters = Boolean(filters.q || filters.status || filters.tier);

  if (items.length === 0) {
    return (
      <div className="rounded-control border border-dashed border-line-strong px-6 py-12 text-center">
        <p className="font-medium text-ink">{hasFilters ? "Nenhum cliente com esses filtros." : "Nenhum cliente ainda."}</p>
        <p className="mt-1 text-sm text-muted">
          {hasFilters ? (
            <>
              Ajuste a busca ou{" "}
              <Link href="/dashboard" className="font-medium text-brand underline-offset-4 hover:underline" scroll={false}>
                limpe os filtros
              </Link>
              .
            </>
          ) : (
            "Clientes aparecem aqui assim que se cadastrarem no seu produto."
          )}
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="-mx-4 overflow-x-auto sm:mx-0">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="text-xs text-muted">
            <tr className="border-b border-line">
              <th scope="col" className="px-4 py-2.5 font-medium sm:pl-0">Cliente</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Faixa</th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">MRR</th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium sm:pr-0">Desde</th>
            </tr>
          </thead>
          <tbody>
            {items.map((customer) => (
              <tr key={customer.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 sm:pl-0">
                  <p className="font-medium text-ink">{customer.name}</p>
                  <p className="text-xs text-muted">
                    {customer.company}, {customer.email}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={STATUS[customer.status].tone}>{STATUS[customer.status].label}</Badge>
                </td>
                <td className="px-4 py-3 text-muted">{TIER_LABEL[customer.tier]}</td>
                <td className={cn("tabular px-4 py-3 text-right", customer.status === "ACTIVE" ? "text-ink" : "text-muted")}>
                  {customer.status === "ACTIVE" ? formatCurrency(customer.mrrCents) : "—"}
                </td>
                <td className="tabular px-4 py-3 text-right text-muted sm:pr-0">{formatDate(customer.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <nav aria-label="Paginação" className="mt-4 flex items-center justify-between gap-4 text-sm">
        <p className="text-muted">
          {formatNumber(total)} {total === 1 ? "cliente" : "clientes"}, página {page} de {pageCount}
        </p>
        <div className="flex gap-2">
          <PageLink href={pageHref(filters, page - 1)} disabled={page <= 1}>
            Anterior
          </PageLink>
          <PageLink href={pageHref(filters, page + 1)} disabled={page >= pageCount}>
            Próxima
          </PageLink>
        </div>
      </nav>
    </div>
  );
}

function PageLink({ href, disabled, children }: { href: string; disabled: boolean; children: React.ReactNode }) {
  const className = "rounded-control px-3 py-1.5 ring-1 ring-inset ring-line-strong";
  if (disabled) {
    return (
      <span aria-disabled="true" className={cn(className, "text-muted/60")}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href} scroll={false} className={cn(className, "text-ink hover:bg-canvas")}>
      {children}
    </Link>
  );
}
