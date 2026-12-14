import Link from "next/link";
import { cn } from "@/lib/cn";

/** Marca do Faro: uma torre com o facho de luz em âmbar. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-7", className)}>
      <path d="M16 3 31 9v6L16 9Z" fill="var(--color-beam)" />
      <path d="M13 8h6l2 21H11Z" fill="var(--color-brand)" />
      <rect x="12.5" y="5" width="7" height="4" rx="1" fill="var(--color-ink)" />
      <path d="M12.3 17h7.4M11.6 23h8.8" stroke="var(--color-canvas)" strokeWidth="1.6" />
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2 rounded-control", className)}>
      <LogoMark />
      <span className="font-display text-xl font-semibold tracking-tight text-ink">Faro</span>
    </Link>
  );
}
