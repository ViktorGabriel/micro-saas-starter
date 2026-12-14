import "server-only";
import { Errors } from "@/lib/errors";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/**
 * Rate limit em memória por janela fixa. Suficiente para uma instância única
 * (o caso do SQLite). Com várias instâncias, troque por Redis/Upstash.
 */
export function assertRateLimit(key: string, { limit, windowMs }: { limit: number; windowMs: number }) {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 10_000) sweep(now);
    return;
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    throw Errors.rateLimited(Math.ceil((bucket.resetAt - now) / 1000));
  }
}

export function resetRateLimit(key: string) {
  buckets.delete(key);
}

function sweep(now: number) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}
