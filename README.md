# Micro-SaaS Starter

Boilerplate pronto para produção de um Micro-SaaS em **TypeScript**, com **Next.js 16 (App Router)**, **Tailwind CSS 4**, **Prisma 7 + SQLite** e **Zod 4**.

O app de exemplo se chama **Faro**: um painel de métricas de assinatura (MRR, clientes, cancelamentos) com plano Free e Pro. Troque o nome, as cores e as métricas pelo seu produto. A infraestrutura (auth, billing, erros, deploy) continua a mesma.

| O que vem pronto | Onde fica |
| --- | --- |
| Cadastro, login, logout e sessões revogáveis | `src/app/(auth)`, `src/lib/auth` |
| Proteção de rotas (proxy, o antigo middleware) | `src/proxy.ts` |
| Dashboard com cards de métricas, gráficos e tabela filtrável | `src/app/dashboard`, `src/components/dashboard` |
| Página de planos, checkout simulado e webhook assinado | `src/app/pricing`, `src/app/checkout`, `src/lib/billing` |
| Validação com Zod e erros padronizados | `src/lib/validations`, `src/lib/errors.ts`, `src/lib/api.ts` |
| Docker multi-stage + docker-compose | `Dockerfile`, `docker-compose.yml` |

---

## Sumário

1. [Começando](#começando)
2. [Variáveis de ambiente](#variáveis-de-ambiente)
3. [Scripts](#scripts)
4. [Estrutura do projeto](#estrutura-do-projeto)
5. [Autenticação e sessão](#autenticação-e-sessão)
6. [Dashboard](#dashboard)
7. [Planos, checkout e webhook](#planos-checkout-e-webhook)
8. [Validação e tratamento de erros](#validação-e-tratamento-de-erros)
9. [Docker](#docker)
10. [Checklist de produção](#checklist-de-produção)
11. [Como evoluir](#como-evoluir)
12. [Solução de problemas](#solução-de-problemas)

---

## Começando

Requisitos: **Node.js 20.19+** (recomendado 22 LTS) e npm 10+.

```bash
cp .env.example .env
```

Gere segredos de verdade e cole no `.env` (`SESSION_SECRET` e `WEBHOOK_SECRET`):

```bash
openssl rand -base64 48
```

```bash
openssl rand -hex 32
```

Instale as dependências. O `postinstall` já roda `prisma generate`:

```bash
npm install
```

Crie o banco SQLite e aplique as migrações:

```bash
npm run db:migrate
```

Opcional: crie a conta demo com 160 clientes de exemplo (`demo@exemplo.com` / `demo12345`):

```bash
npm run db:seed
```

Suba o servidor de desenvolvimento e abra http://localhost:3000:

```bash
npm run dev
```

> Toda conta nova também nasce com clientes de exemplo, para o dashboard não abrir vazio. Para desligar, remova a chamada a `generateDemoCustomers` em `src/lib/users.ts`.

---

## Variáveis de ambiente

Todas são validadas com Zod em `src/lib/env.ts` na primeira vez que o servidor precisa delas. Se algo estiver errado, o erro diz exatamente qual variável corrigir. O build (`next build`) não precisa de nenhuma delas.

| Variável | Obrigatória | Padrão | Descrição |
| --- | --- | --- | --- |
| `DATABASE_URL` | não | `file:./data/app.db` | Caminho do SQLite. Relativo à raiz do projeto. |
| `APP_URL` | não | `http://localhost:3000` | URL pública. Se começar com `https://` em produção, o cookie de sessão sai com `Secure`. |
| `SESSION_SECRET` | **sim** | — | Assina o JWT da sessão (HS256). Mínimo de 32 caracteres. |
| `WEBHOOK_SECRET` | **sim** | — | Segredo HMAC compartilhado com o provedor de pagamento. Mínimo de 16 caracteres. |

---

## Scripts

| Script | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento (Turbopack). |
| `npm run build` | Build de produção. |
| `npm start` | Sobe o build de produção. |
| `npm run typecheck` | `tsc --noEmit` com `strict` e `noUncheckedIndexedAccess`. |
| `npm run lint` | ESLint (regras do Next + TypeScript) com `--max-warnings=0`. |
| `npm run check` | typecheck + lint + build, em sequência. Use no CI. |
| `npm run db:migrate` | Cria/aplica migrações em desenvolvimento (`prisma migrate dev`). |
| `npm run db:deploy` | Aplica migrações pendentes em produção (`prisma migrate deploy`). |
| `npm run db:seed` | Cria a conta demo. |
| `npm run db:reset` | Apaga o banco, reaplica as migrações e roda o seed. |
| `npm run db:studio` | Abre o Prisma Studio. |

---

## Estrutura do projeto

```
prisma/
  schema.prisma            # modelos: User, Session, Subscription, CheckoutSession, Payment, WebhookEvent, Customer
  migrations/              # migrações versionadas (commitadas)
  seed.ts                  # conta demo
prisma.config.ts           # Prisma 7: URL do banco, pasta de migrações e comando de seed
src/
  proxy.ts                 # proteção de rotas (Next 16 renomeou middleware.ts para proxy.ts)
  app/
    (auth)/                # /login, /signup e as Server Actions de auth
    dashboard/             # visão geral + plano e cobrança (protegidos)
    pricing/               # planos Free vs Pro (público, estático)
    checkout/[sessionId]/  # checkout simulado (protegido)
    api/
      checkout/            # POST cria sessão de checkout
      checkout/[id]/confirm# POST paga a sessão no provedor simulado
      billing/cancel/      # POST cancela a assinatura
      webhooks/billing/    # POST recebe eventos do provedor (HMAC)
      customers/export/    # GET CSV (apenas Pro)
      health/              # GET healthcheck (Docker/load balancer)
    error.tsx, global-error.tsx, not-found.tsx
  components/              # ui/ (botões, campos, alertas), dashboard/, billing/, marketing/
  lib/
    env.ts                 # variáveis de ambiente validadas com Zod
    db.ts                  # PrismaClient único com o adapter better-sqlite3
    errors.ts              # AppError + códigos padronizados
    api.ts                 # withApiHandler, parseJson, ok()
    action.ts              # ActionState e actionError() para Server Actions
    api-client.ts          # apiFetch() tipado para o navegador
    auth/                  # token JWT, sessão, senha (bcrypt), rate limit
    billing/               # planos, provedor simulado, assinatura HMAC, processamento do webhook
    validations/           # schemas Zod: auth, billing (cartão + eventos), filtros de clientes
    dashboard.ts           # métricas, séries mensais e consultas da tabela
  generated/prisma/        # client gerado pelo Prisma (não commitado)
```

---

## Autenticação e sessão

**Fluxo**

1. `/signup` e `/login` usam **Server Actions** (`src/app/(auth)/actions.ts`) com `useActionState`. Os dados são validados com Zod e os erros voltam por campo.
2. A senha é guardada com **bcrypt** (custo 12). No login, um e-mail inexistente também passa por uma comparação de hash, para o tempo de resposta não revelar quem tem conta. A mensagem de erro é a mesma nos dois casos.
3. Ao entrar, criamos uma linha em `Session` (validade de 7 dias) e gravamos um cookie `httpOnly`, `SameSite=Lax` (e `Secure` sob HTTPS) com um **JWT HS256** que carrega apenas `sid` (id da sessão) e `uid`.
4. Logout apaga a linha da sessão e o cookie. **Apagar a linha revoga a sessão na hora**, mesmo com o JWT ainda válido.

**Duas camadas de proteção**

| Camada | Arquivo | O que verifica | Custo |
| --- | --- | --- | --- |
| Proxy (otimista) | `src/proxy.ts` | Assinatura e expiração do JWT. Sem banco. | Microssegundos |
| Página / Action / API (definitiva) | `requireUser()`, `requireApiUser()` em `src/lib/auth/session.ts` | JWT + sessão existe no banco, não expirou e pertence ao usuário | Uma consulta, memoizada por requisição |

O proxy só redireciona cedo: anônimo em `/dashboard` ou `/checkout` vai para `/login?next=...`, e quem já está logado não vê `/login` nem `/signup`. Ele **nunca é a única barreira**: toda página, Server Action e rota de API protegida chama `requireUser()`/`requireApiUser()`. Isso segue a recomendação do Next.js, porque Server Actions podem ser chamadas fora do matcher do proxy.

O parâmetro `next` só aceita caminhos internos (`/dashboard`), nunca `https://...` ou `//host`, para evitar open redirect.

**Rate limit**: login (5 tentativas por e-mail+IP a cada 5 min) e cadastro (5 por IP a cada 10 min), em memória. Com mais de uma instância, troque `src/lib/auth/rate-limit.ts` por Redis/Upstash.

---

## Dashboard

`/dashboard` é um Server Component que carrega tudo no servidor:

- **Cards de métricas**: receita recorrente mensal (MRR), clientes pagantes, novos clientes e taxa de cancelamento dos últimos 30 dias, cada um comparado com o período anterior. Para cancelamento, a variação é mostrada em pontos percentuais e subir aparece em vermelho.
- **Gráficos** (Recharts, Client Components): MRR mês a mês (área) e novos clientes por faixa (barras empilhadas, com legenda e tooltip). As cores vêm de uma paleta validada para daltonismo, e os números do gráfico de barras também ficam disponíveis em tabela ("Ver os números em tabela").
- **Tabela filtrável**: busca por nome, e-mail ou empresa; filtros de status e faixa; paginação. Os filtros vivem na URL (`?q=&status=&tier=&page=`), então o link é compartilhável e o botão voltar funciona. A URL é validada com Zod: valores inválidos voltam ao padrão em vez de quebrar a página.

**Diferenças por plano** (`PLAN_LIMITS` em `src/lib/billing/plans.ts`):

| | Free | Pro |
| --- | --- | --- |
| Histórico nos gráficos | 6 meses | 12 meses |
| Exportar CSV | não (a API responde `403 PLAN_REQUIRED`) | sim |

> As métricas são agregadas em memória (`src/lib/dashboard.ts`), o que funciona bem até alguns milhares de clientes por conta. Acima disso, mova a agregação para SQL.

---

## Planos, checkout e webhook

O pagamento é **simulado**, mas segue o mesmo desenho de um provedor real (Stripe, Mercado Pago, Asaas): o plano do usuário **só muda quando o webhook é processado**.

```
/pricing ──"Assinar o Pro"──> POST /api/checkout ──> CheckoutSession (PENDING, expira em 30 min)
                                                           │
/checkout/[id] ──"Pagar"──> POST /api/checkout/[id]/confirm
                                   │ valida o cartão (Zod + Luhn)
                                   ▼
                       provedor simulado (src/lib/billing/mock-provider.ts)
                                   │ gera o evento e assina com WEBHOOK_SECRET
                                   ▼
                       handleWebhook() ← o mesmo código de POST /api/webhooks/billing
                                   │ 1. verifica a assinatura HMAC
                                   │ 2. valida o evento com Zod
                                   │ 3. aplica em transação + grava WebhookEvent (idempotência)
                                   ▼
                       Subscription ACTIVE, Payment SUCCEEDED, User.plan = PRO
```

**Cartões de teste**

| Número | Resultado |
| --- | --- |
| `4242 4242 4242 4242` | Aprovado |
| `4000 0000 0000 0002` | Recusado: cartão recusado pelo emissor |
| `4000 0000 0000 9995` | Recusado: saldo insuficiente |

Qualquer validade futura (`MM/AA`) e qualquer CVC de 3 dígitos. O número do cartão nunca é salvo, só os 4 últimos dígitos.

Uma recusa responde `402 PAYMENT_FAILED`, registra o `Payment` com status `FAILED` e deixa a mesma sessão de checkout aberta para tentar outro cartão. O cancelamento (`Plano e cobrança` > `Cancelar assinatura`) dispara o evento `subscription.canceled`, que volta a conta para o Free na hora.

### Eventos

| `type` | Efeito |
| --- | --- |
| `checkout.completed` | Checkout `COMPLETED`, cria `Payment` aprovado, faz upsert da `Subscription` (`ACTIVE`, renova em 30 dias) e muda `User.plan`. |
| `payment.failed` | Checkout `FAILED` e cria `Payment` recusado com o motivo. |
| `subscription.canceled` | `Subscription` vira `CANCELED` e `User.plan` volta para `FREE`. |

### Garantias do endpoint `POST /api/webhooks/billing`

- **Autenticidade**: cabeçalho `x-webhook-signature: t=<unix>,v1=<hex>`, com `v1 = HMAC-SHA256(WEBHOOK_SECRET, "<t>.<corpo cru>")`. A comparação é em tempo constante.
- **Anti-replay**: eventos com `t` a mais de 5 minutos do relógio do servidor são rejeitados.
- **Idempotência**: o `id` do evento é a chave primária de `WebhookEvent`. Reentregas respondem `200` com `"duplicate": true` e não repetem efeitos.
- **Atomicidade**: registro do evento e efeitos rodam na mesma transação. Se algo falhar, nada é gravado e o provedor pode reenviar.

### Testando o webhook com curl

Com o servidor rodando e o `.env` carregado no shell:

```bash
set -a; . ./.env; set +a
```

Monte um evento e assine:

```bash
BODY='{"id":"evt_teste_1","createdAt":"2026-01-01T00:00:00Z","type":"subscription.canceled","data":{"subscriptionId":"sub_x","userId":"usr_x"}}'
TS=$(date +%s)
SIG=$(printf '%s' "$TS.$BODY" | openssl dgst -sha256 -hmac "$WEBHOOK_SECRET" -hex | sed 's/^.* //')
```

Envie:

```bash
curl -i -X POST http://localhost:3000/api/webhooks/billing -H "content-type: application/json" -H "x-webhook-signature: t=$TS,v1=$SIG" -d "$BODY"
```

Respostas esperadas: assinatura ausente ou errada dá `401 INVALID_SIGNATURE`; corpo fora do schema dá `422 VALIDATION_ERROR`; assinatura inexistente (como neste exemplo) dá `404 NOT_FOUND`. Com `subscriptionId` e `userId` reais (veja no `npm run db:studio`), dá `200`, e repetir o mesmo `BODY` devolve `"duplicate": true`.

### Trocando pelo provedor real

1. Substitua `src/lib/billing/mock-provider.ts` pela SDK do provedor: `POST /api/checkout` cria a sessão lá e devolve a URL hospedada dele.
2. Em `src/lib/billing/signature.ts`, use a verificação de assinatura do provedor (o Stripe usa exatamente o formato `t=...,v1=...`).
3. Mapeie os eventos dele para os três `type` em `src/lib/validations/billing.ts`. `applyEvent()` em `webhook.ts` não muda.
4. Remova `/checkout/[sessionId]` e `/api/checkout/[id]/confirm`, que só existem na simulação.

---

## Validação e tratamento de erros

**Zod em todas as fronteiras**: formulários de auth, corpo das rotas de API, cartão no checkout (o mesmo schema valida no navegador para feedback imediato e no servidor), eventos de webhook, query string da tabela e variáveis de ambiente.

**Um vocabulário de erros** (`src/lib/errors.ts`):

| `code` | HTTP | Quando |
| --- | --- | --- |
| `BAD_REQUEST` | 400 | JSON malformado |
| `UNAUTHORIZED` | 401 | Sem sessão válida, ou login incorreto |
| `INVALID_SIGNATURE` | 401 | Webhook sem assinatura válida |
| `PAYMENT_FAILED` | 402 | Cartão recusado |
| `FORBIDDEN` | 403 | Sem permissão |
| `PLAN_REQUIRED` | 403 | Recurso exclusivo do Pro |
| `NOT_FOUND` | 404 | Recurso inexistente ou de outro usuário |
| `CONFLICT` | 409 | Estado incompatível (já é Pro, checkout já pago, registro duplicado) |
| `GONE` | 410 | Checkout expirado |
| `VALIDATION_ERROR` | 422 | Falha de schema Zod, com `fieldErrors` |
| `RATE_LIMITED` | 429 | Muitas tentativas |
| `INTERNAL_ERROR` | 500 | Qualquer erro inesperado (detalhes só no log) |

**Rotas de API** são envolvidas por `withApiHandler()` e sempre respondem no mesmo formato:

```json
{ "data": { "...": "..." } }
```

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Confira os campos destacados.",
    "fieldErrors": { "number": ["Esse número de cartão não é válido. Confira os dígitos."] },
    "requestId": "8f0c..."
  }
}
```

Dentro de um handler, basta lançar: `throw Errors.planRequired()`. `ZodError` vira `VALIDATION_ERROR`, erros conhecidos do Prisma (`P2002`, `P2025`) viram `CONFLICT`/`NOT_FOUND`, e o resto vira `INTERNAL_ERROR`, logado com o `requestId` (também devolvido no cabeçalho `x-request-id`).

**Server Actions** devolvem `ActionState` (`{ status, message, fieldErrors, values }`) via `actionError()`, com os mesmos códigos e mensagens. `redirect()` e `notFound()` continuam funcionando.

**No navegador**, `apiFetch()` (`src/lib/api-client.ts`) devolve `data` ou lança `ApiClientError` com `code`, `status` e `fieldErrors`, para a UI decidir (ex.: `UNAUTHORIZED` leva ao cadastro).

**Páginas** têm `error.tsx` (com o `digest` para o suporte), `global-error.tsx`, `not-found.tsx` e `loading.tsx` no dashboard.

---

## Docker

A imagem é multi-stage: instala dependências, gera o build `standalone` do Next (só o necessário para rodar), e na imagem final roda como usuário `node` (não root). Ao subir, o entrypoint aplica as migrações pendentes (`prisma migrate deploy`) e só então inicia o servidor. O SQLite fica no volume `app-data`.

Com `SESSION_SECRET` e `WEBHOOK_SECRET` definidos no `.env` (o compose lê esse arquivo e recusa subir sem eles):

```bash
docker compose up -d --build
```

Acompanhe os logs até ver `Ready`:

```bash
docker compose logs -f app
```

Opcional: crie a conta demo dentro do volume:

```bash
docker compose --profile seed run --rm seed
```

A app fica em http://localhost:3000 (mude com `PORT` no `.env`). O healthcheck usa `GET /api/health`, que também testa o banco.

Backup do banco:

```bash
docker compose cp app:/app/data/app.db ./backup-app.db
```

---

## Checklist de produção

- [ ] `SESSION_SECRET` e `WEBHOOK_SECRET` longos e aleatórios, fora do repositório.
- [ ] `APP_URL` com `https://` (ativa o cookie `Secure`) e TLS no proxy reverso (Caddy, Nginx, Traefik).
- [ ] Backup do volume `app-data` (ex.: [Litestream](https://litestream.io) para replicar o SQLite em S3).
- [ ] Uma única instância da app, que é o modelo do SQLite. Para escalar horizontalmente, migre para Postgres (abaixo) e mova o rate limit para Redis.
- [ ] Provedor de pagamento real no lugar do simulado, e a URL do webhook cadastrada nele.
- [ ] `npm run check` no CI a cada pull request.
- [ ] Remover a geração de clientes de exemplo no cadastro.
- [ ] Logs: `src/lib/logger.ts` escreve uma linha por evento. Troque por pino/Datadog/Sentry se precisar.

---

## Como evoluir

**Novo recurso Pro**: adicione a flag em `PLAN_LIMITS` (`src/lib/billing/plans.ts`), cheque no servidor (`if (!PLAN_LIMITS[user.plan].minhaFlag) throw Errors.planRequired()`), e só então esconda ou mostre o botão na UI.

**Nova rota de API**:

```ts
export const POST = withApiHandler(async (request) => {
  const user = await requireApiUser();
  const input = await parseJson(request, meuSchema);
  // ...
  return ok(resultado, { status: 201 });
});
```

**Migrar para Postgres**: troque `provider = "sqlite"` por `"postgresql"` no schema, instale `@prisma/adapter-pg` e use `PrismaPg` em `src/lib/db.ts`, apague `prisma/migrations` e gere de novo com `npm run db:migrate`. Na busca da tabela, adicione `mode: "insensitive"` aos filtros `contains`.

**Proteger uma nova área**: adicione o prefixo em `PROTECTED_PREFIXES` (`src/lib/auth/constants.ts`) e no `matcher` de `src/proxy.ts`, e chame `requireUser()` no layout ou na página.

---

## Solução de problemas

| Sintoma | Causa provável |
| --- | --- |
| `Variáveis de ambiente inválidas` ao abrir uma página | `.env` ausente ou com segredos curtos. Compare com `.env.example`. |
| `Cannot find module '@/generated/prisma/client'` | O client não foi gerado. Rode `npm run db:generate`. |
| `The table main.User does not exist` | Migrações não aplicadas. Rode `npm run db:migrate`. |
| Erro ao compilar `better-sqlite3` no `npm install` | Falta toolchain nativa. No Debian/Ubuntu, `apt install python3 make g++`. No macOS, `xcode-select --install`. |
| Login funciona em `localhost`, mas o cookie some em produção | `APP_URL` está com `https://`, mas o site é servido em HTTP. Configure TLS. |
| Webhook responde `401` com `fora da janela de tolerância` | O relógio do servidor está dessincronizado (ative NTP) ou o evento é um replay antigo. |

---

## Stack

Next.js 16.5 · React 19.3 · TypeScript 5.9 · Tailwind CSS 4 · Prisma 7.10 (driver adapter `better-sqlite3`) · Zod 4 · jose 6 · bcryptjs 3 · Recharts 3 · ESLint 9
