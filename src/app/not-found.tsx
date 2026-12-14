import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 px-6">
      <p className="tabular font-display text-6xl font-semibold text-brand">404</p>
      <h1 className="text-2xl font-semibold">Esta página não existe.</h1>
      <p className="text-muted">O endereço pode ter mudado ou ter sido digitado errado.</p>
      <ButtonLink href="/">Ir para o início</ButtonLink>
    </main>
  );
}
