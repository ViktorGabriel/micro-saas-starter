import type { ApiErrorBody, ApiSuccessBody, ErrorCode, FieldErrors } from "@/lib/errors";

/** Erro do lado do cliente com o mesmo vocabulário (code) que a API devolve. */
export class ApiClientError extends Error {
  readonly code: ErrorCode | "NETWORK_ERROR";
  readonly status: number;
  readonly fieldErrors?: FieldErrors;

  constructor(code: ErrorCode | "NETWORK_ERROR", message: string, status: number, fieldErrors?: FieldErrors) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

/** fetch tipado para as rotas /api: devolve `data` ou lança ApiClientError. */
export async function apiFetch<T>(input: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, headers, ...rest } = init ?? {};
  let response: Response;
  try {
    response = await fetch(input, {
      ...rest,
      headers: { ...(json !== undefined ? { "content-type": "application/json" } : {}), ...headers },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch {
    throw new ApiClientError("NETWORK_ERROR", "Sem conexão com o servidor. Verifique sua internet e tente de novo.", 0);
  }

  const body = (await response.json().catch(() => null)) as ApiSuccessBody<T> | ApiErrorBody | null;
  if (!response.ok || !body || "error" in body) {
    const error = body && "error" in body ? body.error : null;
    throw new ApiClientError(
      error?.code ?? "INTERNAL_ERROR",
      error?.message ?? "Algo deu errado do nosso lado. Tente novamente.",
      response.status,
      error?.fieldErrors,
    );
  }
  return body.data;
}
