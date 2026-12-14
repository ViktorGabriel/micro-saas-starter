import type { Metadata } from "next";
import Link from "next/link";
import { MrrChart, NewCustomersChart, NewCustomersTable } from "@/components/dashboard/charts";
import { CustomerFilters } from "@/components/dashboard/customer-filters";
import { CustomersTable } from "@/components/dashboard/customers-table";
import { ExportButton } from "@/components/dashboard/export-button";
import { MetricCard } from "@/components/dashboard/metric-card";
import { requireUser } from "@/lib/auth/session";
import { PLAN_LIMITS } from "@/lib/billing/plans";
import { getDashboardData, listCustomers, type Metric } from "@/lib/dashboard";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { parseCustomerFilters } from "@/lib/validations/customers";

export const metadata: Metadata = { title: "Visão geral" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function relativeChange({ value, previous }: Metric) {
  return previous === 0 ? null : (value - previous) / previous;
}

export default async function DashboardPage({ searchParams }: Props) {
  const user = await requireUser();
  const filters = parseCustomerFilters(await searchParams);
  const limits = PLAN_LIMITS[user.plan];

  const [{ metrics, series }, customers] = await Promise.all([
    getDashboardData(user.id, limits.historyMonths),
    listCustomers(user.id, filters),
  ]);
  const firstName = user.name.split(" ")[0];
  const churnDelta = metrics.churnRate.value - metrics.churnRate.previous;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight">Olá, {firstName}</h1>
        <p className="text-muted">Como sua receita recorrente se comportou nos últimos 30 dias.</p>
      </header>

      <section aria-label="Métricas principais" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          emphasis
          label="Receita recorrente mensal"
          value={formatCurrency(metrics.mrrCents.value)}
          change={relativeChange(metrics.mrrCents)}
          comparison="vs. 30 dias atrás"
        />
        <MetricCard
          label="Clientes pagantes"
          value={formatNumber(metrics.activeCustomers.value)}
          change={relativeChange(metrics.activeCustomers)}
          comparison="vs. 30 dias atrás"
        />
        <MetricCard
          label="Novos clientes (30 dias)"
          value={formatNumber(metrics.newCustomers.value)}
          change={relativeChange(metrics.newCustomers)}
          comparison="vs. os 30 dias anteriores"
        />
        <MetricCard
          label="Taxa de cancelamento (30 dias)"
          value={formatPercent(metrics.churnRate.value)}
          change={metrics.churnRate.previous === 0 ? null : churnDelta}
          higherIsBetter={false}
          changeUnit="points"
          comparison="vs. os 30 dias anteriores"
        />
      </section>

      <section aria-label="Gráficos" className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <div className="rounded-panel bg-surface p-5 ring-1 ring-line xl:col-span-3">
          <ChartHeader title="Receita recorrente por mês" months={limits.historyMonths} isPro={user.plan === "PRO"} />
          <MrrChart data={series} />
        </div>
        <div className="rounded-panel bg-surface p-5 ring-1 ring-line xl:col-span-2">
          <ChartHeader title="Novos clientes por faixa" months={limits.historyMonths} isPro={user.plan === "PRO"} />
          <NewCustomersChart data={series} />
          <NewCustomersTable data={series} />
        </div>
      </section>

      <section aria-labelledby="customers-heading" className="rounded-panel bg-surface p-5 ring-1 ring-line">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h2 id="customers-heading" className="text-lg font-semibold">
            Clientes
          </h2>
          <ExportButton canExport={limits.csvExport} />
        </div>
        <CustomerFilters />
        <div className="mt-4">
          <CustomersTable
            items={customers.items}
            total={customers.total}
            page={Math.min(filters.page, customers.pageCount)}
            pageCount={customers.pageCount}
            filters={filters}
          />
        </div>
      </section>
    </div>
  );
}

function ChartHeader({ title, months, isPro }: { title: string; months: number; isPro: boolean }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="text-xs text-muted">
        Últimos {months} meses
        {isPro ? null : (
          <>
            {". "}
            <Link href="/pricing" className="font-medium text-brand underline-offset-4 hover:underline">
              Ver 12 meses no Pro
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
