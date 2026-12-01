# Resumo por IA das avaliações

## Escopo
Front-End, Back-End, Banco de Dados

## Contexto
Cada produto pode ter muitas avaliações, e ler todas para entender o que os clientes acham leva tempo. Precisamos de um resumo geral, gerado por IA a partir de todos os comentários, exibido em destaque na página do produto.

## Requisitos funcionais
1. Novo agente no Mastra (`productReviewSummaryAgent`) com o modelo `openai/gpt-4.1-mini`, que recebe o produto e todas as avaliações (nota + comentário) e devolve um resumo geral em português.
   1. De 2 a 4 frases (até 80 palavras), em texto corrido, sem Markdown.
   2. Abre com a percepção geral, coerente com a nota média, e depois traz os elogios e as críticas mais frequentes.
   3. Usa só o que está nas avaliações. Não inventa fatos e não cita nomes de quem avaliou.
2. O resumo aparece na página `/products/{id}`, entre as informações do produto e a lista de avaliações, destacado como conteúdo gerado por IA (selo "Resumo por IA").
3. O card informa de quantas avaliações o resumo foi gerado e que ele pode conter imprecisões.
4. Produtos sem avaliações não exibem o card.
5. Nova tabela `products_ai_summaries` (um resumo por produto):
   1. `product_id`: nanoid (chave primária, referência a `products`)
   2. `summary`: text
   3. `source_hash`: text (SHA-256 das avaliações usadas)
   4. `feedback_count`: int
   5. `model`: text
   6. `generated_at`: timestamp

## Requisitos não funcionais
- Custo: o modelo só é chamado quando as avaliações (ou o modelo) mudaram desde o último resumo salvo.
- Performance: o resumo carrega em streaming, atrás do próprio `Suspense`, sem atrasar o produto e as avaliações.
- Resiliência: se a geração falhar, a página mostra o último resumo salvo, ou um aviso no card quando não houver nenhum. O resto da página continua funcionando.
- Segurança: os comentários são tratados como dados no prompt (delimitados e escapados), e a chave da OpenAI fica só no servidor.

## Você deve
- Usar o Mastra (`@mastra/core`) para definir o agente, conforme a [documentação de agentes](https://mastra.ai/docs/agents/overview).
- Salvar o resumo no Supabase e reaproveitá-lo enquanto as avaliações não mudarem.

## Você não deve
- Chamar o modelo a cada visita à página.
- Bloquear a renderização do produto e das avaliações enquanto o resumo é gerado.

## Tecnologias (Stack)
Next.js, React.js, Mastra.ai, OpenAI (`gpt-4.1-mini`), Supabase, Tailwind, Bun.

## Critérios de aceitação
- Um produto com avaliações mostra o card "Resumo por IA" acima da lista de avaliações.
- Depois de uma nova avaliação, o resumo é gerado de novo e passa a considerá-la.
- Sem `OPENAI_API_KEY`, o card mostra um aviso e o restante da página continua funcionando.

# Resultado
Quem visita a página entende rapidamente o que os clientes acham do produto, sem precisar ler todas as avaliações.
