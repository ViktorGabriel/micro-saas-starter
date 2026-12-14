type Meta = Record<string, unknown>;

function serialize(meta?: Meta) {
  if (!meta) return "";
  return JSON.stringify(meta, (_key, value: unknown) =>
    value instanceof Error ? { name: value.name, message: value.message, stack: value.stack } : value,
  );
}

/** Logger mínimo em JSON de uma linha: fácil de trocar por pino/winston depois. */
export const logger = {
  info: (message: string, meta?: Meta) => console.info(`[info] ${message} ${serialize(meta)}`.trim()),
  warn: (message: string, meta?: Meta) => console.warn(`[warn] ${message} ${serialize(meta)}`.trim()),
  error: (message: string, meta?: Meta) => console.error(`[error] ${message} ${serialize(meta)}`.trim()),
};
