import "server-only";
import type { CustomerTier } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/lib/db";
import { PAGE_SIZE, type CustomerFilters } from "@/lib/validations/customers";

const DAY = 24 * 60 * 60 * 1000;

export type Metric = {
  value: number;
  /** Valor do período anterior equivalente, para a comparação. */
  previous: number;
};

export type DashboardMetrics = {
  mrrCents: Metric;
  activeCustomers: Metric;
  newCustomers: Metric;
  churnRate: Metric;
};

export type MonthPoint = {
  month: string; // ISO do 1º dia do mês (UTC)
  mrrCents: number;
  STARTER: number;
  GROWTH: number;
  SCALE: number;
};

type Row = {
  tier: CustomerTier;
  status: "ACTIVE" | "TRIAL" | "CHURNED";
  mrrCents: number;
  createdAt: Date;
  churnedAt: Date | null;
};

/** Cliente pagante em `at`: já existia, não estava em trial e ainda não tinha cancelado. */
function payingAt(row: Row, at: Date) {
  if (row.createdAt > at) return false;
  if (row.churnedAt && row.churnedAt <= at) return false;
  if (row.status === "TRIAL") return false;
  return true;
}

function sumMrr(rows: Row[], at: Date) {
  return rows.reduce((total, row) => (payingAt(row, at) ? total + row.mrrCents : total), 0);
}

function countPaying(rows: Row[], at: Date) {
  return rows.reduce((total, row) => (payingAt(row, at) ? total + 1 : total), 0);
}

function churnRate(rows: Row[], from: Date, to: Date) {
  const base = countPaying(rows, from);
  const churned = rows.filter((r) => r.churnedAt && r.churnedAt > from && r.churnedAt <= to).length;
  return base === 0 ? 0 : churned / base;
}

/**
 * Métricas e séries do dashboard. Para manter a consulta simples e portátil,
 * carrega as colunas necessárias e agrega em memória — ótimo até alguns
 * milhares de clientes por conta. Acima disso, mova a agregação para SQL.
 */
export async function getDashboardData(userId: string, historyMonths: number, now = new Date()) {
  const rows = await getDb().customer.findMany({
    where: { userId },
    select: { tier: true, status: true, mrrCents: true, createdAt: true, churnedAt: true },
  });

  const d30 = new Date(now.getTime() - 30 * DAY);
  const d60 = new Date(now.getTime() - 60 * DAY);

  const metrics: DashboardMetrics = {
    mrrCents: { value: sumMrr(rows, now), previous: sumMrr(rows, d30) },
    activeCustomers: { value: countPaying(rows, now), previous: countPaying(rows, d30) },
    newCustomers: {
      value: rows.filter((r) => r.createdAt > d30 && r.createdAt <= now).length,
      previous: rows.filter((r) => r.createdAt > d60 && r.createdAt <= d30).length,
    },
    churnRate: { value: churnRate(rows, d30, now), previous: churnRate(rows, d60, d30) },
  };

  const series: MonthPoint[] = [];
  for (let offset = historyMonths - 1; offset >= 0; offset--) {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    const nextStart = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
    const end = offset === 0 ? now : new Date(nextStart.getTime() - 1);

    const point: MonthPoint = { month: start.toISOString(), mrrCents: sumMrr(rows, end), STARTER: 0, GROWTH: 0, SCALE: 0 };
    for (const row of rows) {
      if (row.createdAt >= start && row.createdAt <= end) point[row.tier] += 1;
    }
    series.push(point);
  }

  return { metrics, series, totalCustomers: rows.length };
}

function customerWhere(userId: string, filters: Omit<CustomerFilters, "page">): Prisma.CustomerWhereInput {
  return {
    userId,
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.tier ? { tier: filters.tier } : {}),
    ...(filters.q
      ? {
          OR: [
            { name: { contains: filters.q } },
            { email: { contains: filters.q } },
            { company: { contains: filters.q } },
          ],
        }
      : {}),
  };
}

export async function listCustomers(userId: string, filters: CustomerFilters) {
  const where = customerWhere(userId, filters);
  const db = getDb();
  const [total, items] = await Promise.all([
    db.customer.count({ where }),
    db.customer.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: { id: true, name: true, email: true, company: true, status: true, tier: true, mrrCents: true, createdAt: true },
    }),
  ]);
  return { total, items, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function exportCustomers(userId: string, filters: Omit<CustomerFilters, "page">) {
  return getDb().customer.findMany({
    where: customerWhere(userId, filters),
    orderBy: { createdAt: "desc" },
    select: { name: true, email: true, company: true, status: true, tier: true, mrrCents: true, createdAt: true, churnedAt: true },
  });
}
