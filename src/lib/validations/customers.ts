import { z } from "zod";

export const CUSTOMER_STATUSES = ["ACTIVE", "TRIAL", "CHURNED"] as const;
export const CUSTOMER_TIERS = ["STARTER", "GROWTH", "SCALE"] as const;
export const PAGE_SIZE = 10;

/**
 * Filtros da tabela vêm da URL (?q=&status=&tier=&page=). Cada campo usa
 * `.catch()` para que um valor inválido na URL caia no padrão em vez de quebrar a página.
 */
export const customerFiltersSchema = z.object({
  q: z.string().trim().max(100).catch("").default(""),
  status: z.enum(CUSTOMER_STATUSES).optional().catch(undefined),
  tier: z.enum(CUSTOMER_TIERS).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(1000).catch(1).default(1),
});

export type CustomerFilters = z.infer<typeof customerFiltersSchema>;

/** Normaliza searchParams do Next (string | string[] | undefined) antes de validar. */
export function parseCustomerFilters(searchParams: Record<string, string | string[] | undefined>) {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  return customerFiltersSchema.parse({
    q: first(searchParams.q),
    status: first(searchParams.status) || undefined,
    tier: first(searchParams.tier) || undefined,
    page: first(searchParams.page),
  });
}
