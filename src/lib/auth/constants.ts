export const SESSION_COOKIE = "session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 dias

/** Rotas que exigem login. Mantenha em sincronia com o matcher de src/proxy.ts. */
export const PROTECTED_PREFIXES = ["/dashboard", "/checkout"] as const;
/** Rotas que um usuário logado não precisa ver (vai direto ao dashboard). */
export const AUTH_ROUTES = ["/login", "/signup"] as const;
