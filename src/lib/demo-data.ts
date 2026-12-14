import type { CustomerStatus, CustomerTier } from "@/generated/prisma/enums";

/**
 * Gera clientes fictícios para o dashboard não nascer vazio.
 * Determinístico por semente: o mesmo usuário sempre recebe os mesmos dados.
 * Remova a chamada em signup (src/app/(auth)/actions.ts) quando tiver dados reais.
 */
export const TIER_PRICE_CENTS: Record<CustomerTier, number> = {
  STARTER: 2900,
  GROWTH: 7900,
  SCALE: 19900,
};

const FIRST = ["Ana", "Bruno", "Carla", "Diego", "Elisa", "Felipe", "Giovana", "Heitor", "Isabela", "João", "Larissa", "Marcos", "Natália", "Otávio", "Paula", "Rafael", "Sofia", "Tiago", "Valéria", "Yuri"];
const LAST = ["Almeida", "Barbosa", "Cardoso", "Duarte", "Esteves", "Ferraz", "Gonçalves", "Hayashi", "Lima", "Moreira", "Nogueira", "Oliveira", "Pacheco", "Queiroz", "Ribeiro", "Siqueira", "Teixeira", "Vasconcelos"];
const COMPANY_A = ["Clínica", "Estúdio", "Oficina", "Padaria", "Escola", "Agência", "Ateliê", "Consultório", "Mercearia", "Academia"];
const COMPANY_B = ["Aurora", "Bem-te-vi", "Cajueiro", "Dois Rios", "Estrela", "Ipê", "Jatobá", "Maré", "Norte", "Pitanga", "Serra", "Vila Nova"];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(value: string) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function slug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

export type DemoCustomer = {
  userId: string;
  name: string;
  email: string;
  company: string;
  status: CustomerStatus;
  tier: CustomerTier;
  mrrCents: number;
  createdAt: Date;
  churnedAt: Date | null;
};

export function generateDemoCustomers(userId: string, now = new Date(), count = 160): DemoCustomer[] {
  const rand = mulberry32(hashSeed(userId));
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)] as T;
  const dayMs = 24 * 60 * 60 * 1000;
  const spanDays = 365;

  return Array.from({ length: count }, (_, index) => {
    // sqrt(rand) puxa as datas para perto de hoje: crescimento mês a mês.
    const ageDays = Math.floor((1 - Math.sqrt(rand())) * spanDays);
    const createdAt = new Date(now.getTime() - ageDays * dayMs - Math.floor(rand() * dayMs));

    const roll = rand();
    const tier: CustomerTier = roll < 0.55 ? "STARTER" : roll < 0.88 ? "GROWTH" : "SCALE";

    let status: CustomerStatus = "ACTIVE";
    let churnedAt: Date | null = null;
    if (ageDays < 14 && rand() < 0.6) {
      status = "TRIAL";
    } else if (ageDays > 20 && rand() < 0.2) {
      status = "CHURNED";
      const lifetime = 14 + Math.floor(rand() * (ageDays - 14));
      churnedAt = new Date(createdAt.getTime() + lifetime * dayMs);
    }

    const first = pick(FIRST);
    const last = pick(LAST);
    const company = `${pick(COMPANY_A)} ${pick(COMPANY_B)}`;

    return {
      userId,
      name: `${first} ${last}`,
      email: `${slug(first)}.${slug(last)}${index}@${slug(company)}.com.br`,
      company,
      status,
      tier,
      mrrCents: TIER_PRICE_CENTS[tier],
      createdAt,
      churnedAt,
    };
  });
}
