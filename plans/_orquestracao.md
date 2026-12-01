# Orquestração: execução paralela de sign-in, home e feedback

Este documento descreve como as três features serão executadas em paralelo por subagents e integradas depois. Os planos de cada feature estão em [sign-in.md](sign-in.md), [home.md](home.md) e [feedback.md](feedback.md).

## Por que existe uma Fase 0

As três specs não são independentes:

| Dependência | Quem produz | Quem consome |
|---|---|---|
| Sessão (cookie + leitura da sessão) | sign-in | feedback (formulário protegido, `created_by`), header |
| Tabela e repositório de `products` | home | feedback (página de detalhes, FK `product_id`) |
| Layout base com header | sign-in | home e feedback (páginas renderizadas dentro dele) |

Além disso, todas mexeriam nos mesmos arquivos: `src/server/api/root.ts`, `handler.ts` (status `201` fixo para o sign-up), `trpc.ts` (Context), `src/app/page.tsx`, `src/app/layout.tsx`, `package.json`/`bun.lock`, `.env.example` e componentes shadcn.

Sem preparação, cada worktree ficaria sem compilar (faltariam código e tipos das outras features) e a integração viraria uma resolução de conflitos manual. A Fase 0 cria **apenas os contratos e os pontos de extensão** (tipos, interfaces, stubs, estrutura de pastas e dependências). A implementação continua com cada feature.

## Fase 0: fundação (eu, sequencial, antes dos subagents)

1. **Git:** o repositório já está ligado a `origin` (github.com/MarceloMLR/modulo-engajamento-sistema-avaliacao-produto), com a `main` local igual a `origin/main`. Os itens abaixo vão na branch `chore/parallel-foundation`, criada a partir da `main`, junto com as 3 specs novas e esta pasta `plans/`.
2. **Ambiente:** `bun install` e linha de base verde (`bun test`, `bun run typecheck`, `bun run lint`, `bun run build`).
3. **Roteador tRPC dividido por feature**
   - `src/server/api/routers/auth.ts` (sign-up movido para cá, sem mudar comportamento), `src/server/api/routers/product-feedbacks.ts` (vazio).
   - `root.ts` só junta os routers mantendo os paths planos (`sign-up`, `sign-in`, `product-feedbacks`), então as URLs continuam `POST /api/v1/<procedure>`.
   - `handler.ts`: o `201` fixo do sign-up vira um mapa `successStatusByPath` exportado por cada router.
4. **Context do tRPC:** passa a receber `req` e `resHeaders` (para o sign-in gravar o cookie) e ganha `session: Session | null`, preenchido por `readSessionFromRequest(req)`. Fica pronto um `protectedProcedure` (responde `401` sem sessão).
5. **Contrato de sessão (stub):** `src/server/auth/session.ts` com o tipo `Session` e as assinaturas `createSessionCookie`, `readSessionFromRequest` e `getCurrentSession`. Os stubs retornam `null` ou lançam "not implemented". **Quem implementa é o sign-in.**
6. **Contrato de produtos (stub):** `src/server/products/product-repository.ts` com os tipos `Product`, `NewProduct`, `ProductPage`, a interface `ProductRepository` (`list`, `findById`, `create`) e `getProductRepository()` (stub). **Quem implementa é a home.**
7. **Layout base (esqueleto):** route group `src/app/(platform)/layout.tsx` com `SiteHeader` mínimo (logo e alternância de tema) em `src/components/layout/site-header.tsx`. `src/app/page.tsx` (hoje redireciona para o sign-up) vira `src/app/(platform)/page.tsx` com título e esqueleto, o que já atende o item "home sem nada" da spec de sign-in.
8. **Dependências compartilhadas, instaladas uma vez só** (evita conflito em `bun.lock`):
   - `jose`: assinatura e verificação de JWT da sessão. É a biblioteca indicada no guia de autenticação do Next.js e roda em Node e Edge.
   - Componentes shadcn `avatar`, `skeleton` e `textarea`.
9. **`.env.example`:** adicionar `SESSION_SECRET` (sign-in) e `PRODUCTS_ADMIN_TOKEN` (home).
10. Commit na `chore/parallel-foundation`. As três branches de feature partem dela, sem esperar um merge na `main`.

## Fase 1: execução paralela (3 subagents)

