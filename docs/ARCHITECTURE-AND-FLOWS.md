# 🏗️ Arquitetura e fluxos

[← Voltar ao README](../README.md) · Stack e decisões iniciais: [ARCHITECTURE.md](ARCHITECTURE.md)

Este documento mostra como as partes do sistema se conectam e o caminho que os dados percorrem em cada fluxo principal. Todos os diagramas são em [Mermaid](https://mermaid.js.org), e o GitHub os desenha automaticamente.

**Sumário**
- [🌐 Visão geral](#-visão-geral)
- [🧩 Decisões principais](#-decisões-principais)
- [🔄 Fluxos](#-fluxos)
  - [1. Ingestão de produtos com n8n](#1-ingestão-de-produtos-com-n8n)
  - [2. Avaliação e resumo por IA](#2-avaliação-e-resumo-por-ia)
  - [3. Conta e sessão](#3-conta-e-sessão)
- [💾 Modelo de dados](#-modelo-de-dados)

## 🌐 Visão geral

A aplicação inteira roda no **Next.js, na Vercel**: as páginas, a API tRPC e o endpoint de ingestão. Os dados ficam no **Supabase (PostgreSQL)**, os produtos chegam por um fluxo no **n8n**, e o resumo por IA passa pelo **agente do Mastra**, que chama a **OpenAI**.

```mermaid
flowchart LR
    user(["👤 Pessoa usuária"])
    n8n["⚙️ n8n<br/>fluxo de ingestão"]

    subgraph vercel["▲ Vercel · Next.js 16"]
        direction TB
        pages["🖥️ Páginas<br/>Server Components + Suspense"]
        trpc["🔌 tRPC<br/>sign-up · sign-in · product-feedbacks"]
        route["📦 Route Handler<br/>/api/v1/products"]
        summary["🧠 Serviço de resumo"]
        agent["🤖 Agente Mastra"]
    end

    db[("🐘 Supabase<br/>PostgreSQL")]
    openai["✨ OpenAI<br/>GPT-4.1 mini"]

    user --> pages
    user --> trpc
    n8n -- "POST em lote + Bearer token" --> route
    pages --> summary
    summary -- "resumo desatualizado" --> agent
    agent --> openai
    pages --> db
    trpc --> db
    route --> db
    summary -- "cache do resumo" --> db
```

## 🧩 Decisões principais

- **Camadas desacopladas:** repositórios com interface (Supabase em produção, memória nos testes). O agente de IA fica atrás de um contrato, e o resto da aplicação não sabe que o Mastra existe.
- **Segurança no banco:** RLS ligado em todas as tabelas e nenhuma policy pública. Só o servidor acessa o Supabase, com a chave secreta.
- **Next.js 16 com Cache Components:** o "esqueleto" da página é pré-renderizado e os dados chegam por streaming.
- **IA com cache:** o resumo é salvo com um hash das avaliações que o geraram, e a OpenAI só é chamada quando esse hash muda.

## 🔄 Fluxos

### 1. Ingestão de produtos com n8n

```mermaid
sequenceDiagram
    autonumber
    participant N as ⚙️ n8n
    participant API as 📦 POST /api/v1/products
    participant DB as 🐘 Supabase

    N->>API: lote JSON (1 a 100 produtos) + Bearer token
    API->>API: valida cada item com Zod
    API->>DB: insert em lote, ignorando links já cadastrados
    DB-->>API: ids inseridos
    API-->>N: created · skipped · rejected
```

Cada item é validado separadamente. Os inválidos voltam em `rejected` com os erros por campo, os repetidos em `skipped`, e os válidos são gravados numa única operação. Como os links já cadastrados são ignorados, reenviar o mesmo lote é seguro.

### 2. Avaliação e resumo por IA

```mermaid
sequenceDiagram
    autonumber
    actor P as 👤 Pessoa
    participant Page as 🖥️ Página do produto
    participant S as 🧠 Serviço de resumo
    participant DB as 🐘 Supabase
    participant A as 🤖 Agente Mastra
    participant AI as ✨ GPT-4.1 mini

    P->>Page: publica uma avaliação (tRPC)
    Page->>DB: produto + todas as avaliações
    Page-->>P: produto e avaliações (streaming)
    Page->>S: pede o resumo (hash das avaliações)
    S->>DB: busca o resumo salvo
    alt avaliações e modelo iguais
        DB-->>S: resumo em cache
    else avaliações mudaram
        S->>A: generate com produto + avaliações
        A->>AI: instruções + prompt
        AI-->>A: resumo em português
        A-->>S: texto do resumo
        S->>DB: salva (upsert) o novo resumo
    end
    S-->>Page: resumo
    Page-->>P: card "Resumo por IA"
```

O produto e as avaliações aparecem primeiro, e o card do resumo chega por streaming logo depois. Se a geração falhar, a página mostra o último resumo salvo, ou um aviso quando ainda não existe nenhum.

### 3. Conta e sessão

```mermaid
flowchart LR
    A["📝 /auth/sign-up"] -- "senha com hash bcrypt" --> B[("accounts")]
    C["🔑 /auth/sign-in"] -- "valida credenciais" --> B
    C -- "cookie JWT HS256" --> D["✅ Sessão"]
    D --> E["⭐ Pode avaliar produtos"]
```

A sessão é um JWT assinado num cookie `HttpOnly`, válido por 7 dias. O autor de cada avaliação vem sempre da sessão, nunca do corpo da requisição.

## 💾 Modelo de dados

```mermaid
erDiagram
    accounts ||--o{ products_feedbacks : "escreve"
    products ||--o{ products_feedbacks : "recebe"
    products ||--o| products_ai_summaries : "tem resumo"

    accounts {
        text id PK "nanoid"
        text first_name
        text last_name
        text email UK
        text password "hash bcrypt"
        boolean active
    }
    products {
        text id PK "nanoid"
        text name
        text description
        text image_url
        text external_link UK
    }
    products_feedbacks {
        text id PK "nanoid"
        int score "1 a 5"
        text comment "3 a 1000 caracteres"
        text created_by FK
        text product_id FK
    }
    products_ai_summaries {
        text product_id PK, FK
        text summary
        text source_hash "SHA-256 das avaliações"
        int feedback_count
        text model
    }
```

O schema completo está nas migrations em [supabase/migrations/](../supabase/migrations/).
