# Plano: Feedback (avaliações de produtos)

Spec: [specs/feedback.md](../specs/feedback.md) · Branch: `feat/product-feedbacks` · Depende da [Fase 0](_orquestracao.md#fase-0-fundação-eu-sequencial-antes-dos-subagents)

## Objetivo
A página `/products/{id}` mostra o produto, lista todas as avaliações e, abaixo delas, mostra o formulário de nova avaliação (nota de 1 a 5 + comentário) para quem está logado, ou um bloco pedindo para entrar para quem não está.

## Como esta feature roda em paralelo
Ela usa dois contratos criados na Fase 0 e implementados por outras features:
- **Sessão** (`ctx.session` na API e `getCurrentSession()` nas páginas): implementada pelo sign-in. Neste worktree, o stub sempre retorna `null`. Por isso, os testes injetam a sessão direto no Context, e para visualizar o formulário durante o desenvolvimento o agente pode simular a sessão **só localmente, sem commit**.
- **Produtos** (`getProductRepository().findById`): implementado pela home. Neste worktree, os testes usam um repositório falso.

O funcionamento ponta a ponta só é verificado na integração, depois do merge de sign-in e home.

## Decisões (recomendação entre parênteses; sigo a recomendação se você não comentar)
1. **Endpoint:** a spec não define o path. **(Recomendado: procedure tRPC `product-feedbacks` = `POST /api/v1/product-feedbacks`**, com o mesmo nome da tabela e o mesmo padrão do sign-up/sign-in, usando `protectedProcedure`.) Alternativa REST: `POST /api/v1/products/{id}/feedbacks` como Route Handler.
2. **Listagem:** feita no servidor pela página, direto pelo repositório, sem endpoint GET. É mais rápido (não há ida e volta HTTP) e a spec só pede o endpoint de criação. Lista **todas** as avaliações, da mais recente para a mais antiga, como pede a spec.
3. **Comentário:** **(Recomendado: obrigatório, de 3 a 1000 caracteres.)** A spec diz "nota + comentário".
4. **Mais de uma avaliação por pessoa no mesmo produto:** a spec não restringe. **(Recomendado: permitir.)** Alternativa: `unique (product_id, created_by)` com `409`.
5. **Resumo da nota** (média e total, no topo da página): calculado na hora a partir das avaliações já carregadas, sem coluna nova. **(Recomendado: incluir.)** É barato e ajuda a ler a página. Não atualiza `products.score`.
6. **Depois de entrar**, a pessoa volta para `/`, como manda a spec de sign-in (não volta ao produto). Um retorno via `?next=` fica como melhoria futura.
7. "Você não deve" e "performance de criação de conta" foram copiados da spec de sign-up. Interpreto como "nada fora de detalhes do produto e avaliações".

## Banco de dados
Migration `supabase/migrations/20261201000100_create_products_feedbacks.sql`, com timestamp depois da migration de `products` por causa da FK:

```sql
create table if not exists public.products_feedbacks (
  id text primary key,                                   -- nanoid gerado na API
  score int not null check (score between 1 and 5),
  comment text not null check (char_length(comment) between 3 and 1000),
  created_at timestamptz not null default now(),
  created_by text not null references public.accounts(id) on delete cascade,
  product_id text not null references public.products(id) on delete cascade
);
create index if not exists products_feedbacks_product_created_idx
  on public.products_feedbacks (product_id, created_at desc);
alter table public.products_feedbacks enable row level security;  -- só o servidor acessa
```

## Contrato da API
`POST /api/v1/product-feedbacks` (body JSON, cookie de sessão)

```json
{ "productId": "V1StGXR8_Z5jdHi6B-myT", "score": 4, "comment": "Muito bom, chegou rápido." }
```

| Status | Quando |
|---|---|
| `201` | Criada: `{ "id": "<nanoid>" }` (registrado no mapa de status do router) |
| `400` | JSON mal formatado ou dados inválidos (`fieldErrors`) |
| `401` | Sem sessão válida |
| `404` | Produto não existe (violação de FK `23503` mapeada para `NOT_FOUND`, de forma atômica e sem consulta extra) |
| `500` | Erro interno sem detalhes |

`created_by` vem **sempre** de `ctx.session.accountId`, nunca do body.

## Back-end
1. `src/lib/validation/product-feedback.ts`: schema zod compartilhado entre o formulário e a API.
2. `src/server/product-feedbacks/`:
   - `product-feedback-repository.ts` com a interface (`create`, `listByProduct`) e o erro `ProductNotFoundError`.
   - `supabase-product-feedback-repository.ts`: `listByProduct` faz join com `accounts` para trazer o nome do autor (`select("..., accounts(first_name, last_name)")`, sintaxe **a conferir** no Context7). Nunca expõe o e-mail do autor.
   - `in-memory-product-feedback-repository.ts` e o serviço `create-product-feedback.ts`, no mesmo padrão do `sign-up.ts`.
3. Registro do repositório `feedbacks` no Context (`trpc.ts`) e no `route.ts`. São os únicos arquivos compartilhados que este agente altera.
4. `src/server/api/routers/product-feedbacks.ts`: procedure `product-feedbacks` com `protectedProcedure` e status `201`.

## Front-end
1. **`src/app/(platform)/products/[id]/page.tsx`**: busca o produto (`notFound()` se não existir) e as avaliações. Com `cacheComponents`, o que for dinâmico (params, sessão) fica dentro de `<Suspense>` com skeletons. As regras de `params` assíncrono no Next 16 serão conferidas na documentação local.
   - **Cabeçalho do produto:** imagem grande (`<img>`, com placeholder na cor da marca se não houver), nome, descrição, botão "Ver produto" (`externalLink`, `target="_blank" rel="noopener noreferrer"`) e o resumo da nota (média com o `StarRating` que já existe, mais o total de avaliações).
   - **Lista de avaliações:** avatar DiceBear (seed = id do autor), nome + sobrenome, estrelas, comentário e data relativa (`date-fns` com `ptBR`, por exemplo "há 2 dias", com a data completa no `title`). Sem avaliações: estado vazio convidando a ser a primeira pessoa a avaliar.
   - **Depois da lista:**
     - Logado: `ProductFeedbackForm`.
     - Deslogado: bloco destacado "Entre para avaliar este produto" com o botão "Entrar" para `/auth/sign-in` (e "Criar conta" como opção secundária).
2. **`src/components/feedback/star-rating-input.tsx`**: seletor de 1 a 5 estrelas, acessível como grupo de radio (navegação por setas, `aria-label` "Nota N de 5"), com hover e preview, na cor `--star`.
3. **`src/components/feedback/product-feedback-form.tsx`** (client): react-hook-form + `zodResolver`, `Textarea` com contador de caracteres e botão com spinner.
   - Erros: `Alert` vermelho (para `401`, "Sua sessão expirou, entre novamente"; para `404`, "Produto não encontrado"; os demais com mensagem genérica) e `fieldErrors` por campo.
   - Sucesso: limpa o formulário, `router.refresh()` para a nova avaliação aparecer na lista e uma confirmação discreta inline.

## Testes (`bun test`)
- `product-feedback.test.ts` (schema): nota 0 e 6, nota não inteira, comentário curto, longo ou vazio.
- `create-product-feedback.test.ts`: `created_by` vem da sessão e um `createdBy` enviado no input é ignorado; id gerado; produto inexistente vira `ProductNotFoundError`.
- `handler.test.ts` (bloco `POST /api/v1/product-feedbacks`): `201` com sessão injetada; `401` sem sessão; `400` para JSON mal formatado e dados inválidos; `404` para produto inexistente; `500` sem vazar detalhes.
- Funções puras da página (média, ordenação e formatação de data) testadas isoladamente.

## Fora de escopo
Editar ou excluir avaliações, responder avaliações, moderação, paginação das avaliações, atualizar `products.score`, voltar ao produto depois de entrar.

## Pronto quando
- [ ] Migration de `products_feedbacks` com FKs, `check` e índice
- [ ] `POST /api/v1/product-feedbacks` protegido por sessão, `201`/`400`/`401`/`404`
- [ ] `/products/{id}` com o produto, todas as avaliações e depois o formulário (logado) ou o bloco de autenticação (deslogado)
- [ ] `bun test`, `bun run typecheck` e `bun run lint` verdes
- [ ] Relatório para a integração: a migration (aplicar depois da de `products`) e os pontos a validar ponta a ponta

## Riscos
- É a feature mais dependente. Se o contrato de sessão ou de produtos mudar durante a execução, eu repasso a mudança a este agente via `SendMessage`.
- A visualização real só acontece na integração. Nos worktrees, a validação é por testes.
