import { Logo } from "@/components/brand/logo";
import { DashboardNav } from "@/components/dashboard/nav";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth/session";
import { logoutAction } from "../(auth)/actions";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="border-b border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-4 px-4 py-4 lg:px-5 lg:py-6">
          <Logo href="/dashboard" />
          <form action={logoutAction} className="lg:hidden">
            <button type="submit" className="rounded-control px-2 py-1 text-sm text-muted hover:text-ink">
              Sair
            </button>
          </form>
        </div>
        <DashboardNav />
        <div className="mt-auto hidden border-t border-line px-5 py-4 lg:block">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-sm font-medium text-ink">{user.name}</p>
            <Badge tone={user.plan === "PRO" ? "beam" : "neutral"}>{user.plan === "PRO" ? "Pro" : "Free"}</Badge>
          </div>
          <p className="truncate text-xs text-muted">{user.email}</p>
          <form action={logoutAction} className="mt-3">
            <button type="submit" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
              Sair da conta
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
    </div>
  );
}
