import { useId, type ComponentProps } from "react";
import { cn } from "@/lib/cn";

type FieldProps = ComponentProps<"input"> & {
  label: string;
  hint?: string;
  errors?: string[];
};

export const inputClass =
  "h-10 w-full rounded-control bg-surface px-3 text-sm text-ink ring-1 ring-inset ring-line-strong placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-brand aria-invalid:ring-danger";

/** Campo de formulário acessível: label, dica e erros ligados por aria-describedby. */
export function Field({ label, hint, errors, id, className, ...props }: FieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const hasError = Boolean(errors?.length);
  const describedBy = [hint ? hintId : null, hasError ? errorId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={inputId} className="text-sm font-medium text-ink">
        {label}
      </label>
      <input id={inputId} aria-invalid={hasError || undefined} aria-describedby={describedBy} className={inputClass} {...props} />
      {hint && !hasError ? (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
      {hasError ? (
        <p id={errorId} className="text-xs font-medium text-danger">
          {errors?.[0]}
        </p>
      ) : null}
    </div>
  );
}
