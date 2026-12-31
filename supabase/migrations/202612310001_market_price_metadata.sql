-- Record the origin and retrieval time for the latest holding price.
alter table public.holdings
  add column if not exists price_source text not null default 'manual'
    check (price_source in ('manual', 'bharatstock')),
  add column if not exists price_updated_at timestamptz;

comment on column public.holdings.price_source is
  'Source of current_price: manually entered or retrieved from BharatStock.';
comment on column public.holdings.price_updated_at is
  'Timestamp when current_price was last retrieved from its provider.';
