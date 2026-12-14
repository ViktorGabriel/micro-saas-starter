import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tone = "danger" | "success" | "info";

const tones: Record<Tone, string> = {
  danger: "bg-danger-soft text-danger ring-danger/25",
  success: "bg-success-soft text-success ring-success/25",
  info: "bg-brand-soft text-brand-strong ring-brand/20",
};

export function Alert({ tone = "info", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("rounded-control px-3 py-2.5 text-sm ring-1 ring-inset", tones[tone], className)}
    >
      {children}
    </div>
  );
}
