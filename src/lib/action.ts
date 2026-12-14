import "server-only";
import { unstable_rethrow } from "next/navigation";
import { normalizeError } from "@/lib/api";
import type { FieldErrors } from "@/lib/errors";
import { logger } from "@/lib/logger";

/** Estado devolvido por Server Actions de formulário (usado com useActionState). */
export type ActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: FieldErrors;
  /** Valores enviados, para repopular o formulário após um erro (nunca senhas). */
  values?: Record<string, string>;
};

export const initialActionState: ActionState = { status: "idle" };

/**
 * Converte uma exceção em ActionState com o mesmo vocabulário de erros da API.
 * Erros de controle do Next (redirect(), notFound()...) são relançados intactos.
 */
export function actionError(error: unknown, values?: Record<string, string>): ActionState {
  unstable_rethrow(error);
  const appError = normalizeError(error);
  if (appError.code === "INTERNAL_ERROR") {
    logger.error("Erro não tratado em Server Action", { error: appError.cause ?? error });
  }
  return {
    status: "error",
    message: appError.message,
    fieldErrors: appError.fieldErrors,
    values,
  };
}
