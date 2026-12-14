import { SiteHeader } from "@/components/marketing/site-header";
import { HeroChart } from "@/components/marketing/hero-chart";
import { ButtonLink } from "@/components/ui/button";

const STEPS = [
  {
    title: "Crie a conta",
    body: "Nome, e-mail e senha. Sem cartão. O painel abre com clientes de exemplo para você explorar.",
  },
  {
    title: "Acompanhe a receita",
    body: "MRR, clientes pagantes, novos cadastros e cancelamentos, comparados com os 30 dias anteriores.",
  },
  {
    title: "Assine o Pro quando precisar",
    body: "Doze meses de histórico e exportação em CSV. Cancele com um clique e volte para o Free.",
  },
];

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 pb-20 pt-10 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
          <div>
            <h1 className="text-5xl leading-[1.02] font-semibold tracking-[-0.03em] sm:text-6xl lg:text-7xl">
              Saiba quanto seu SaaS fatura hoje.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted">
              O Faro mostra receita recorrente, clientes e cancelamentos em um só painel, sem planilha e sem
              configurar nada.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/signup" size="lg">
                Criar conta grátis
              </ButtonLink>
              <ButtonLink href="/pricing" variant="secondary" size="lg">
                Comparar planos
              </ButtonLink>
            </div>
          </div>
          <HeroChart />
        </section>

        <section aria-labelledby="how-heading" className="border-t border-line bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 id="how-heading" className="text-3xl font-semibold tracking-tight">
              Do cadastro ao primeiro relatório em três passos
            </h2>
            <ol className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span className="tabular flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft font-display font-semibold text-brand-strong">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold">{step.title}</h3>
                    <p className="mt-1 text-muted">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>
      <footer className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted sm:px-6">
        Faro é um boilerplate de exemplo. Pagamentos são simulados.
      </footer>
    </>
  );
}
