"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import { formatCurrency, formatCurrencyCompact, formatMonthLong, formatMonthShort, formatNumber } from "@/lib/format";
import type { MonthPoint } from "@/lib/dashboard";

/*
 * Cores por função (ver skill de dataviz):
 *  - MRR é uma série única -> azul da rampa (series-1), sem legenda.
 *  - Novos clientes por faixa são categorias -> slots 1, 2 e 3 em ordem fixa,
 *    validados para daltonismo; a legenda nomeia cada cor e a tabela abaixo é a visão textual.
 */
const TIERS = [
  { key: "STARTER", label: "Starter", color: "var(--color-series-1)" },
  { key: "GROWTH", label: "Growth", color: "var(--color-series-2)" },
  { key: "SCALE", label: "Scale", color: "var(--color-series-3)" },
] as const;

const axisTick = { fill: "var(--color-muted)", fontSize: 12 };
const chartStyle = { width: "100%", height: 260 } as const;

function TooltipShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-w-40 rounded-control bg-surface px-3 py-2 text-sm shadow-lg ring-1 ring-line">
      <p className="mb-1 font-medium text-ink">{title}</p>
      {children}
    </div>
  );
}

function MrrTooltip({ active, payload }: TooltipContentProps) {
  const point = payload?.[0]?.payload as MonthPoint | undefined;
  if (!active || !point) return null;
  return (
    <TooltipShell title={formatMonthLong(point.month)}>
      <p className="tabular text-ink">{formatCurrency(point.mrrCents)} de MRR</p>
    </TooltipShell>
  );
}

function NewCustomersTooltip({ active, payload }: TooltipContentProps) {
  const point = payload?.[0]?.payload as MonthPoint | undefined;
  if (!active || !point) return null;
  const total = point.STARTER + point.GROWTH + point.SCALE;
  return (
    <TooltipShell title={formatMonthLong(point.month)}>
      <ul className="flex flex-col gap-0.5">
        {[...TIERS].reverse().map((tier) => (
          <li key={tier.key} className="flex items-center justify-between gap-4 text-muted">
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="size-2.5 rounded-sm" style={{ background: tier.color }} />
              {tier.label}
            </span>
            <span className="tabular text-ink">{point[tier.key]}</span>
          </li>
        ))}
      </ul>
      <p className="mt-1 flex justify-between border-t border-line pt-1 text-ink">
        <span>Total</span>
        <span className="tabular font-medium">{formatNumber(total)}</span>
      </p>
    </TooltipShell>
  );
}

export function MrrChart({ data }: { data: MonthPoint[] }) {
  return (
    <AreaChart responsive style={chartStyle} data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
      <defs>
        <linearGradient id="mrr-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-series-1)" stopOpacity={0.22} />
          <stop offset="100%" stopColor="var(--color-series-1)" stopOpacity={0.02} />
        </linearGradient>
      </defs>
      <CartesianGrid vertical={false} stroke="var(--color-line)" />
      <XAxis dataKey="month" tickFormatter={formatMonthShort} tick={axisTick} tickLine={false} axisLine={false} dy={6} />
      <YAxis tickFormatter={(v: number) => formatCurrencyCompact(v)} tick={axisTick} tickLine={false} axisLine={false} width={64} />
      <Tooltip content={MrrTooltip} cursor={{ stroke: "var(--color-line-strong)", strokeWidth: 1 }} />
      <Area
        type="monotone"
        dataKey="mrrCents"
        name="MRR"
        stroke="var(--color-series-1)"
        strokeWidth={2}
        fill="url(#mrr-fill)"
        activeDot={{ r: 5, stroke: "var(--color-surface)", strokeWidth: 2 }}
        isAnimationActive={false}
      />
    </AreaChart>
  );
}

export function NewCustomersChart({ data }: { data: MonthPoint[] }) {
  return (
    <div>
      <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Legenda">
        {TIERS.map((tier) => (
          <li key={tier.key} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-sm" style={{ background: tier.color }} />
            {tier.label}
          </li>
        ))}
      </ul>
      <BarChart responsive style={chartStyle} data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barCategoryGap="28%">
        <CartesianGrid vertical={false} stroke="var(--color-line)" />
        <XAxis dataKey="month" tickFormatter={formatMonthShort} tick={axisTick} tickLine={false} axisLine={false} dy={6} />
        <YAxis allowDecimals={false} tick={axisTick} tickLine={false} axisLine={false} width={32} />
        <Tooltip content={NewCustomersTooltip} cursor={{ fill: "var(--color-ink)", fillOpacity: 0.04 }} />
        {TIERS.map((tier, index) => (
          <Bar
            key={tier.key}
            dataKey={tier.key}
            name={tier.label}
            stackId="tiers"
            fill={tier.color}
            stroke="var(--color-surface)"
            strokeWidth={2}
            radius={index === TIERS.length - 1 ? [4, 4, 0, 0] : 0}
            isAnimationActive={false}
          />
        ))}
      </BarChart>
    </div>
  );
}

/** Visão em tabela dos mesmos dados: acessível e sem depender de cor. */
export function NewCustomersTable({ data }: { data: MonthPoint[] }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-muted hover:text-ink">Ver os números em tabela</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left">
          <thead className="text-xs text-muted">
            <tr>
              <th className="py-1.5 pr-4 font-medium">Mês</th>
              {TIERS.map((tier) => (
                <th key={tier.key} className="py-1.5 pr-4 text-right font-medium">
                  {tier.label}
                </th>
              ))}
              <th className="py-1.5 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody className="tabular">
            {data.map((point) => (
              <tr key={point.month} className="border-t border-line">
                <td className="py-1.5 pr-4">{formatMonthLong(point.month)}</td>
                {TIERS.map((tier) => (
                  <td key={tier.key} className="py-1.5 pr-4 text-right">
                    {point[tier.key]}
                  </td>
                ))}
                <td className="py-1.5 text-right font-medium">{point.STARTER + point.GROWTH + point.SCALE}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
