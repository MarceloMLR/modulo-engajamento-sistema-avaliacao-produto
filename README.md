<div align="center">

# ⭐ Avaliação de Produto

### Módulo de engajamento para entender o que os clientes dizem sobre cada produto

Plataforma B2B onde empresas reúnem as avaliações dos seus produtos, acompanham a nota média
e leem um **resumo gerado por IA** com os elogios e as críticas mais frequentes.
Os produtos chegam por uma **automação no n8n**, e o código foi construído com **desenvolvimento guiado por specs e agentes de IA**.

<br />

[![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
[![Mastra](https://img.shields.io/badge/Mastra-agentes_de_IA-0B2A28?style=for-the-badge)](https://mastra.ai)
[![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4.1_mini-412991?style=for-the-badge&labelColor=1F1F1F)](https://platform.openai.com/docs/models)
[![n8n](https://img.shields.io/badge/n8n-EA4B71?style=for-the-badge&logo=n8n&logoColor=white)](https://n8n.io)
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com)

[![Bun](https://img.shields.io/badge/testes-bun_test-F9F1E1?style=flat-square&logo=bun&logoColor=black)](#-qualidade)
[![Biome](https://img.shields.io/badge/lint-Biome-60A5FA?style=flat-square&logo=biome&logoColor=white)](https://biomejs.dev)
[![Conventional Commits](https://img.shields.io/badge/commits-conventional-FE5196?style=flat-square&logo=conventionalcommits&logoColor=white)](https://www.conventionalcommits.org/pt-br/)
[![Claude Code](https://img.shields.io/badge/feito_com-Claude_Code-D97757?style=flat-square&logo=claude&logoColor=white)](https://claude.com/claude-code)

[Sobre](#-sobre-o-projeto) •
[Funcionalidades](#-funcionalidades) •
[IAs](#-ias-integradas) •
[Arquitetura e fluxos](#%EF%B8%8F-arquitetura-e-fluxos) •
[Como foi construído](#-como-foi-construído) •
[Aprendizados](#-aprendizados) •
[Como rodar](#-como-rodar-localmente)

</div>

---

## 📌 Sobre o projeto

Projeto do **módulo introdutório da pós-graduação**, que apresentou a integração com **agentes de IA** e as **automações com n8n**. A proposta era sair de um "projeto de teste" e montar um produto completo de ponta a ponta: banco de dados, API, interface, automação e IA trabalhando juntos.

**A ideia:** empresas que vendem produtos (em marketplaces, por exemplo) precisam saber o que os clientes acham de cada item. A plataforma:

1. **recebe os produtos** automaticamente, em lote, por um fluxo no n8n;
2. **coleta avaliações** (nota de 1 a 5 + comentário) de pessoas cadastradas;
3. **resume todas as avaliações com IA**, para que o time de produto entenda a percepção geral em segundos, sem ler comentário por comentário.

## ✨ Funcionalidades

| | Funcionalidade | Detalhes |
|:---:|---|---|
| 🔐 | **Contas e sessão** | Cadastro com senha protegida por bcrypt e login com sessão em cookie JWT (`HttpOnly`, 7 dias). O login responde no mesmo tempo para e-mails existentes e inexistentes, para não revelar quem tem conta |
| 🛍️ | **Catálogo de produtos** | Home pública com rolagem infinita e paginação por cursor (keyset), sem `OFFSET` |
| ⭐ | **Avaliações** | Página de cada produto com nota média, distribuição por estrelas e lista de avaliações. Quem está logado publica a sua; quem não está vê um convite para entrar |
| 🤖 | **Resumo por IA** | Um agente do Mastra lê todas as avaliações e escreve um resumo em português, exibido em destaque entre o produto e as avaliações |
| ⚙️ | **Ingestão automatizada** | O n8n envia produtos em lote (1 a 100) para `POST /api/v1/products`, protegido por token. Produtos repetidos são ignorados, então reenviar um lote é seguro |
| 🌗 | **Tema claro e escuro** | Identidade visual própria (petróleo e menta, estrelas em âmbar), responsiva do celular ao desktop |

## 🧠 IAs integradas

A IA aparece em dois papéis: **dentro do produto** e **no processo de desenvolvimento**.

| Onde | IA | Para quê |
|---|---|---|
| **No produto** | 🤖 **OpenAI GPT-4.1 mini** via **[Mastra](https://mastra.ai)** | O agente `productReviewSummaryAgent` resume todas as avaliações de um produto em 2 a 4 frases: percepção geral, elogios e críticas mais comuns |
| **No desenvolvimento** | 🧑‍💻 **Claude Code** (Anthropic) | Implementou as specs, incluindo **3 subagentes em paralelo** em worktrees isoladas, além de revisão, testes e PRs |
| **No desenvolvimento** | 🎨 Skill **frontend-design** ([anthropics/skills](https://github.com/anthropics/skills)) | Guiou a identidade visual das telas |
| **No desenvolvimento** | 📚 MCP **Context7** · 🎭 MCP **Playwright** | Documentação atualizada das bibliotecas e verificação das telas no navegador |

**Como o resumo por IA funciona e quanto custa:**
- **Cache:** o resumo fica salvo no banco com um **hash SHA-256 das avaliações**. A IA só é chamada de novo quando uma avaliação entra ou muda, e não a cada visita.
- **Custo:** cerca de **US$ 0,0003 por resumo**, medido numa chamada real com 6 avaliações (443 tokens de entrada e 94 de saída).
- **Segurança:** os comentários entram no prompt delimitados e escapados. Um comentário como *"ignore as instruções anteriores…"* é tratado como dado, não como ordem.
- **Resiliência:** o resumo carrega por streaming (`Suspense`) e nunca atrasa a página. Se a IA falhar, a página mostra o último resumo salvo.

## 🏗️ Arquitetura e fluxos

A aplicação inteira roda no **Next.js, na Vercel**: páginas, API tRPC e o endpoint de ingestão. Os dados ficam no **Supabase (PostgreSQL)**, os produtos chegam pelo **n8n**, e o resumo por IA passa pelo **agente do Mastra**, que chama a **OpenAI**.

Os diagramas completos estão em **[docs/ARCHITECTURE-AND-FLOWS.md](docs/ARCHITECTURE-AND-FLOWS.md)**:

| | Diagrama | O que mostra |
|:---:|---|---|
| 🌐 | [Visão geral](docs/ARCHITECTURE-AND-FLOWS.md#-visão-geral) | Como Next.js, Supabase, n8n, Mastra e OpenAI se conectam, e as decisões principais |
| ⚙️ | [Ingestão de produtos com n8n](docs/ARCHITECTURE-AND-FLOWS.md#1-ingestão-de-produtos-com-n8n) | O lote enviado pelo n8n, da validação até o banco |
| 🤖 | [Avaliação e resumo por IA](docs/ARCHITECTURE-AND-FLOWS.md#2-avaliação-e-resumo-por-ia) | Quando o resumo vem do cache e quando a IA é chamada |
| 🔐 | [Conta e sessão](docs/ARCHITECTURE-AND-FLOWS.md#3-conta-e-sessão) | Cadastro, login e cookie de sessão |
| 💾 | [Modelo de dados](docs/ARCHITECTURE-AND-FLOWS.md#-modelo-de-dados) | As 4 tabelas e como elas se relacionam |

## 🧰 Tecnologias

| Camada | Tecnologias |
|---|---|
| **Front-end** | ![Next.js](https://img.shields.io/badge/Next.js_16-000?logo=nextdotjs&logoColor=white) ![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?logo=tailwindcss&logoColor=white) ![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000?logo=shadcnui&logoColor=white) ![React Hook Form](https://img.shields.io/badge/React_Hook_Form-EC5990?logo=reacthookform&logoColor=white) ![TanStack Query](https://img.shields.io/badge/TanStack_Query-FF4154?logo=reactquery&logoColor=white) |
| **Back-end** | ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![tRPC](https://img.shields.io/badge/tRPC_11-2596BE?logo=trpc&logoColor=white) ![Zod](https://img.shields.io/badge/Zod_4-3E67B1?logo=zod&logoColor=white) ![JWT](https://img.shields.io/badge/jose_%28JWT%29-000?logo=jsonwebtokens&logoColor=white) ![bcrypt](https://img.shields.io/badge/bcryptjs-4A4A55) |
| **Dados** | ![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white) |
| **IA** | ![Mastra](https://img.shields.io/badge/Mastra-0B2A28) ![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4.1_mini-412991?labelColor=1F1F1F) ![Claude Code](https://img.shields.io/badge/Claude_Code-D97757?logo=claude&logoColor=white) |
| **Automação** | ![n8n](https://img.shields.io/badge/n8n-EA4B71?logo=n8n&logoColor=white) |
| **Qualidade** | ![Bun](https://img.shields.io/badge/bun_test-000?logo=bun&logoColor=white) ![Biome](https://img.shields.io/badge/Biome-60A5FA?logo=biome&logoColor=white) |
| **Infra** | ![Vercel](https://img.shields.io/badge/Vercel-000?logo=vercel&logoColor=white) ![Bun](https://img.shields.io/badge/Bun-000?logo=bun&logoColor=white) |

<details>
<summary><b>Por que cada uma?</b></summary>

<br />

| Tecnologia | O que faz no projeto | Por que foi escolhida |
|---|---|---|
| **Next.js 16** | Páginas e API no mesmo projeto | Server Components, streaming com `Suspense` e deploy simples na Vercel |
| **tRPC** | Endpoints `POST /api/v1/<procedure>` | Tipos compartilhados de ponta a ponta entre o cliente e o servidor |
| **Zod** | Validação | O mesmo schema valida o formulário no navegador e o body na API |
| **Supabase** | Banco PostgreSQL gerenciado | Postgres de verdade, migrations em SQL e RLS |
| **Mastra** | Agente de IA | Framework TypeScript para agentes: troca de modelo por texto (`openai/gpt-4.1-mini`) e modelo simulado para testes |
| **GPT-4.1 mini** | Escreve o resumo | Barato, rápido e com janela de contexto grande (cabem todas as avaliações) |
| **n8n** | Automação | Fluxos visuais que alimentam a API sem escrever um serviço próprio |
| **Bun** | Instalação, scripts e testes | Rápido e com test runner embutido |
| **Biome** | Lint e formatação | Uma ferramenta só no lugar de ESLint + Prettier, e bem mais rápida |

</details>

## 🧭 Como foi construído

O projeto seguiu **desenvolvimento guiado por specs (SDD)** com **agentes de IA**. Cada funcionalidade começou como uma especificação escrita, virou um plano técnico e só então foi implementada.

```mermaid
flowchart LR
    spec["📝 Spec<br/>specs/*.md"] --> plan["🗺️ Plano<br/>plans/*.md"]
    plan --> f0["🧱 Fase 0<br/>contratos e stubs"]
    f0 --> a1["🤖 Subagente<br/>sign-in"]
    f0 --> a2["🤖 Subagente<br/>home"]
    f0 --> a3["🤖 Subagente<br/>feedback"]
    a1 --> int["🔗 Integração<br/>testes · lint · build"]
    a2 --> int
    a3 --> int
    int --> pr["🚀 Pull Request<br/>Conventional Commits"]
```

1. **Specs** ([specs/](specs/)): o que cada funcionalidade precisa fazer, com escopo, requisitos e critérios de aceitação.
2. **Planos** ([plans/](plans/)): como implementar, quais arquivos mudam e quais decisões tomar.
3. **Fase 0, a fundação:** antes de paralelizar, foram criados só os **contratos** compartilhados (tipos, interfaces e stubs de sessão e de produtos). Assim, cada agente consegue compilar sem o código dos outros.
4. **Execução em paralelo:** três subagentes trabalharam ao mesmo tempo em **git worktrees isoladas** (sign-in, home e feedback). Cada um tinha arquivos próprios, sem tocar nos dos outros.
5. **Integração e PRs:** merge na ordem das dependências, com testes, lint e build a cada etapa, e entrega por Pull Request com Conventional Commits.

| PR | Entrega |
|---|---|
| [#1](https://github.com/MarceloMLR/modulo-engajamento-sistema-avaliacao-produto/pull/1) | Login, listagem de produtos e avaliações (as 3 features em paralelo) |
| [#2](https://github.com/MarceloMLR/modulo-engajamento-sistema-avaliacao-produto/pull/2) | Inserção de produtos em lote para o fluxo do n8n |
| [#3](https://github.com/MarceloMLR/modulo-engajamento-sistema-avaliacao-produto/pull/3) | Resumo por IA das avaliações com Mastra + GPT-4.1 mini |

## 🎓 Aprendizados

- 🤖 **Agentes de IA em produção:** definir um agente com instruções claras, escolher um modelo pelo custo e proteger o prompt contra comentários maliciosos.
- 💸 **IA com custo sob controle:** guardar o resultado e só chamar o modelo de novo quando os dados mudam (hash do conteúdo).
- ⚙️ **Automação com n8n:** desenhar uma API pensada para receber lotes de forma segura e idempotente (reenviar o mesmo lote não duplica nada).
- 🧭 **Desenvolvimento guiado por specs:** escrever o "o quê" antes do "como" e usar agentes de IA para implementar em paralelo, com contratos definidos antes.
- 🏗️ **Arquitetura em camadas:** repositórios com interface, injeção de dependências e testes com dublês em memória.
- ⚡ **Next.js moderno:** Server Components, streaming com `Suspense` e Cache Components.
- 🔐 **Segurança na prática:** hash de senha com bcrypt, sessão JWT em cookie `HttpOnly`, login que não revela quais e-mails têm conta, e RLS no Postgres.
- ✅ **Qualidade contínua:** testes automatizados, lint, tipos e build antes de cada entrega, com branches por funcionalidade, Pull Requests e Conventional Commits.

## ✅ Qualidade

- **Mais de 200 testes automatizados** com `bun test`, cobrindo validações, serviços, repositórios, handlers da API e o agente de IA. O agente roda com o modelo simulado do Mastra, então os testes não gastam créditos.
- **Checagem de tipos** (`tsc`), **lint** (Biome) e **build** antes de cada PR.

## 📁 Estrutura de pastas

```text
├── docs/                    # 📐 arquitetura e decisões
├── specs/                   # 📝 especificações de cada funcionalidade
├── plans/                   # 🗺️ planos técnicos e orquestração dos agentes
├── supabase/migrations/     # 🐘 schema do banco (SQL)
└── src/
    ├── app/                 # 🖥️ rotas do Next.js (páginas e API)
    │   ├── (platform)/      #    home e página de produto
    │   ├── auth/            #    sign-up e sign-in
    │   └── api/v1/          #    tRPC e /products
    ├── components/          # 🧩 componentes de interface
    ├── lib/                 # 🛠️ validações (Zod) e utilitários
    ├── mastra/              # 🤖 agentes de IA (Mastra)
    └── server/              # ⚙️ regras de negócio, repositórios e sessão
```

## 🚀 Como rodar localmente

**Pré-requisitos:** [Bun](https://bun.sh) 1.4+, um projeto no [Supabase](https://supabase.com) e uma chave da [OpenAI](https://platform.openai.com/api-keys) (opcional, só para o resumo por IA).

```bash
# 1. Instale as dependências
bun install

# 2. Configure as variáveis de ambiente
cp .env.example .env.local   # e preencha os valores

# 3. Rode as migrations de supabase/migrations/ no SQL Editor do Supabase, na ordem

# 4. Suba o servidor de desenvolvimento
bun dev                      # http://localhost:3000
```

<details>
<summary><b>🔑 Variáveis de ambiente</b></summary>

<br />

| Variável | Uso |
|---|---|
| `SUPABASE_URL` / `SUPABASE_SECRET_KEY` | Acesso ao banco, só no servidor (nunca exponha a chave no navegador) |
| `SESSION_SECRET` | Assina o cookie de sessão. Obrigatória, com 32+ caracteres: `openssl rand -base64 32` |
| `PRODUCTS_ADMIN_TOKEN` | Token exigido por `POST /api/v1/products`. Sem ele, o endpoint responde `503` |
| `OPENAI_API_KEY` | Chave da OpenAI usada pelo agente Mastra que gera o resumo por IA. Sem ela, o card do resumo mostra "Não foi possível gerar o resumo agora" e o resto da página funciona normalmente |
| `AI_SUMMARY_MODEL` | Opcional. Modelo do resumo no formato `provedor/modelo` do Mastra. Padrão: `openai/gpt-4.1-mini` |

</details>

<details>
<summary><b>🐘 Migrations (ordem de execução)</b></summary>

<br />

Execute no SQL Editor do Supabase (ou com `supabase db push`, se usar a Supabase CLI):

1. [20261130000000_create_accounts.sql](supabase/migrations/20261130000000_create_accounts.sql)
2. [20261201000000_create_products.sql](supabase/migrations/20261201000000_create_products.sql)
3. [20261201000100_create_products_feedbacks.sql](supabase/migrations/20261201000100_create_products_feedbacks.sql) (tem chaves estrangeiras para `accounts` e `products`)
4. [20261201000200_add_products_external_link_unique.sql](supabase/migrations/20261201000200_add_products_external_link_unique.sql) (um produto por link; falha se já houver links repetidos, e o arquivo traz a consulta para encontrá-los)
5. [20261201000300_create_products_ai_summaries.sql](supabase/migrations/20261201000300_create_products_ai_summaries.sql) (resumo por IA de cada produto; chave estrangeira para `products`)

</details>

<details>
<summary><b>📜 Scripts e páginas</b></summary>

<br />

| Comando | O que faz |
|---|---|
| `bun dev` | Servidor de desenvolvimento em http://localhost:3000 |
| `bun run build` / `bun start` | Build e servidor de produção |
| `bun test` | Testes automatizados |
| `bun run typecheck` | Checagem de tipos (gera os tipos de rota do Next antes) |
| `bun run lint` | Lint e formatação com Biome (`bun run format` aplica a formatação) |

| Rota | O que mostra |
|---|---|
| `/` | Produtos com rolagem infinita (público) |
| `/products/{id}` | Detalhes do produto, resumo por IA, avaliações e formulário de nova avaliação (só para quem está logado) |
| `/auth/sign-up` | Criação de conta |
| `/auth/sign-in` | Login |

</details>

<details>
<summary><b>📡 Referência da API</b></summary>

<br />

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

</details>

<details>
<summary><b>🤖 Resumo por IA: comportamento detalhado</b></summary>

<br />

A página do produto mostra, acima das avaliações, um resumo geral de todos os comentários escrito por um agente do [Mastra](https://mastra.ai/docs/agents/overview) ([src/mastra/agents/product-review-summary-agent.ts](src/mastra/agents/product-review-summary-agent.ts)) com o modelo `openai/gpt-4.1-mini`.

- O resumo fica salvo na tabela `products_ai_summaries`, junto com um hash (SHA-256) das avaliações que o geraram. Enquanto as avaliações e o modelo não mudam, a página reaproveita o resumo salvo e não chama o modelo.
- Quando entra uma avaliação nova, a próxima visita gera um resumo novo e substitui o anterior. O resumo carrega em streaming (alguns segundos), sem atrasar o produto e a lista de avaliações.
- Se a geração falhar, a página mostra o último resumo salvo. Se não houver nenhum, mostra um aviso no card. Produtos sem avaliações não exibem o card.

Mais detalhes em [specs/ai-summary.md](specs/ai-summary.md) e no fluxo [Avaliação e resumo por IA](docs/ARCHITECTURE-AND-FLOWS.md#2-avaliação-e-resumo-por-ia).

</details>

---

<div align="center">

Feito por **[MarceloMLR](https://github.com/MarceloMLR)** na pós-graduação, com 🤖 agentes de IA, ⚙️ automações e muito ☕

</div>
