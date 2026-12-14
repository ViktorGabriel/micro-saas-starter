import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { generateDemoCustomers } from "../src/lib/demo-data";

const DEMO_EMAIL = "demo@exemplo.com";
const DEMO_PASSWORD = "demo12345";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./data/app.db" }),
});

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {},
    create: { name: "Conta Demo", email: DEMO_EMAIL, passwordHash },
  });

  await prisma.customer.deleteMany({ where: { userId: user.id } });
  await prisma.customer.createMany({ data: generateDemoCustomers(user.id) });

  console.info(`Seed concluído. Entre com ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
