-- AI summary of every review of a product (one per product), written by the
-- Mastra review summary agent. The product page reuses it while the reviews
-- stay the same and replaces it (upsert) when they change.
-- Runs after 20261201000000_create_products.sql (foreign key to products).
create table if not exists public.products_ai_summaries (
  product_id text primary key,
  summary text not null,
  -- SHA-256 of the reviews the summary was generated from: a different hash
  -- means a review was added, removed or edited since.
  source_hash text not null,
  feedback_count int not null,
  model text not null, -- e.g. openai/gpt-4.1-mini
  generated_at timestamptz not null default now(),
  constraint products_ai_summaries_feedback_count_check
    check (feedback_count > 0),
  constraint products_ai_summaries_product_id_fkey
    foreign key (product_id) references public.products (id) on delete cascade
);

-- Only the server (secret key) may access this table: RLS on, no policies.
alter table public.products_ai_summaries enable row level security;
