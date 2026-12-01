# Plano: Home (listagem de produtos)

Spec: [specs/home.md](../specs/home.md) · Branch: `feat/home-products` · Depende da [Fase 0](_orquestracao.md#fase-0-fundação-eu-sequencial-antes-dos-subagents)

## Objetivo
A home (`/`) lista publicamente todos os produtos, com paginação por rolagem infinita. Cada card mostra imagem, nome e descrição, e o nome leva para `/products/{id}`. Também existe um endpoint para inserir produtos manualmente.

## Decisões (recomendação entre parênteses; sigo a recomendação se você não comentar)
1. **Coluna de imagem:** a spec manda exibir imagem e receber "imagem" no POST, mas a lista de colunas não tem esse campo. **(Recomendado: adicionar `image_url text` opcional e receber uma URL.)** Upload para o Supabase Storage fica para depois.
2. **`score: boolean`:** como nota, o tipo booleano não faz sentido. **(Recomendado: `score numeric(2,1)` opcional, de 0 a 5, sem uso nesta entrega.)** A nota média será calculada a partir das avaliações (feature feedback). Alternativa: manter `boolean` como está na spec.
3. **Rota `/products` para GET e POST:** no tRPC, um mesmo path não pode ser query e mutation ao mesmo tempo. **(Recomendado: Route Handler do Next em `src/app/api/v1/products/route.ts` com `GET` e `POST`**, que mantém as duas URLs exatamente como na spec. Uma rota estática tem prioridade sobre `[trpc]`.) A spec diz "POST `/products`"; interpreto como `/api/v1/products`, seguindo o padrão das demais. Alternativa: tRPC com `products` (GET) e `create-product` (POST), que muda a URL do POST.
4. **Proteção do POST:** a spec não diz quem pode inserir. Um endpoint público de escrita permitiria que qualquer pessoa cadastrasse produtos. **(Recomendado: `Authorization: Bearer <PRODUCTS_ADMIN_TOKEN>`**, comparado em tempo constante. Sem o token configurado, o endpoint responde `503`.) Assim a home também não depende da sessão do sign-in.
5. **Formato do GET:** a spec diz "200 ou array vazio". A paginação precisa de cursor, então **(Recomendado: `{ "items": [...], "nextCursor": "..." | null }`)**. Sem produtos, a resposta é `{ "items": [], "nextCursor": null }`.
6. **"Você não deve" e "performance de criação de conta"** foram copiados da spec de sign-up. Interpreto como "nada fora da listagem e inserção de produtos".

## Banco de dados
Migration `supabase/migrations/20261201000000_create_products.sql`:

```sql
create table if not exists public.products (
  id text primary key,                 -- nanoid gerado na API
  name text not null,
  description text,
  image_url text,
  external_link text not null,
  score numeric(2,1) check (score between 0 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_created_at_id_idx on public.products (created_at desc, id desc);
alter table public.products enable row level security;  -- só o servidor (secret key) acessa, como em accounts
create trigger products_set_updated_at before update on public.products
  for each row execute function public.set_updated_at(); -- função já criada na migration de accounts
```

O índice `(created_at desc, id desc)` atende à paginação por cursor sem `OFFSET`, que fica lento conforme a tabela cresce.

## Contrato da API

**`GET /api/v1/products?limit=12&cursor=<opaco>`** (público)

| Status | Quando | Corpo |
|---|---|---|
| `200` | Sempre que os parâmetros são válidos | `{ items: Product[], nextCursor: string \| null }` |
| `400` | `limit` fora de 1..50 ou cursor inválido | `{ error: { message, fieldErrors } }` |

`Product` = `{ id, name, description, imageUrl, externalLink, createdAt }`. O cursor é base64url de `createdAt|id`, e a ordenação é `created_at desc, id desc`.

**`POST /api/v1/products`** (body JSON, `Authorization: Bearer ...`)

```json
{ "name": "Fone X", "externalLink": "https://...", "imageUrl": "https://...", "description": "..." }
```

| Status | Quando |
|---|---|
| `201` | Criado: `{ "id": "<nanoid>" }` |
| `400` | JSON mal formatado ou dados inválidos (`name` com 1 a 120 caracteres, `externalLink` e `imageUrl` com URL http(s), `description` com até 500 caracteres) |
| `401` | Token ausente ou inválido |
| `503` | `PRODUCTS_ADMIN_TOKEN` não configurado |
| `500` | Erro interno sem detalhes |

Os campos seguem o camelCase da API que já existe (`firstName`), e não o `external_link` da spec.

## Back-end
1. `src/lib/validation/product.ts`: schemas zod para criação e paginação.
2. `src/server/products/product-repository.ts`: implementa o contrato da Fase 0. Cria `supabase-product-repository.ts` (keyset com `.or("created_at.lt.X,and(created_at.eq.X,id.lt.Y)")`, que **precisa ser conferido** no Context7) e `in-memory-product-repository.ts` para os testes. `getProductRepository()` devolve a implementação do Supabase.
3. `src/server/products/list-products.ts` e `create-product.ts`: serviços com dependências injetáveis, no mesmo padrão do `sign-up.ts`.
4. `src/app/api/v1/products/route.ts`: apenas `GET` e `POST`, delegando para uma função testável `createProductsHandler(deps)`, no mesmo padrão do `createApiHandler`.

## Front-end
1. **`src/app/(platform)/page.tsx`** substitui o esqueleto da Fase 0.
   - Cabeçalho da página com título e subtítulo.
   - Primeira página de produtos renderizada no servidor, dentro de `<Suspense>` com skeleton de cards. Isso mostra conteúdo rápido e ajuda SEO.
   - O agente avalia, pela documentação do Next 16, se `"use cache"` com `cacheLife` curto na primeira página compensa.
2. **`src/components/products/product-grid.tsx`** (client):
   - `useInfiniteQuery` do React Query, com `initialData` vinda do servidor e `getNextPageParam` igual a `nextCursor`.
   - Um sentinela com `IntersectionObserver` nativo (sem dependência nova) carrega a próxima página com `rootMargin` antecipado.
   - Estados: carregando mais (skeletons), fim da lista, erro com "Tentar novamente", lista vazia com uma ilustração ou mensagem amigável.
3. **`src/components/products/product-card.tsx`**:
   - Imagem com proporção fixa (`<img loading="lazy">` com `object-cover`; sem imagem, um placeholder com a inicial do produto nas cores da marca), nome como `Link` para `/products/{id}` e descrição limitada a 2 ou 3 linhas (`line-clamp`).
   - Hover sutil, foco visível, grid responsivo de 1, 2, 3 e 4 colunas.
   - A página de detalhes é da feature feedback; até o merge, o link leva a um 404.

## Testes (`bun test`)
- `product.test.ts` (schemas): URLs inválidas, nome vazio ou longo demais, `limit` fora da faixa.
- `list-products.test.ts`: ordenação, `nextCursor` correto, última página com `nextCursor: null`, desempate por `id` com o mesmo `created_at`, lista vazia.
- `route.test.ts` (handler): `GET` `200` vazio e paginado; `400` para cursor inválido; `POST` `201`, `400` (JSON mal formatado e dados inválidos), `401` sem token ou com token errado, `503` sem o env, `500` sem vazar detalhes.
- Lógica do cursor (encode/decode) testada isoladamente.

## Fora de escopo
Página de detalhes (feature feedback), busca, filtros, edição e exclusão de produtos, upload de imagem, cálculo e exibição de nota.

## Pronto quando
- [ ] Migration criando `products` com índice, RLS e trigger
- [ ] `GET /api/v1/products` paginado, `200` também sem produtos
- [ ] `POST /api/v1/products` protegido por token, `201` com o id gerado por `nanoid`
- [ ] Home com rolagem infinita, cards com imagem, nome (link) e descrição, e estados de carregamento, vazio e erro
- [ ] `bun test`, `bun run typecheck` e `bun run lint` verdes
- [ ] Relatório para a integração: `PRODUCTS_ADMIN_TOKEN`, um exemplo de `curl` para inserir produtos e a migration a aplicar
