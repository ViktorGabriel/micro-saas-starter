/**
 * Curva de MRR ilustrativa do hero. Os pontos são fixos (não são dados reais);
 * o facho âmbar desenha a curva uma única vez ao carregar.
 */
const POINTS = [12, 14, 13.5, 17, 19, 18.5, 23, 26, 25, 30, 34, 39];
const W = 560;
const H = 240;
const PAD = 12;

function toPath(values: number[]) {
  const max = Math.max(...values) * 1.08;
  const step = (W - PAD * 2) / (values.length - 1);
  return values
    .map((v, i) => {
      const x = PAD + i * step;
      const y = H - PAD - (v / max) * (H - PAD * 2);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

export function HeroChart() {
  const line = toPath(POINTS);
  const area = `${line} L${W - PAD} ${H - PAD} L${PAD} ${H - PAD} Z`;
  const months = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

  return (
    <figure className="rounded-panel bg-surface p-5 ring-1 ring-line sm:p-6">
      <figcaption className="flex items-end justify-between gap-4">
        <span>
          <span className="block text-sm text-muted">Receita recorrente mensal</span>
          <span className="tabular font-display text-4xl font-semibold tracking-tight text-ink">R$ 39.480</span>
        </span>
        <span className="tabular rounded-full bg-success-soft px-2.5 py-1 text-sm font-medium text-success">+225% no ano</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 h-auto w-full" role="img" aria-label="Exemplo: receita recorrente subindo de R$ 12 mil para R$ 39 mil ao longo de 12 meses">
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={PAD} x2={W - PAD} y1={H * f} y2={H * f} stroke="var(--color-line)" strokeWidth="1" />
        ))}
        <path d={area} fill="var(--color-series-1)" opacity="0.08" />
        <path d={line} fill="none" stroke="var(--color-series-1)" strokeWidth="2" strokeLinejoin="round" />
        <path
          d={line}
          fill="none"
          stroke="var(--color-beam)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1000}
          className="animate-draw"
        />
      </svg>
      <div className="mt-2 flex justify-between px-1 text-xs text-muted" aria-hidden="true">
        {months.map((m, i) => (
          <span key={m} className={i % 2 === 1 ? "hidden sm:inline" : undefined}>
            {m}
          </span>
        ))}
      </div>
    </figure>
  );
}
