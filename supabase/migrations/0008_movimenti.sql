-- Contabilità della società: entrate e uscite che non sono quote dei tesserati
-- (sponsor, contributi, affitto campi, arbitri, materiale, rimborsi...). Solo aggiunte: nessun dato esistente cambia.
create table if not exists public.movimenti(
  id uuid primary key default gen_random_uuid(),
  club_id text not null references clubs(id) on delete cascade,
  season_id uuid,
  data date not null default current_date,
  tipo text not null check (tipo in ('entrata','uscita')),
  importo numeric(10,2) not null check (importo > 0 and importo < 1000000),
  causale text not null,
  controparte text,
  metodo text,
  note text,
  stornato boolean not null default false,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now());
create index if not exists movimenti_club on public.movimenti(club_id, data);
alter table public.movimenti enable row level security;
drop policy if exists mov_r on public.movimenti;
drop policy if exists mov_i on public.movimenti;
drop policy if exists mov_u on public.movimenti;
create policy mov_r on public.movimenti for select using (has_perm(club_id,null,'cassa.leggere'));
create policy mov_i on public.movimenti for insert with check (has_perm(club_id,null,'cassa.gestire'));
create policy mov_u on public.movimenti for update using (has_perm(club_id,null,'cassa.gestire')) with check (has_perm(club_id,null,'cassa.gestire'));
-- come per gli incassi: i movimenti non si cancellano, si stornano

-- Foto dei tesserati (immagine piccola, già ridotta dall'app)
alter table public.tesserati add column if not exists foto text;
alter table public.tesserati drop constraint if exists tesserati_foto_ok;
alter table public.tesserati add constraint tesserati_foto_ok check (foto is null or (length(foto) < 300000 and foto like 'data:image/%'));
