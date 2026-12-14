"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { actionError, type ActionState } from "@/lib/action";
import { verifyPassword } from "@/lib/auth/password";
import { assertRateLimit, resetRateLimit } from "@/lib/auth/rate-limit";
import { createSession, destroySession } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { Errors } from "@/lib/errors";
import { registerUser } from "@/lib/users";
import { loginSchema, redirectPathSchema, signupSchema } from "@/lib/validations/auth";

const MINUTE = 60_000;

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

function formValues(formData: FormData, keys: string[]) {
  return Object.fromEntries(keys.map((key) => [key, String(formData.get(key) ?? "")]));
}

export async function signupAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const values = formValues(formData, ["name", "email"]);
  const next = redirectPathSchema.parse(formData.get("next"));
  try {
    assertRateLimit(`signup:${await clientIp()}`, { limit: 5, windowMs: 10 * MINUTE });

    const parsed = signupSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) throw Errors.validation(z.flattenError(parsed.error).fieldErrors);

    const user = await registerUser(parsed.data);
    await createSession(user.id);
  } catch (error) {
    return actionError(error, values);
  }
  redirect(next);
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const values = formValues(formData, ["email"]);
  const next = redirectPathSchema.parse(formData.get("next"));
  try {
    const parsed = loginSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) throw Errors.validation(z.flattenError(parsed.error).fieldErrors);

    const rateKey = `login:${await clientIp()}:${parsed.data.email}`;
    assertRateLimit(rateKey, { limit: 5, windowMs: 5 * MINUTE });

    const user = await getDb().user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true, passwordHash: true },
    });
    const valid = await verifyPassword(parsed.data.password, user?.passwordHash);
    // Mesma mensagem para e-mail inexistente e senha errada: não revela quem tem conta.
    if (!user || !valid) throw Errors.unauthorized("E-mail ou senha incorretos.");

    resetRateLimit(rateKey);
    await createSession(user.id);
  } catch (error) {
    return actionError(error, values);
  }
  redirect(next);
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
