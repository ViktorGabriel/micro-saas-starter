import "server-only";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";
import { getEnv } from "@/lib/env";

function createPrismaClient() {
  const { DATABASE_URL, NODE_ENV } = getEnv();
  const adapter = new PrismaBetterSqlite3({ url: DATABASE_URL });
  return new PrismaClient({
    adapter,
    log: NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * Instância única do Prisma. Em desenvolvimento, o HMR recarrega módulos;
 * guardar a instância em globalThis evita abrir uma conexão nova a cada reload.
 * A criação é preguiçosa para que o build não precise de banco nem de segredos.
 */
export function getDb(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient();
  }
  return globalForPrisma.prisma;
}
