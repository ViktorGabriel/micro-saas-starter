import "server-only";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL é obrigatória").default("file:./data/app.db"),
  APP_URL: z.url("APP_URL precisa ser uma URL válida").default("http://localhost:3000"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET precisa ter pelo menos 32 caracteres"),
  WEBHOOK_SECRET: z.string().min(16, "WEBHOOK_SECRET precisa ter pelo menos 16 caracteres"),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

/**
 * Lê e valida as variáveis de ambiente na primeira chamada (em tempo de execução,
 * não no build). Falha rápido, com uma mensagem que diz exatamente o que corrigir.
 */
export function getEnv(): Env {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Variáveis de ambiente inválidas:\n${issues}\nVeja .env.example.`);
  }
  cached = parsed.data;
  return cached;
}
