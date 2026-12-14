export type PlanId = "FREE" | "PRO";

export type PlanDefinition = {
  id: PlanId;
  name: string;
  priceCents: number;
  description: string;
  features: { label: string; included: boolean }[];
};

/** Única fonte de verdade sobre planos: preços, limites e o que cada um libera. */
export const PLANS: Record<PlanId, PlanDefinition> = {
  FREE: {
    id: "FREE",
    name: "Free",
    priceCents: 0,
    description: "Para validar a ideia e acompanhar os primeiros clientes.",
    features: [
      { label: "Métricas de receita e clientes", included: true },
      { label: "Tabela de clientes com filtros", included: true },
      { label: "Histórico dos últimos 6 meses", included: true },
      { label: "Histórico completo de 12 meses", included: false },
      { label: "Exportar clientes em CSV", included: false },
    ],
  },
  PRO: {
    id: "PRO",
    name: "Pro",
    priceCents: 4900,
    description: "Para quem já cobra e precisa do histórico inteiro.",
    features: [
      { label: "Métricas de receita e clientes", included: true },
      { label: "Tabela de clientes com filtros", included: true },
      { label: "Histórico dos últimos 6 meses", included: true },
      { label: "Histórico completo de 12 meses", included: true },
      { label: "Exportar clientes em CSV", included: true },
    ],
  },
};

export const PLAN_LIMITS: Record<PlanId, { historyMonths: number; csvExport: boolean }> = {
  FREE: { historyMonths: 6, csvExport: false },
  PRO: { historyMonths: 12, csvExport: true },
};

export const CURRENCY = "BRL";
export const CHECKOUT_TTL_MINUTES = 30;
export const BILLING_PERIOD_DAYS = 30;
