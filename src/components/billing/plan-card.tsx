import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { PlanDefinition } from "@/lib/billing/plans";
import { formatCurrency } from "@/lib/format";

export function PlanCard({ plan, highlighted, action }: { plan: PlanDefinition; highlighted?: boolean; action: ReactNode }) {
  return (
    <article
      className={cn(
        "flex flex-col rounded-panel p-6 sm:p-8",
        highlighted ? "bg-ink text-white ring-1 ring-ink" : "bg-surface ring-1 ring-line",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className={cn("text-2xl font-semibold", highlighted && "text-white")}>{plan.name}</h2>
        {highlighted ? (
          <span className="rounded-full bg-beam px-2.5 py-0.5 text-xs font-semibold text-ink">Mais escolhido</span>
        ) : null}
      </div>
      <p className={cn("mt-2 text-sm", highlighted ? "text-white/70" : "text-muted")}>{plan.description}</p>
      <p className="mt-6 flex items-baseline gap-1">
        <span className={cn("tabular font-display text-5xl font-semibold tracking-tight", highlighted ? "text-white" : "text-ink")}>
          {plan.priceCents === 0 ? "R$ 0" : formatCurrency(plan.priceCents).replace(",00", "")}
        </span>
        <span className={cn("text-sm", highlighted ? "text-white/70" : "text-muted")}>por mês</span>
      </p>
      <ul className="mt-6 flex flex-1 flex-col gap-2.5 text-sm">
        {plan.features.map((feature) => (
          <li
            key={feature.label}
            className={cn(
              "flex items-start gap-2.5",
              !feature.included && (highlighted ? "text-white/45" : "text-muted/70"),
            )}
          >
            <span aria-hidden="true" className={cn("mt-px font-semibold", feature.included ? (highlighted ? "text-beam" : "text-brand") : "")}>
              {feature.included ? "✓" : "–"}
            </span>
            <span>
              {feature.label}
              {feature.included ? null : <span className="sr-only"> (não incluso)</span>}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-8">{action}</div>
    </article>
  );
}
