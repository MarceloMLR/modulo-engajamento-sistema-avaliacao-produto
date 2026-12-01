-- One product per external link. POST /api/v1/products inserts batches with
-- `on conflict (external_link) do nothing`, so re-sending a batch is safe.
--
-- Creating the index fails if the table already has repeated links. List them
-- before running this migration and remove the extra rows:
--   select external_link, count(*) from public.products
--   group by external_link having count(*) > 1;
create unique index if not exists products_external_link_key
  on public.products (external_link);
