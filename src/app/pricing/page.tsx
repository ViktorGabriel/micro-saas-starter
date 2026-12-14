import type { Metadata } from "next";
import { PlanCard } from "@/components/billing/plan-card";
import { SubscribeButton } from "@/components/billing/subscribe-button";
import { SiteHeader } from "@/components/marketing/site-header";
import { ButtonLink } from "@/components/ui/button";
import { PLANS } from "@/lib/billing/plans";

export const metadata: Metadata = { title: "Planos" };

const FAQ = [
  {
    q: "Preciso de cartão para começar?",
    a: "Não. O plano Free é gratuito para sempre e não pede cartão.",
  },
  {
    q: "Posso cancelar o Pro quando quiser?",
    a: "Sim, em Plano e cobrança, com um clique. Sua conta volta para o Free e nenhum dado é apagado.",
  },
  {
    q: "Este checkout cobra de verdade?",
    a: "Não. É uma simulação para desenvolvimento: use o cartão 4242 4242 4242 4242 para aprovar ou 4000 0000 0000 0002 para ver uma recusa.",
  },
];

export default function PricingPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 pb-20 pt-10 sm:px-6 sm:pt-16">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Comece grátis. Assine quando o histórico importar.</h1>
          <p className="mt-4 text-lg text-muted">
            Os dois planos mostram receita, clientes e cancelamentos. O Pro guarda o ano inteiro e exporta seus dados.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2">
          <PlanCard
            plan={PLANS.FREE}
            action={
              <ButtonLink href="/signup" variant="secondary" size="lg" className="w-full">
                Criar conta grátis
              </ButtonLink>
            }
          />
          <PlanCard plan={PLANS.PRO} highlighted action={<SubscribeButton variant="secondary" className="w-full" />} />
        </div>

        <section aria-labelledby="faq-heading" className="mt-20 max-w-2xl">
          <h2 id="faq-heading" className="text-2xl font-semibold">
            Perguntas frequentes
          </h2>
          <dl className="mt-6 flex flex-col gap-6">
            {FAQ.map((item) => (
              <div key={item.q}>
                <dt className="font-medium text-ink">{item.q}</dt>
                <dd className="mt-1 text-muted">{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </>
  );
}
