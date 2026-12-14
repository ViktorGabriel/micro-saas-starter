import { NextResponse, type NextRequest } from "next/server";
import { AUTH_ROUTES, PROTECTED_PREFIXES, SESSION_COOKIE } from "@/lib/auth/constants";
import { verifySessionToken } from "@/lib/auth/token";

/**
 * Proxy (o antigo middleware.ts, renomeado no Next.js 16).
 *
 * Faz a checagem *otimista* da sessão: valida a assinatura e a expiração do JWT,
 * sem ir ao banco, para redirecionar cedo. A checagem definitiva (sessão existe e
 * não foi revogada) acontece em getCurrentUser()/requireUser() nas páginas,
 * Server Actions e rotas de API — o proxy nunca é a única barreira.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifySessionToken(token);

  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  const isAuthRoute = AUTH_ROUTES.some((route) => pathname === route);

  if (isProtected && !session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    const response = NextResponse.redirect(loginUrl);
    // Cookie inválido/expirado: limpe para não repetir a verificação a cada request.
    if (token) response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  if (isAuthRoute && session) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/checkout/:path*", "/login", "/signup"],
};
