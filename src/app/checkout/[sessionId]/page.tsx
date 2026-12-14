import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { PLANS } from "@/lib/billing/plans";
import { getDb } from "@/lib/db";
import { formatCurrency } from "@/lib/format";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Pagamento" };

type Props = { params: Promise<{ sessionId: string }> };

export default async function CheckoutPage({ params }: Props) {
  const user = await requireUser();
  const { sessionId } = await params;
  const checkout = await getDb().checkoutSession.findUnique({ where: { id: sessionId } });
  if (!checkout || checkout.userId !== user.id) notFound();

  const plan = PLANS[checkout.plan];
  const expired = checkout.status === "EXPIRED" || (checkout.status !== "COMPLETED" && checkout.expiresAt < new Date());

  return (
    <main className="mx-auto grid min-h-dvh max-w-5xl grid-cols-1 content-start items-start gap-10 px-4 py-8 sm:px-6 md:grid-cols-2 md:py-16">
      <section className="flex flex-col">
        <Logo href="/pricing" />
        <p className="mt-10 text-sm text-muted">Assinatura {plan.name}</p>
        <p className="mt-1 flex items-baseline gap-1">
          <span className="tabular font-display text-5xl font-semibold tracking-tight">{formatCurrency(checkout.amountCents)}</span>
          <span className="text-muted">por mês</span>
        </p>
        <dl className="mt-8 flex flex-col gap-3 border-t border-line pt-6 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Conta</dt>
            <dd className="text-ink">{user.email}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Renovação</dt>
            <dd className="text-ink">A cada 30 dias, cancele quando quiser</dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-line pt-3 font-medium">
            <dt>Total hoje</dt>
            <dd className="tabular">{formatCurrency(checkout.amountCents)}</dd>
          </div>
        </dl>
        <Alert tone="info" className="mt-8">
          Ambiente de teste: nenhum valor é cobrado. Aprovado: 4242 4242 4242 4242. Recusado: 4000 0000 0000 0002.
        </Alert>
      </section>

      <section className="rounded-panel bg-surface p-6 ring-1 ring-line sm:p-8">
        <h1 className="text-2xl font-semibold">Dados do cartão</h1>
        {checkout.status === "COMPLETED" ? (
          <div className="mt-6 flex flex-col gap-4">
            <Alert tone="success">Este checkout já foi pago. Seu plano Pro está ativo.</Alert>
            <ButtonLink href="/dashboard/billing">Ir para Plano e cobrança</ButtonLink>
          </div>
        ) : expired ? (
          <div className="mt-6 flex flex-col gap-4">
            <Alert tone="danger">Este checkout expirou depois de 30 minutos sem pagamento.</Alert>
            <ButtonLink href="/pricing">Voltar aos planos</ButtonLink>
          </div>
        ) : (
          <CheckoutForm sessionId={checkout.id} amountLabel={formatCurrency(checkout.amountCents)} defaultName={user.name} />
        )}
        <p className="mt-6 text-center text-xs text-muted">
          <Link href="/pricing" className="underline-offset-4 hover:underline">
            Cancelar e voltar aos planos
          </Link>
        </p>
      </section>
    </main>
  );
}
