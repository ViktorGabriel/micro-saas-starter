import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tone = "neutral" | "brand" | "beam" | "success" | "danger";

const tones: Record<Tone, string> = {
  neutral: "bg-ink/5 text-muted",
  brand: "bg-brand-soft text-brand-strong",
  beam: "bg-beam-soft text-[#7a4f00]",
  success: "bg-success-soft text-success",
  danger: "bg-danger-soft text-danger",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium", tones[tone], className)}>
      {children}
    </span>
  );
}
