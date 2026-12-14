import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
      <Logo />
      <nav aria-label="Principal" className="flex items-center gap-1 sm:gap-2">
        <ButtonLink href="/pricing" variant="ghost" size="sm">
          Planos
        </ButtonLink>
        <ButtonLink href="/login" variant="ghost" size="sm">
          Entrar
        </ButtonLink>
        <ButtonLink href="/signup" size="sm">
          Criar conta
        </ButtonLink>
      </nav>
    </header>
  );
}
