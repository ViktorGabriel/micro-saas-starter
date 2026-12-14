import { cn } from "@/lib/cn";

type Props = {
  label: string;
  value: string;
  /** Variação relativa ao período anterior (ex.: 0.12 = +12%). null quando não há base. */
  change: number | null;
  /** Para churn, subir é ruim. */
  higherIsBetter?: boolean;
  /** Frase curta que diz contra o quê comparamos. */
  comparison: string;
  /** "percent": variação relativa; "points": diferença em pontos percentuais (para taxas). */
  changeUnit?: "percent" | "points";
  emphasis?: boolean;
};

const pct = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" });
const points = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1, signDisplay: "exceptZero" });

function formatChange(change: number, unit: "percent" | "points") {
  return unit === "points" ? `${points.format(change * 100)} p.p.` : pct.format(change);
}

export function MetricCard({ label, value, change, higherIsBetter = true, comparison, changeUnit = "percent", emphasis }: Props) {
  const good = change === null || change === 0 ? null : change > 0 === higherIsBetter;
  return (
    <div
      className={cn(
        "flex flex-col justify-between gap-4 rounded-panel p-5",
        emphasis ? "bg-ink text-white" : "bg-surface ring-1 ring-line",
      )}
    >
      <p className={cn("text-sm", emphasis ? "text-white/70" : "text-muted")}>{label}</p>
      <div>
        <p className={cn("tabular font-display text-3xl font-semibold tracking-tight", emphasis ? "text-white" : "text-ink")}>{value}</p>
        <p className={cn("mt-1 text-xs", emphasis ? "text-white/70" : "text-muted")}>
          {change === null ? (
            "Sem base de comparação"
          ) : (
            <>
              <span
                className={cn(
                  "tabular font-semibold",
                  good === null && (emphasis ? "text-white" : "text-ink"),
                  good === true && (emphasis ? "text-[#8ee39b]" : "text-success"),
                  good === false && (emphasis ? "text-[#ffb4ab]" : "text-danger"),
                )}
              >
                <span aria-hidden="true">{change > 0 ? "▲ " : change < 0 ? "▼ " : ""}</span>
                {formatChange(change, changeUnit)}
              </span>{" "}
              {comparison}
            </>
          )}
        </p>
      </div>
    </div>
  );
}
