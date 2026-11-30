# Sign-up (Criação de conta)

## Escopo
Front-End, Back-End, Banco de dados

## Contexto
Precisamos implementar o fluxo para criação de contas na plataforma, as pessoas precisarão fornecer:
- Primeiro nome
- Sobrenome
- email
- senha
- confirmação de senha

## Requisitos funcionais
1. Precisamos adicionar validação na camada de cliente
    1. Caso o formulario esteja valido podemos enviar a requisição a API
2. Os campos de nome e sobrenome devem ser separados
3. Precisamos criar uma nova conta no banco de dados na tabela `accounts`
   1. `id`: nanoid (gerado com `nanoid` na camada API)
   2. `first_name`: text
   3. `last_name`: text
   4. `created_at`: timestamp
   5. `updated_at`: timestamp
   6. `active`: boolean
   7. `email`: text
   8. `password`: text (hash gerado com `bcryptjs`; o salt fica embutido no próprio hash, por isso não há coluna `salt`)
4. A requisição deve ser um `POST` para `/api/v1/sign-up` e receber os dados como JSON no `body`
5. Caso tudo de certo retornar `201` ou erros de acordo com a validação:
   1. `400`: Má formatação de dados


## Requisitos não funcionais
- Segurança: Precisamos salvar as senhas de maneira segura no banco de dados
    - Usar `bcryptjs` (funções assíncronas `hash`/`compare`) com custo (salt rounds) 12, ajustável entre 10 e 12 conforme a medição de performance
    - A senha deve ter no máximo 72 bytes (o bcrypt ignora o que passar disso), validado no cliente e na API
    - Precisamos receber os dados do cliente de forma segura usando HTTPS (para previnir network sniff)
- UI/UX: Boa experiencia de uso através de uma interface bonita, elegante, moderna
- Performance: O Processo de criação de conta precisa ser rapido

## Você deve
- Criar a base do projeto com um endpoint inicial para criação de conta
- Criar a base do projeto com uma pagina inicial para a interface de criação de conta
- Configurar as bibliotecas base
-

## Você não deve
- Implementar qualquer outra funcionalidade que não esteja relacionada com sign-up (criação de conta)
- Não vamos realizar nenhum envio de email no momento, apenas processar a requisição, salvar no banco e retornar sucesso

## Tecnologias (Stack)
React.js, Next.js, React-hook-form, Shadcn, Tailwind, Supabase,TRCP, Bunjs, bcryptjs

## Criterios de aceitação
- Temos uma pagina para criar a nova conta em `/auth/sign-up`
- A pagina contem um formulario com validação
- A plataforma consegue se comunicar com a API para enviar os dados e receber uma respostas
- Estamos informando possiveis erros:
    - Mostrar um alert em vermelho no formulario
- Estamos informando o sucesso de criação da conta:
    - Navegar para `/auth/sign-up/success`

# Resultado
Pessoas conseguem criar uma nova conta na plataforma

