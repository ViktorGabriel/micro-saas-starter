import { Logo } from "@/components/brand/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center px-4 py-10 sm:justify-center">
      <Logo className="mb-8" />
      <div className="w-full max-w-sm rounded-panel bg-surface p-6 shadow-[0_1px_0_var(--color-line),0_12px_32px_-16px_rgb(15_27_45/0.25)] ring-1 ring-line sm:p-8">
        {children}
      </div>
    </main>
  );
}
