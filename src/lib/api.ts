import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { z, ZodError, type ZodType } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { AppError, Errors, isAppError, type ApiErrorBody, type ApiSuccessBody } from "@/lib/errors";
import { logger } from "@/lib/logger";

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json<ApiSuccessBody<T>>({ data }, init);
}

/** Converte qualquer erro em AppError, mapeando Zod e Prisma para códigos conhecidos. */
export function normalizeError(error: unknown): AppError {
  if (isAppError(error)) return error;
  if (error instanceof ZodError) {
    return Errors.validation(z.flattenError(error).fieldErrors as Record<string, string[]>);
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return Errors.conflict("Este registro já existe.");
    if (error.code === "P2025") return Errors.notFound();
  }
  return new AppError("INTERNAL_ERROR", "Algo deu errado do nosso lado. Tente novamente.", { cause: error });
}

export function errorResponse(error: unknown, requestId?: string) {
  const appError = normalizeError(error);
  if (appError.code === "INTERNAL_ERROR") {
    logger.error("Erro não tratado na API", { requestId, error: appError.cause ?? error });
  }
  const body: ApiErrorBody = {
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.fieldErrors ? { fieldErrors: appError.fieldErrors } : {}),
      ...(requestId ? { requestId } : {}),
    },
  };
  const headers: HeadersInit = requestId ? { "x-request-id": requestId } : {};
  return NextResponse.json(body, { status: appError.status, headers });
}

type RouteContext<P> = { params: Promise<P> };
type Handler<P> = (request: NextRequest, context: RouteContext<P>) => Promise<Response>;

/**
 * Envolve um route handler com tratamento padronizado de erros:
 * qualquer exceção vira `{ error: { code, message, fieldErrors?, requestId } }`.
 */
export function withApiHandler<P = Record<string, string>>(handler: Handler<P>): Handler<P> {
  return async (request, context) => {
    const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
    try {
      return await handler(request, context);
    } catch (error) {
      return errorResponse(error, requestId);
    }
  };
}

/** Lê o corpo JSON e valida com o schema informado. Lança AppError em caso de falha. */
export async function parseJson<T>(request: Request, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw Errors.badRequest("O corpo da requisição precisa ser um JSON válido.");
  }
  return schema.parse(body);
}
