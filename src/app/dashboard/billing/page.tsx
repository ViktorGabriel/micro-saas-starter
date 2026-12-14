import type { Metadata } from "next";
import { CancelSubscriptionButton } from "@/components/billing/cancel-subscription-button";
import { SubscribeButton } from "@/components/billing/subscribe-button";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth/session";
import { PLANS } from "@/lib/billing/plans";
import { getDb } from "@/lib/db";
import { formatCurrency, formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Plano e cobrança" };

type Props = { searchParams: Promise<{ checkout?: string }> };

export default async function BillingPage({ searchParams }: Props) {
  const user = await requireUser();
  const { checkout } = await searchParams;
  const db = getDb();
  const [subscription, payments] = await Promise.all([
    db.subscription.findUnique({ where: { userId: user.id } }),
    db.payment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  const plan = PLANS[user.plan];
  const isPro = user.plan === "PRO";

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Plano e cobrança</h1>
        <p className="mt-1 text-muted">Seu plano atual, a próxima renovação e o histórico de pagamentos.</p>
      </header>

      {checkout === "success" && isPro ? (
        <Alert tone="success">Pagamento aprovado. O plano Pro já está ativo na sua conta.</Alert>
      ) : null}

      <section aria-labelledby="plan-heading" className="rounded-panel bg-surface p-6 ring-1 ring-line">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 id="plan-heading" className="flex items-center gap-2 text-xl font-semibold">
              Plano {plan.name}
              <Badge tone={isPro ? "beam" : "neutral"}>Atual</Badge>
            </h2>
            <p className="mt-1 text-sm text-muted">
              {isPro && subscription?.status === "ACTIVE"
                ? `${formatCurrency(plan.priceCents)} por mês. Renova em ${formatDate(subscription.currentPeriodEnd)}.`
                : "Gratuito. Histórico de 6 meses e sem exportação em CSV."}
            </p>
          </div>
          {isPro ? <CancelSubscriptionButton /> : null}
        </div>
        {!isPro ? (
          <div className="mt-6 flex flex-col gap-4 rounded-control bg-canvas p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink">
              Pro por {formatCurrency(PLANS.PRO.priceCents)} por mês: 12 meses de histórico e exportação em CSV.
            </p>
            <SubscribeButton />
          </div>
        ) : null}
        {subscription?.status === "CANCELED" && subscription.canceledAt ? (
          <p className="mt-4 text-sm text-muted">Assinatura Pro cancelada em {formatDate(subscription.canceledAt)}.</p>
        ) : null}
      </section>

      <section aria-labelledby="payments-heading" className="rounded-panel bg-surface p-6 ring-1 ring-line">
        <h2 id="payments-heading" className="text-lg font-semibold">
          Pagamentos
        </h2>
        {payments.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Nenhum pagamento ainda. Eles aparecem aqui assim que você assinar o Pro.</p>
        ) : (
          <div className="-mx-6 mt-4 overflow-x-auto px-6">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead className="text-xs text-muted">
                <tr className="border-b border-line">
                  <th scope="col" className="py-2 pr-4 font-medium">Data</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Cartão</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Situação</th>
                  <th scope="col" className="py-2 text-right font-medium">Valor</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id} className="border-b border-line last:border-0">
                    <td className="tabular py-3 pr-4">{formatDate(payment.createdAt)}</td>
                    <td className="tabular py-3 pr-4 text-muted">final {payment.cardLast4}</td>
                    <td className="py-3 pr-4">
                      {payment.status === "SUCCEEDED" ? (
                        <Badge tone="success">Aprovado</Badge>
                      ) : (
                        <span className="flex flex-col items-start gap-0.5">
                          <Badge tone="danger">Recusado</Badge>
                          <span className="text-xs text-muted">{payment.failureReason}</span>
                        </span>
                      )}
                    </td>
                    <td className="tabular py-3 text-right">{formatCurrency(payment.amountCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
