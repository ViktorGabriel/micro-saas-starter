import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { SESSION_COOKIE, SESSION_TTL_SECONDS } from "@/lib/auth/constants";
import { signSessionToken, verifySessionToken } from "@/lib/auth/token";
import { getDb } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { Errors } from "@/lib/errors";

const userSelect = {
  id: true,
  name: true,
  email: true,
  plan: true,
  createdAt: true,
} as const;

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  plan: "FREE" | "PRO";
  createdAt: Date;
};

/** Cria a sessão no banco e grava o cookie httpOnly com o JWT assinado. */
export async function createSession(userId: string) {
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);
  const userAgent = (await headers()).get("user-agent")?.slice(0, 255) ?? null;
  const session = await getDb().session.create({
    data: { userId, expiresAt, userAgent },
    select: { id: true },
  });
  const token = await signSessionToken({ sid: session.id, uid: userId }, expiresAt);

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: getEnv().NODE_ENV === "production" && getEnv().APP_URL.startsWith("https://"),
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/** Encerra a sessão atual: apaga a linha no banco (revoga) e o cookie. */
export async function destroySession() {
  const cookieStore = await cookies();
  const payload = await verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (payload) {
    await getDb().session.deleteMany({ where: { id: payload.sid } });
  }
  cookieStore.delete(SESSION_COOKIE);
}

/**
 * Usuário da requisição atual, ou null. Valida o JWT *e* a sessão no banco
 * (expiração e revogação). Memoizado por requisição com React.cache.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const session = await getDb().session.findUnique({
    where: { id: payload.sid },
    select: { expiresAt: true, user: { select: userSelect } },
  });
  if (!session || session.expiresAt < new Date() || session.user.id !== payload.uid) {
    return null;
  }
  return session.user;
});

/** Para páginas e Server Actions: redireciona ao login se não houver sessão válida. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Para route handlers: lança UNAUTHORIZED (vira 401 JSON) se não houver sessão. */
export async function requireApiUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw Errors.unauthorized();
  return user;
}
