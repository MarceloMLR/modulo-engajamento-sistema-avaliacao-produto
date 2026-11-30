# Plano: Sign-In (autenticação)

Spec: [specs/sign-in.md](../specs/sign-in.md) · Branch: `feat/sign-in` · Depende da [Fase 0](_orquestracao.md#fase-0-fundação-eu-sequencial-antes-dos-subagents)

## Objetivo
Pessoas com conta conseguem entrar com e-mail e senha em `/auth/sign-in`. A API valida as credenciais na tabela `accounts`, cria uma sessão em cookie e o header da plataforma mostra "Entrar" (deslogado) ou avatar + nome + e-mail (logado).

## Decisões (recomendação entre parênteses; sigo a recomendação se você não comentar)
1. **Mecanismo de sessão:** o Next.js não tem sessão embutida. **(Recomendado: sessão stateless** com JWT assinado HS256 via `jose` em um cookie `httpOnly`, seguindo o guia de autenticação do Next.) Alternativa: tabela `sessions` no banco (permite revogar, mas adiciona migration e uma consulta por requisição).
2. **Conteúdo do token:** **(Recomendado: `sub` = id da conta, `firstName`, `lastName`, `email`.)** Assim o header não consulta o banco a cada página, o que atende o requisito de performance. O token é assinado e não criptografado; isso é aceitável porque o cookie é `httpOnly` e só contém dados da própria pessoa.
3. **Validade:** 7 dias, sem renovação automática.
4. **Sign-out:** a spec não pede e proíbe funcionalidade extra. **(Recomendado: não implementar agora.)** Para testar, basta apagar o cookie. Se você quiser um "Sair" no menu do avatar, é pequeno.
5. **"Criar uma home sem nada":** já atendido na Fase 0 (`(platform)/page.tsx` com título e esqueleto). A home real é da feature home. Este agente **não** altera a página `/`.
6. **Avatar DiceBear:** seed = id da conta (nunca o e-mail, para não enviar dado pessoal a um serviço externo). A URL é `https://api.dicebear.com/<versão>/<estilo>/svg?seed=<id>`. A versão atual da API precisa ser conferida, e o estilo fica a critério do design.

## Contrato da API
`POST /api/v1/sign-in` (procedure tRPC `sign-in`, mutation, body JSON)

```json
{ "email": "ana@example.com", "password": "..." }
```

| Status | Quando | Corpo |
|---|---|---|
| `200` | Credenciais válidas | `{ "result": { "data": { "id", "firstName", "lastName", "email" } } }` + `Set-Cookie: session=...` |
| `400` | JSON mal formatado ou dados inválidos | `error.data.fieldErrors` por campo (mesmo formato do sign-up) |
| `401` | E-mail inexistente, senha errada ou conta inativa | mensagem genérica `"Email ou senha inválidos"` |
| `500` | Erro interno | sem detalhes (padrão que já existe em `trpc.ts`) |

Cookie: `session`, `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=604800`, `Secure` em produção. É gravado com `ctx.resHeaders.append("Set-Cookie", ...)` (o Context recebe `resHeaders` desde a Fase 0), o que permite testar o cookie pelo handler.

## Back-end
1. **Validação compartilhada** `src/lib/validation/sign-in.ts` (zod v4): `email` (trim, lowercase, formato), `password` (obrigatória, no máximo 72 bytes, mesma regra do sign-up). O formulário e a API usam o mesmo schema.
2. **Repositório de contas:** `findByEmail(email)` em `AccountRepository`, implementado no Supabase e no repositório em memória. Retorna `id`, nomes, e-mail, `passwordHash` e `active`.
3. **Serviço** `src/server/accounts/sign-in.ts`: `signIn(input, deps)`.
   - Busca por e-mail em minúsculas e compara com `verifyPassword`, que já existe.
   - **Proteção contra enumeração por tempo:** se o e-mail não existir, compara mesmo assim com um hash bcrypt fixo, para o tempo de resposta não revelar se a conta existe.
   - Conta inativa tem o mesmo tratamento de credencial inválida (erro `InvalidCredentialsError`).
4. **Sessão** `src/server/auth/session.ts`: implementar o contrato da Fase 0.
   - `createSessionCookie(session)`, `readSessionFromRequest(req)` (lê o header `cookie`) e `getCurrentSession()` (usa `cookies()` do `next/headers`, para Server Components).
   - Token inválido, expirado ou adulterado retorna `null`, nunca lança.
   - `SESSION_SECRET` obrigatório, com pelo menos 32 caracteres; sem ele, a aplicação falha com uma mensagem clara.
5. **Router** `src/server/api/routers/auth.ts`: procedure `sign-in` que mapeia `InvalidCredentialsError` para `UNAUTHORIZED` e grava o cookie. O status de sucesso é `200`, o padrão do tRPC, então não entra no mapa de status.

## Front-end
1. **Página** `src/app/auth/sign-in/page.tsx` com o `AuthLayout` que já existe (painel da marca à esquerda), mais `sign-in-form.tsx`.
   - react-hook-form + `zodResolver(signInSchema)`, `mode: "onTouched"`, `noValidate`, e-mail com `autoComplete="email"`, senha com o `PasswordInput` que já existe e `autoComplete="current-password"`.
   - Estado de envio: botão desabilitado com spinner e o texto "Entrando…".
   - **Erros:** `Alert` vermelho (`variant="destructive"`) no topo do formulário. Para `401`: "Email ou senha inválidos." Para `400`: erros por campo. Para rede ou `500`: "Não foi possível entrar agora. Tente novamente."
   - **Sucesso:** `router.push("/")` e `router.refresh()`, para o header recarregar com a sessão.
   - Links cruzados: "Ainda não tem conta? Criar conta" no sign-in. No sign-up, adicionar "Já tem conta? Entrar" e trocar o botão "Criar outra conta" da tela de sucesso por "Entrar".
2. **Layout base** `src/app/(platform)/layout.tsx` + `src/components/layout/site-header.tsx` (o esqueleto vem da Fase 0; aqui entra o design final).
   - Header fixo no topo com fundo translúcido e `backdrop-blur`, logo, link "Produtos" e alternância de tema à direita.
   - Área de autenticação num componente assíncrono `HeaderAccount` dentro de `<Suspense>` com skeleton. Isso é necessário porque ler `cookies()` com `cacheComponents` exige um limite de Suspense, e assim o resto do layout continua estático.
   - Deslogado: botão "Entrar" para `/auth/sign-in`.
   - Logado: avatar DiceBear (componente `Avatar` do shadcn, com as iniciais como fallback), nome + sobrenome e e-mail em texto secundário. Em telas pequenas, só o avatar, com nome e e-mail no `title`/`aria-label`.
   - Container central com largura máxima e espaçamento consistente. Este é o padrão visual que home e feedback vão usar.

## Testes (`bun test`)
- `sign-in.test.ts` (schema): e-mail inválido, senha vazia, senha com mais de 72 bytes.
- `src/server/accounts/sign-in.test.ts`: sucesso; senha errada; e-mail inexistente (e que o hash fixo é comparado); conta inativa; e-mail com maiúsculas.
- `src/server/auth/session.test.ts`: assina e lê; token adulterado, expirado ou ausente retorna `null`; erro quando `SESSION_SECRET` está ausente ou curto.
- `handler.test.ts` (novo bloco `POST /api/v1/sign-in`): `200` com `Set-Cookie` contendo `HttpOnly` e `SameSite=Lax`; `400` para dados inválidos e JSON mal formatado; `401` com a mensagem genérica, igual para e-mail inexistente e senha errada; `500` sem vazar detalhes.
- Os testes do sign-up continuam verdes.

## Fora de escopo
Sign-out, "esqueci a senha", "lembrar de mim", redirecionar quem já está logado e acessa `/auth/sign-in`, `?next=` para voltar à página anterior, rate limit, e-mails.

## Pronto quando
- [ ] `/auth/sign-in` com formulário validado no cliente, enviando só quando o formulário é válido
- [ ] `POST /api/v1/sign-in` respondendo `200`/`400`/`401` conforme o contrato, com o cookie de sessão
- [ ] Erro de credencial exibe alerta vermelho genérico
- [ ] Sucesso navega para `/` e o header mostra avatar + nome + e-mail; deslogado, mostra "Entrar"
- [ ] `bun test`, `bun run typecheck` e `bun run lint` verdes
- [ ] Relatório para a integração: `SESSION_SECRET` no README e o comando para gerar o segredo

## Riscos
- **Assinaturas do Next 16.4** (`cookies()` assíncrono e regras de `cacheComponents`): o agente confere em `node_modules/next/dist/docs/` antes de implementar.
- **`createContext` no tRPC v11** recebendo `resHeaders`: comportamento esperado, mas ainda **não verificado** nesta versão. A Fase 0 confirma.
