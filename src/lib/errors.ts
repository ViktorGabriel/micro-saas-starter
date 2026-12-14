/**
 * Erros de domínio padronizados. Toda falha esperada vira um AppError com um
 * `code` estável (para o cliente decidir o que fazer) e um `status` HTTP.
 * Erros inesperados viram INTERNAL_ERROR e nunca vazam detalhes internos.
 */
export const ERROR_CODES = {
  BAD_REQUEST: 400,
  VALIDATION_ERROR: 422,
  UNAUTHORIZED: 401,
  INVALID_SIGNATURE: 401,
  FORBIDDEN: 403,
  PLAN_REQUIRED: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  GONE: 410,
  PAYMENT_FAILED: 402,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
} as const;

export type ErrorCode = keyof typeof ERROR_CODES;

/** Mapa campo -> mensagens, no mesmo formato de z.flattenError().fieldErrors. */
export type FieldErrors = Record<string, string[] | undefined>;

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly fieldErrors?: FieldErrors;

  constructor(code: ErrorCode, message: string, options?: { fieldErrors?: FieldErrors; cause?: unknown }) {
    super(message, { cause: options?.cause });
    this.name = "AppError";
    this.code = code;
    this.status = ERROR_CODES[code];
    this.fieldErrors = options?.fieldErrors;
  }
}

export const Errors = {
  badRequest: (message = "Requisição inválida.") => new AppError("BAD_REQUEST", message),
  validation: (fieldErrors: FieldErrors, message = "Confira os campos destacados.") =>
    new AppError("VALIDATION_ERROR", message, { fieldErrors }),
  unauthorized: (message = "Entre na sua conta para continuar.") => new AppError("UNAUTHORIZED", message),
  forbidden: (message = "Você não tem acesso a este recurso.") => new AppError("FORBIDDEN", message),
  planRequired: (message = "Este recurso faz parte do plano Pro.") => new AppError("PLAN_REQUIRED", message),
  notFound: (message = "Recurso não encontrado.") => new AppError("NOT_FOUND", message),
  conflict: (message: string) => new AppError("CONFLICT", message),
  gone: (message: string) => new AppError("GONE", message),
  paymentFailed: (message: string) => new AppError("PAYMENT_FAILED", message),
  rateLimited: (retryAfterSeconds: number) =>
    new AppError("RATE_LIMITED", `Muitas tentativas. Tente de novo em ${retryAfterSeconds}s.`),
  invalidSignature: (message = "Assinatura do webhook inválida.") => new AppError("INVALID_SIGNATURE", message),
};

/** Corpo JSON de erro devolvido por todas as rotas de API. */
export type ApiErrorBody = {
  error: {
    code: ErrorCode;
    message: string;
    fieldErrors?: FieldErrors;
    requestId?: string;
  };
};

/** Corpo JSON de sucesso devolvido por todas as rotas de API. */
export type ApiSuccessBody<T> = { data: T };

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}
