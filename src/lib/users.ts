import "server-only";
import { hashPassword } from "@/lib/auth/password";
import { getDb } from "@/lib/db";
import { generateDemoCustomers } from "@/lib/demo-data";
import { Errors } from "@/lib/errors";
import type { SignupInput } from "@/lib/validations/auth";

/** Cria o usuário e popula o dashboard com dados de exemplo, em uma transação. */
export async function registerUser(input: SignupInput) {
  const db = getDb();
  const existing = await db.user.findUnique({ where: { email: input.email }, select: { id: true } });
  if (existing) {
    throw Errors.validation({ email: ["Já existe uma conta com este e-mail. Entre ou use outro e-mail."] });
  }

  const passwordHash = await hashPassword(input.password);
  return db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { name: input.name, email: input.email, passwordHash },
      select: { id: true },
    });
    await tx.customer.createMany({ data: generateDemoCustomers(user.id) });
    return user;
  });
}
