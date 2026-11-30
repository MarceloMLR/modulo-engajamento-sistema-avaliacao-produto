# Módulo de engajamento — sistema de avaliação de produto

Stack e decisões de arquitetura: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Especificações: [specs/](specs/).

## Pré-requisitos
- [Bun](https://bun.sh) 1.4+
- Um projeto no [Supabase](https://supabase.com)

## Configuração
1. Instale as dependências: `bun install`
2. Copie `.env.example` para `.env.local` e preencha `SUPABASE_URL` e `SUPABASE_SECRET_KEY`
   (a chave secreta fica só no servidor; nunca a exponha no navegador).
3. Crie a tabela `accounts` executando [supabase/migrations/20261130000000_create_accounts.sql](supabase/migrations/20261130000000_create_accounts.sql)
   no SQL Editor do Supabase (ou com `supabase db push`, se usar a Supabase CLI).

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
