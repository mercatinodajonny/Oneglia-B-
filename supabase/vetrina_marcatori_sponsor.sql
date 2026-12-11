-- Marcatori e sponsor della pagina pubblica di una squadra.
-- Li scrive solo chi gestisce la vetrina di quella squadra (stessa regola della rosa pubblica); li leggono tutti.
create table if not exists public.marcatori_pubblici(
  id uuid primary key default gen_random_uuid(),
  chiave text not null,
  nome text not null check (length(nome) between 1 and 80),
  gol int not null default 0 check (gol between 0 and 500),
  presenze int check (presenze between 0 and 200),
  updated_at timestamptz not null default now());
create index if not exists marcatori_pubblici_chiave on public.marcatori_pubblici(chiave);
alter table public.marcatori_pubblici enable row level security;
create policy mp_read on public.marcatori_pubblici for select using (true);
create policy mp_write on public.marcatori_pubblici for all using (gestisce_vetrina(chiave)) with check (gestisce_vetrina(chiave));

create table if not exists public.sponsor_pubblici(
  id uuid primary key default gen_random_uuid(),
  chiave text not null,
  nome text not null check (length(nome) between 1 and 80),
  link text check (link is null or link ~ '^https?://'),
  logo text check (logo is null or length(logo) < 300000),
  ordine int not null default 0,
  updated_at timestamptz not null default now());
create index if not exists sponsor_pubblici_chiave on public.sponsor_pubblici(chiave);
alter table public.sponsor_pubblici enable row level security;
create policy spp_read on public.sponsor_pubblici for select using (true);
create policy spp_write on public.sponsor_pubblici for all using (gestisce_vetrina(chiave)) with check (gestisce_vetrina(chiave));