| | sign-in | home | feedback |
|---|---|---|---|
| Branch / worktree | `feat/sign-in` | `feat/home-products` | `feat/product-feedbacks` |
| Isolamento | `isolation: worktree` | `isolation: worktree` | `isolation: worktree` |
| Plano | [sign-in.md](sign-in.md) | [home.md](home.md) | [feedback.md](feedback.md) |

### Divisão de arquivos (cada agente só altera o que é seu)

| Área | Dono |
|---|---|
| `src/server/auth/session.ts` (implementação), `src/server/accounts/*`, `src/server/api/routers/auth.ts`, `src/app/auth/sign-in/**`, `src/lib/validation/sign-in.ts`, `src/components/layout/**`, `src/app/(platform)/layout.tsx`, links em `src/app/auth/sign-up/**` | sign-in |
| `src/server/products/**` (implementação), `src/app/api/v1/products/route.ts`, `src/app/(platform)/page.tsx`, `src/components/products/**`, `src/lib/validation/product.ts`, migration `20261201000000_create_products.sql` | home |
| `src/server/product-feedbacks/**`, `src/server/api/routers/product-feedbacks.ts`, `src/server/api/trpc.ts` e `src/app/api/v1/[trpc]/route.ts` (só para registrar o repositório de feedbacks), `src/app/(platform)/products/[id]/**`, `src/components/feedback/**`, `src/lib/validation/product-feedback.ts`, migration `20261201000100_create_products_feedbacks.sql` | feedback |
| `README.md`, `package.json`, `bun.lock`, `next.config.ts`, `.env.example`, `src/app/layout.tsx`, `src/app/globals.css` | **ninguém** (só eu na integração). Se um agente precisar mudar algo aqui, ele reporta e não altera |

### Regras para todos os agentes
- Ler o guia relevante em `node_modules/next/dist/docs/` antes de escrever código (Next 16.4 com `cacheComponents: true`; ler `cookies()` exige `<Suspense>`). Consultar o Context7 para tRPC v11, Supabase, jose, react-hook-form e zod v4.
- Carregar a skill `frontend-design` do projeto e seguir a identidade visual que já existe: tokens de `globals.css` (petróleo/menta, estrelas em âmbar `--star`), Plus Jakarta Sans, utilitários `brand-surface`/`brand-backdrop`, componentes de `src/components/ui`, claro e escuro.
- Imagens externas (DiceBear, imagens de produto) com `<img>` e não com `next/image`, para não precisar alterar `remotePatterns` no `next.config.ts`, que não pertence a nenhum agente.
- Testes com `bun test`, usando repositórios em memória e o handler (padrão de `src/server/api/handler.test.ts`). Antes de terminar, rodar `bun test`, `bun run typecheck` e `bun run lint`, todos verdes.
- Código, nomes e commits em inglês, no formato Conventional Commits, feitos na branch do worktree. Sem push e sem PR: isso fica comigo.
- Relatório final do agente: arquivos alterados, decisões tomadas fora do plano, saída dos testes, pendências e o que eu preciso fazer na integração (README, env).

## Fase 2: integração (eu)

1. Merge na ordem **sign-in → home → feedback**, que é a ordem de dependência em tempo de execução. Depois de cada merge rodo `bun test`, `typecheck`, `lint` e `build`.
2. Conflitos esperados são pequenos e aditivos (por exemplo, `root.ts`). Se surgir algo além disso, devolvo para o agente da feature via `SendMessage`.
3. Revisar se os contratos foram respeitados: os stubs da Fase 0 não podem sobrar sem implementação.
4. Atualizar o `README.md` (endpoints, envs e migrations).
5. **Verificação ponta a ponta** com Playwright, usando o Supabase do `.env.local` depois de aplicar as migrations (ver pendências): criar conta, entrar, ver avatar no header, inserir produtos via `POST /api/v1/products`, rolagem infinita na home, abrir detalhes, avaliar logado e ver o bloqueio quando deslogado.

## Fase 3: entrega
- Ao final, apresento o resultado integrado (testes, build e verificação ponta a ponta). Push e PRs só quando você pedir.

## Pendências que dependem de você
1. **Migrations no Supabase:** a verificação ponta a ponta precisa das tabelas `products` e `products_feedbacks` no seu projeto Supabase. Você aplica pelo SQL Editor, ou eu aplico depois da sua autorização.
2. **`.env.local`:** na integração, acrescento `SESSION_SECRET` (gerado aleatoriamente) e `PRODUCTS_ADMIN_TOKEN`.
3. As decisões marcadas como **"Decisão"** em cada plano: se você não comentar, sigo a recomendação.
