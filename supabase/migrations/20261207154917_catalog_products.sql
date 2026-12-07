-- Product catalog for the add-gear picker.
-- source = 'sample' for placeholder rows; 'avantlink' once Evo's affiliate feed is imported.
create table public.catalog_products (
  id uuid primary key default gen_random_uuid(),
  source text not null default 'sample' check (source in ('sample','avantlink')),
  source_id text not null,
  type public.gear_type not null,
  brand text not null,
  model text not null,
  model_year smallint,
  sizes text[] not null default '{}',
  -- Per-size specs, e.g. {"157W": {"waist": "262 mm"}}
  size_specs jsonb not null default '{}'::jsonb,
  flex smallint check (flex between 1 and 10),
  profile text,
  shape text,
  terrain text,
  image_url text,
  product_url text,
  updated_at timestamptz not null default now(),
  unique (source, source_id)
);

create index catalog_products_type_idx on public.catalog_products(type);
create index catalog_products_brand_model_idx on public.catalog_products (lower(brand), lower(model));

alter table public.catalog_products enable row level security;

create policy "Catalog is readable by signed-in users" on public.catalog_products
  for select to authenticated using (true);

alter table public.gear
  add column catalog_product_id uuid references public.catalog_products(id) on delete set null;

create index gear_catalog_product_id_idx on public.gear(catalog_product_id);
