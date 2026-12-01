# Módulo de engajamento — sistema de avaliação de produto

Stack e decisões de arquitetura: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Especificações: [specs/](specs/).

## Pré-requisitos
- [Bun](https://bun.sh) 1.4+
- Um projeto no [Supabase](https://supabase.com)

## Configuração
1. Instale as dependências: `bun install`
2. Copie `.env.example` para `.env.local` e preencha:

   | Variável | Uso |
   |---|---|
   | `SUPABASE_URL` / `SUPABASE_SECRET_KEY` | Acesso ao banco, só no servidor (nunca exponha a chave no navegador) |
   | `SESSION_SECRET` | Assina o cookie de sessão. Obrigatória, com 32+ caracteres: `openssl rand -base64 32` |
   | `PRODUCTS_ADMIN_TOKEN` | Token exigido por `POST /api/v1/products`. Sem ele, o endpoint responde `503` |
   | `OPENAI_API_KEY` | Chave da OpenAI usada pelo agente Mastra que gera o resumo por IA das avaliações. Sem ela, o card do resumo mostra "Não foi possível gerar o resumo agora" e o resto da página funciona normalmente |
   | `AI_SUMMARY_MODEL` | Opcional. Modelo do resumo no formato `provedor/modelo` do Mastra. Padrão: `openai/gpt-4.1-mini` |

3. Execute as migrations, **nesta ordem**, no SQL Editor do Supabase (ou com `supabase db push`, se usar a Supabase CLI):
   1. [20261130000000_create_accounts.sql](supabase/migrations/20261130000000_create_accounts.sql)
   2. [20261201000000_create_products.sql](supabase/migrations/20261201000000_create_products.sql)
   3. [20261201000100_create_products_feedbacks.sql](supabase/migrations/20261201000100_create_products_feedbacks.sql) (tem chaves estrangeiras para `accounts` e `products`)
   4. [20261201000200_add_products_external_link_unique.sql](supabase/migrations/20261201000200_add_products_external_link_unique.sql) (um produto por link; falha se já houver links repetidos, e o arquivo traz a consulta para encontrá-los)
   5. [20261201000300_create_products_ai_summaries.sql](supabase/migrations/20261201000300_create_products_ai_summaries.sql) (resumo por IA de cada produto; chave estrangeira para `products`)

## Páginas
| Rota | O que mostra |
|---|---|
| `/` | Produtos com rolagem infinita (público) |
| `/products/{id}` | Detalhes do produto, resumo por IA das avaliações, avaliações e formulário de nova avaliação (só para quem está logado) |

### Resumo por IA
A página do produto mostra, acima das avaliações, um resumo geral de todos os comentários escrito por um agente do [Mastra](https://mastra.ai/docs/agents/overview) ([src/mastra/agents/product-review-summary-agent.ts](src/mastra/agents/product-review-summary-agent.ts)) com o modelo `openai/gpt-4.1-mini`.

- O resumo fica salvo na tabela `products_ai_summaries`, junto com um hash (SHA-256) das avaliações que o geraram. Enquanto as avaliações e o modelo não mudam, a página reaproveita o resumo salvo e não chama o modelo.
- Quando entra uma avaliação nova, a próxima visita gera um resumo novo e substitui o anterior. O resumo carrega em streaming (alguns segundos), sem atrasar o produto e a lista de avaliações.
- Se a geração falhar, a página mostra o último resumo salvo. Se não houver nenhum, mostra um aviso no card. Produtos sem avaliações não exibem o card.
| `/auth/sign-up` | Criação de conta |
| `/auth/sign-in` | Login |

## Scripts
| Comando | O que faz |
|---|---|
| `bun dev` | Servidor de desenvolvimento em http://localhost:3000 |
| `bun run build` / `bun start` | Build e servidor de produção |
| `bun test` | Testes automatizados |
| `bun run typecheck` | Checagem de tipos (gera os tipos de rota do Next antes) |
| `bun run lint` | Lint e formatação com Biome (`bun run format` aplica a formatação) |

## API
A API usa tRPC em `/api/v1`. Cada procedure vira uma rota (`POST /api/v1/<procedure>`), com o input como JSON no body.
A exceção é `/api/v1/products`, um Route Handler do Next com `GET` e `POST` no mesmo caminho (no tRPC, um caminho não pode ser query e mutation ao mesmo tempo).

### `POST /api/v1/sign-up`
```json
{ "firstName": "Ana", "lastName": "Silva", "email": "ana@example.com", "password": "...", "confirmPassword": "..." }
```
| Status | Quando |
|---|---|
| `201` | Conta criada. Corpo: `{ "result": { "data": { "id": "<nanoid>" } } }` |
| `400` | Dados inválidos ou JSON mal formatado. `error.data.fieldErrors` traz os erros por campo |
| `409` | E-mail já cadastrado |
| `500` | Erro interno (detalhes só no log do servidor) |

### `POST /api/v1/sign-in`
```json
{ "email": "ana@example.com", "password": "..." }
```
| Status | Quando |
|---|---|
| `200` | Credenciais válidas. Corpo: `{ "result": { "data": { "id", "firstName", "lastName", "email" } } }` e cookie `session` (JWT HS256, `HttpOnly`, `SameSite=Lax`, `Path=/`, 7 dias, `Secure` em produção) |
| `400` | Dados inválidos ou JSON mal formatado (`error.data.fieldErrors`) |
| `401` | E-mail inexistente, senha errada ou conta inativa. A mensagem é sempre a mesma: `Email ou senha inválidos` |
| `500` | Erro interno |

### `GET /api/v1/products?limit=12&cursor=<nextCursor>`
Público. `limit` vai de 1 a 50 (padrão 12). Para a próxima página, envie em `cursor` o `nextCursor` da resposta anterior.

| Status | Quando |
|---|---|
| `200` | `{ "items": [{ "id", "name", "description", "imageUrl", "externalLink", "createdAt" }], "nextCursor": "..." \| null }`. Sem produtos: `{ "items": [], "nextCursor": null }` |
| `400` | `limit` ou `cursor` inválido (`{ "error": { "message", "fieldErrors" } }`) |

### `POST /api/v1/products`
Inserção de produtos em lote. Exige `Authorization: Bearer <PRODUCTS_ADMIN_TOKEN>`. O body é um **array JSON** com 1 a 100 produtos (para um produto só, envie um array com um item).
```bash
curl -X POST http://localhost:3000/api/v1/products \
  -H "Authorization: Bearer $PRODUCTS_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '[{"name":"Fone Aurora","externalLink":"https://example.com/fone","imageUrl":"https://picsum.photos/seed/fone/800/600","description":"Fone sem fio com cancelamento de ruído."}]'
```
Em cada item, `name` (1 a 255 caracteres) e `externalLink` (URL http/https) são obrigatórios. `imageUrl` (URL http/https) e `description` (até 500 caracteres) são opcionais.

Cada item é tratado de forma independente:
- **Inválido:** vai para `rejected`, com os erros, e os demais itens seguem normalmente.
- **Link já cadastrado** (ou repetido antes no mesmo lote): vai para `skipped` e não é inserido de novo. Por isso, reenviar o mesmo lote é seguro.
- **Válido e novo:** é inserido e vai para `created`. Todos os novos itens são gravados numa única operação.

`index` é a posição do item no array enviado:
```json
{
  "created": [{ "index": 0, "id": "<nanoid>" }],
  "skipped": [{ "index": 1, "reason": "already_exists" }, { "index": 2, "reason": "duplicate_in_request" }],
  "rejected": [{ "index": 3, "formErrors": [], "fieldErrors": { "externalLink": ["Informe uma URL http(s) válida"] } }]
}
```

| Status | Quando |
|---|---|
| `201` | Pelo menos um produto foi criado. Corpo no formato acima |
| `200` | Nenhum produto novo: todos os itens válidos já estavam cadastrados. Corpo no formato acima |
| `400` | JSON mal formatado, body que não é array, array vazio ou com mais de 100 itens (`{ "error": { "message" } }`), ou nenhum item válido (`{ "error": { "message", "rejected" } }`) |
| `401` | Token ausente ou inválido |
| `503` | `PRODUCTS_ADMIN_TOKEN` não configurado no servidor |
| `500` | Erro interno (detalhes só no log do servidor). O lote pode ser reenviado: links já gravados são ignorados |

### `POST /api/v1/product-feedbacks`
Exige o cookie de sessão. O autor vem sempre da sessão, nunca do body.
```json
{ "productId": "<nanoid>", "score": 4, "comment": "Muito bom, chegou rápido." }
```
`score` é um inteiro de 1 a 5, e `comment` tem de 3 a 1000 caracteres.

| Status | Quando |
|---|---|
| `201` | Avaliação criada: `{ "result": { "data": { "id": "<nanoid>" } } }` |
| `400` | Dados inválidos ou JSON mal formatado (`error.data.fieldErrors`) |
| `401` | Sem sessão válida, ou a conta da sessão não existe mais |
| `404` | Produto não existe |
| `500` | Erro interno |
