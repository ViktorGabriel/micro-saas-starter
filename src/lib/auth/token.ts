import { jwtVerify, SignJWT } from "jose";
import { SESSION_TTL_SECONDS } from "@/lib/auth/constants";

/**
 * JWT da sessão (HS256). Carrega só identificadores: o id da sessão no banco
 * (para revogação) e o id do usuário. Nada sensível vai no token.
 * Este módulo não usa Prisma, então pode rodar no proxy sem tocar no banco.
 */
export type SessionTokenPayload = { sid: string; uid: string };

const ISSUER = "micro-saas-starter";
const AUDIENCE = "micro-saas-starter:web";

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET ausente ou curta demais (mín. 32 caracteres).");
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionTokenPayload, expiresAt: Date) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(secretKey());
}

/** Retorna o payload se o token for autêntico e não expirado; caso contrário, null. */
export async function verifySessionToken(token: string | undefined): Promise<SessionTokenPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ["HS256"],
      maxTokenAge: SESSION_TTL_SECONDS,
    });
    if (typeof payload.sid !== "string" || typeof payload.uid !== "string") return null;
    return { sid: payload.sid, uid: payload.uid };
  } catch {
    return null;
  }
}
