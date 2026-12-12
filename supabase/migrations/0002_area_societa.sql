-- Golazo · Area Società rifatta da zero · tabelle vere con permessi nel database.
-- I dati esistenti (giocatori e staff nella raccolta "docs") vengono copiati, non cancellati.

-- chi è nello staff tecnico di una squadra (per le multe: solo loro, mai la società)
create or replace function public.staff_squadra(c text, t text) returns boolean
 language sql stable security definer set search_path to 'public' as $$
  select exists(select 1 from memberships m where lower(m.email)=my_email() and not m.revocato and m.stato='attivo'
    and m.club_id=c and m.team_id=t and m.ruolo in ('allenatore','vice_allenatore','preparatore_atletico','preparatore_portieri','dirigente')) $$;
create or replace function public.soc_ufficio(c text) returns boolean
 language sql stable security definer set search_path to 'public' as $$
  select has_perm(c,null,'societa.gestire') or has_perm(c,null,'documenti.gestire') or has_perm(c,null,'cassa.gestire') $$;

create table if not exists public.categorie(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  nome text not null, anno_da int, anno_a int, formato int check (formato in (5,7,9,11)), fascia text, ordine int default 0, created_at timestamptz default now());
alter table public.teams add column if not exists categoria_id uuid references public.categorie(id) on delete set null, add column if not exists mister text;

create table if not exists public.famiglie(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade, nome text);
create table if not exists public.tesserati(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  nome text not null, cognome text not null, sesso text, nascita date, luogo_nascita text, estero boolean default false, cf text, cittadinanza text, residenza text,
  email text, telefono text, foto text, taglie jsonb default '{}', numero int, ruolo text, famiglia_id uuid references public.famiglie(id) on delete set null,
  archiviato boolean default false, legacy_pid text, note text, created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists public.tesseramenti(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  tesserato_id uuid not null references public.tesserati(id) on delete cascade, season_id text references public.seasons(id) on delete cascade,
  team_id text references public.teams(id) on delete set null, stato text default 'bozza' check (stato in ('bozza','firmato','depositato')), matricola text, numero_tessera text,
  unique (tesserato_id, season_id));
create table if not exists public.genitori(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  tesserato_id uuid not null references public.tesserati(id) on delete cascade, relazione text, nome text, cf text, telefono text, email text, riferimento boolean default false);
create table if not exists public.documenti(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  tesserato_id uuid references public.tesserati(id) on delete cascade, tipo text not null, path text, scadenza date,
  stato text default 'mancante' check (stato in ('mancante','caricato','da_firmare','ok','scaduto')), caricato_il timestamptz default now());
create table if not exists public.certificati(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  tesserato_id uuid not null references public.tesserati(id) on delete cascade, tipo text check (tipo in ('agonistico','non_agonistico')), rilascio date, scadenza date, path text, created_at timestamptz default now());
create table if not exists public.consensi(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  tesserato_id uuid not null references public.tesserati(id) on delete cascade, tipo text not null, firmato_da text, firmato_il timestamptz default now());

create table if not exists public.piani_quota(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  season_id text references public.seasons(id) on delete cascade, categoria_id uuid references public.categorie(id) on delete cascade,
  nome text, importo numeric(10,2) not null default 0, rate jsonb not null default '[]', comprende text, sconti jsonb not null default '[]', created_at timestamptz default now());
create table if not exists public.quote(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  tesserato_id uuid not null references public.tesserati(id) on delete cascade, piano_id uuid references public.piani_quota(id) on delete set null,
  variazione numeric(10,2) default 0, motivo text, created_at timestamptz default now(),
  check (coalesce(variazione,0)=0 or length(coalesce(motivo,''))>2));
create table if not exists public.incassi(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  season_id text references public.seasons(id), tesserato_id uuid references public.tesserati(id) on delete set null, quota_id uuid references public.quote(id) on delete set null,
  rata int, importo numeric(10,2) not null check (importo>0), metodo text not null check (metodo in ('contanti','pos','bonifico','satispay','paypal')),
  data date not null default current_date, incassato_da text default my_email(), numero int, causale text, pagante_nome text, pagante_cf text,
  stornato boolean default false, motivo_storno text, created_at timestamptz default now(),
  check (not stornato or length(coalesce(motivo_storno,''))>2));
create or replace function public.incassi_numero() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if tg_op='INSERT' then
    new.numero := coalesce((select max(numero) from incassi where club_id=new.club_id and season_id is not distinct from new.season_id),0)+1;
  elsif tg_op='UPDATE' then -- un incasso non si modifica: si può solo stornare
    if new.importo<>old.importo or new.metodo<>old.metodo or new.data<>old.data or new.numero<>old.numero or old.stornato then raise exception 'Un incasso non si modifica: si storna'; end if;
  end if;
  return new;
end $$;
drop trigger if exists incassi_numero on public.incassi;
create trigger incassi_numero before insert or update on public.incassi for each row execute function public.incassi_numero();

create table if not exists public.multe(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  team_id text not null references public.teams(id) on delete cascade, pid text, nome text, importo numeric(10,2) not null default 0, motivo text,
  data date default current_date, pagata boolean default false, created_at timestamptz default now());

create table if not exists public.campi(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  impianto text, nome text not null, tipo text check (tipo in ('11','9','7','5')), diviso boolean default false, illuminazione boolean default true, ordine int default 0);
create table if not exists public.regole_campo(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  team_id text references public.teams(id) on delete cascade, campo_id uuid references public.campi(id) on delete cascade, meta text check (meta in ('nord','sud')),
  giorni int[] not null, inizio time not null, fine time not null, dal date not null, al date not null, periodo text default 'tutto' check (periodo in ('tutto','invernale','estivo')),
  tipo text default 'allenamento', creato_da text default my_email(), created_at timestamptz default now(), check (fine>inizio and al>=dal));
create table if not exists public.eccezioni_campo(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  regola_id uuid not null references public.regole_campo(id) on delete cascade, data date not null, tipo text not null check (tipo in ('annullato','spostato')),
  nuova_data date, inizio time, fine time, campo_id uuid references public.campi(id) on delete set null, meta text, motivo text, created_at timestamptz default now());
create table if not exists public.chiusure_campo(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  campo_id uuid references public.campi(id) on delete cascade, dal date not null, al date not null, inizio time, fine time, motivo text);
create table if not exists public.richieste_spostamento(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  team_id text references public.teams(id) on delete cascade, regola_id uuid references public.regole_campo(id) on delete cascade,
  da_data date, da_inizio time, a_data date not null, a_inizio time not null, a_fine time not null, a_campo_id uuid references public.campi(id) on delete set null, a_meta text,
  motivo text, stato text default 'attesa' check (stato in ('attesa','approvata','rifiutata','proposta')), risposta text,
  chiesto_da text default my_email(), chiesto_il timestamptz default now(), deciso_da text, deciso_il timestamptz);

create table if not exists public.staff_soc(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  nome text not null, ruolo text, team_ids text[] default '{}', telefono text, email text, scadenze jsonb default '{}', legacy_id text, created_at timestamptz default now());
create table if not exists public.contratti(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  staff_id uuid references public.staff_soc(id) on delete cascade, tesserato_id uuid references public.tesserati(id) on delete cascade,
  stato text default 'da_firmare' check (stato in ('da_firmare','firmato','scaduto')), importo numeric(10,2), dal date, al date, path text, created_at timestamptz default now());
create table if not exists public.compensi(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  staff_id uuid not null references public.staff_soc(id) on delete cascade, importo numeric(10,2) not null, data date default current_date, nota text);
create table if not exists public.messaggi(id uuid primary key default gen_random_uuid(), club_id text not null references clubs(id) on delete cascade,
  destinatari text, testo text not null, canale text, n int default 0, inviato_da text default my_email(), inviato_il timestamptz default now());
alter table public.clubs add column if not exists iban text, add column if not exists safeguarding text, add column if not exists firma text check (firma is null or length(firma)<400000), add column if not exists soglia_compensi numeric(10,2);

-- permessi
do $$ declare t text; begin
  foreach t in array array['categorie','famiglie','tesserati','tesseramenti','genitori','documenti','certificati','consensi','piani_quota','quote','incassi','multe','campi','regole_campo','eccezioni_campo','chiusure_campo','richieste_spostamento','staff_soc','contratti','compensi','messaggi'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop; end $$;

-- genitore o ragazzo: vedono solo i propri dati
create or replace function public.mio_tesserato(tid uuid) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists(select 1 from genitori g where g.tesserato_id=tid and lower(g.email)=my_email())
      or exists(select 1 from tesserati x where x.id=tid and (lower(x.email)=my_email() or x.legacy_pid = any(my_pids(x.club_id)))) $$;

create policy cat_r on public.categorie for select using (in_club(club_id) or is_platform_admin());
create policy cat_w on public.categorie for all using (has_perm(club_id,null,'societa.gestire')) with check (has_perm(club_id,null,'societa.gestire'));
create policy fam_r on public.famiglie for select using (has_perm(club_id,null,'anagrafica.leggere'));
create policy fam_w on public.famiglie for all using (has_perm(club_id,null,'rosa.modificare')) with check (has_perm(club_id,null,'rosa.modificare'));
create policy tes_r on public.tesserati for select using (has_perm(club_id,null,'anagrafica.leggere') or mio_tesserato(id));
create policy tes_w on public.tesserati for all using (has_perm(club_id,null,'rosa.modificare')) with check (has_perm(club_id,null,'rosa.modificare'));
create policy tsm_r on public.tesseramenti for select using (has_perm(club_id,null,'anagrafica.leggere') or mio_tesserato(tesserato_id));
create policy tsm_w on public.tesseramenti for all using (has_perm(club_id,null,'rosa.modificare')) with check (has_perm(club_id,null,'rosa.modificare'));
create policy gen_r on public.genitori for select using (has_perm(club_id,null,'anagrafica.leggere') or mio_tesserato(tesserato_id));
create policy gen_w on public.genitori for all using (has_perm(club_id,null,'rosa.modificare')) with check (has_perm(club_id,null,'rosa.modificare'));
create policy doc_r on public.documenti for select using (has_perm(club_id,null,'documenti.gestire') or has_perm(club_id,null,'anagrafica.leggere') or mio_tesserato(tesserato_id));
create policy doc_w on public.documenti for all using (has_perm(club_id,null,'documenti.gestire') or has_perm(club_id,null,'rosa.modificare')) with check (has_perm(club_id,null,'documenti.gestire') or has_perm(club_id,null,'rosa.modificare'));
create policy cer_r on public.certificati for select using (has_perm(club_id,null,'documenti.gestire') or has_perm(club_id,null,'salute.leggere') or mio_tesserato(tesserato_id));
create policy cer_w on public.certificati for all using (has_perm(club_id,null,'documenti.gestire') or has_perm(club_id,null,'rosa.modificare')) with check (has_perm(club_id,null,'documenti.gestire') or has_perm(club_id,null,'rosa.modificare'));
create policy con_r on public.consensi for select using (has_perm(club_id,null,'anagrafica.leggere') or mio_tesserato(tesserato_id));
create policy con_i on public.consensi for insert with check (has_perm(club_id,null,'rosa.modificare') or mio_tesserato(tesserato_id));
create policy pq_r on public.piani_quota for select using (has_perm(club_id,null,'cassa.leggere'));
create policy pq_w on public.piani_quota for all using (has_perm(club_id,null,'cassa.gestire')) with check (has_perm(club_id,null,'cassa.gestire'));
create policy q_r on public.quote for select using (has_perm(club_id,null,'cassa.leggere') or mio_tesserato(tesserato_id));
create policy q_w on public.quote for all using (has_perm(club_id,null,'cassa.gestire')) with check (has_perm(club_id,null,'cassa.gestire'));
create policy inc_r on public.incassi for select using (has_perm(club_id,null,'cassa.leggere') or mio_tesserato(tesserato_id));
create policy inc_i on public.incassi for insert with check (has_perm(club_id,null,'cassa.gestire'));
create policy inc_u on public.incassi for update using (has_perm(club_id,null,'cassa.gestire')) with check (has_perm(club_id,null,'cassa.gestire'));
-- nessuna policy di cancellazione: gli incassi non si cancellano mai
create policy mul_all on public.multe for all using (staff_squadra(club_id,team_id)) with check (staff_squadra(club_id,team_id));
create policy cam_r on public.campi for select using (in_club(club_id) or is_platform_admin());
create policy cam_w on public.campi for all using (soc_ufficio(club_id)) with check (soc_ufficio(club_id));
create policy rc_r on public.regole_campo for select using (in_club(club_id) or is_platform_admin());
create policy rc_w on public.regole_campo for all using (soc_ufficio(club_id) or has_perm(club_id,team_id,'allenamenti.gestire')) with check (soc_ufficio(club_id) or has_perm(club_id,team_id,'allenamenti.gestire'));
create policy ec_r on public.eccezioni_campo for select using (in_club(club_id) or is_platform_admin());
create policy ec_w on public.eccezioni_campo for all using (soc_ufficio(club_id) or exists(select 1 from regole_campo r where r.id=regola_id and has_perm(r.club_id,r.team_id,'allenamenti.gestire')))
  with check (soc_ufficio(club_id) or exists(select 1 from regole_campo r where r.id=regola_id and has_perm(r.club_id,r.team_id,'allenamenti.gestire')));
create policy ch_r on public.chiusure_campo for select using (in_club(club_id) or is_platform_admin());
create policy ch_w on public.chiusure_campo for all using (soc_ufficio(club_id)) with check (soc_ufficio(club_id));
create policy rs_r on public.richieste_spostamento for select using (soc_ufficio(club_id) or in_scope(club_id,team_id));
create policy rs_i on public.richieste_spostamento for insert with check (has_perm(club_id,team_id,'allenamenti.gestire'));
create policy rs_u on public.richieste_spostamento for update using (soc_ufficio(club_id)) with check (soc_ufficio(club_id));
create policy st_r on public.staff_soc for select using (soc_ufficio(club_id));
create policy st_w on public.staff_soc for all using (has_perm(club_id,null,'societa.gestire') or has_perm(club_id,null,'documenti.gestire')) with check (has_perm(club_id,null,'societa.gestire') or has_perm(club_id,null,'documenti.gestire'));
create policy ct_all on public.contratti for all using (has_perm(club_id,null,'societa.gestire') or has_perm(club_id,null,'cassa.gestire')) with check (has_perm(club_id,null,'societa.gestire') or has_perm(club_id,null,'cassa.gestire'));
create policy cp_all on public.compensi for all using (has_perm(club_id,null,'societa.gestire') or has_perm(club_id,null,'cassa.gestire')) with check (has_perm(club_id,null,'societa.gestire') or has_perm(club_id,null,'cassa.gestire'));
create policy msg_all on public.messaggi for all using (has_perm(club_id,null,'comunicazioni.inviare')) with check (has_perm(club_id,null,'comunicazioni.inviare'));

-- il mister vede dei suoi giocatori solo nome, numero, ruolo e se può giocare
create or replace function public.giocatori_squadra(c text, t text) returns table(id uuid, nome text, cognome text, numero int, ruolo text, puo_giocare boolean)
 language sql stable security definer set search_path to 'public' as $$
  select x.id, x.nome, x.cognome, x.numero, x.ruolo,
    coalesce((select max(cc.scadenza) from certificati cc where cc.tesserato_id=x.id) >= current_date, false)
  from tesserati x join tesseramenti ts on ts.tesserato_id=x.id
  where x.club_id=c and ts.team_id=t and not x.archiviato and in_scope(c,t) $$;
grant execute on function public.giocatori_squadra(text,text) to authenticated;

-- archivio privato dei documenti (cartella = id della società)
insert into storage.buckets(id,name,public) values ('documenti','documenti',false) on conflict (id) do nothing;
create policy doc_obj_r on storage.objects for select using (bucket_id='documenti' and (has_perm((storage.foldername(name))[1],null,'documenti.gestire') or has_perm((storage.foldername(name))[1],null,'anagrafica.leggere')));
create policy doc_obj_w on storage.objects for insert with check (bucket_id='documenti' and (has_perm((storage.foldername(name))[1],null,'documenti.gestire') or has_perm((storage.foldername(name))[1],null,'rosa.modificare')));
create policy doc_obj_d on storage.objects for delete using (bucket_id='documenti' and has_perm((storage.foldername(name))[1],null,'documenti.gestire'));

-- niente più conferma automatica degli account invitati
drop trigger if exists footcore_auto_confirm on auth.users;

-- copia dei dati esistenti (nessuna cancellazione)
insert into public.categorie(club_id,nome,formato,fascia,ordine)
  select distinct t.club_id, t.categoria, 11, case when t.categoria ~* 'under|allievi|giovanissimi' then 'Giovanili' when t.categoria ~* 'juniores' then 'Juniores'
    when t.categoria ~* 'pulcini|esordienti|primi calci|piccoli' then 'Scuola calcio' else 'Prima squadra' end, 50
  from teams t where t.categoria is not null and not exists(select 1 from categorie c where c.club_id=t.club_id and c.nome=t.categoria);
update public.teams t set categoria_id=c.id from categorie c where c.club_id=t.club_id and c.nome=t.categoria and t.categoria_id is null;
insert into public.tesserati(club_id,nome,cognome,numero,ruolo,telefono,foto,nascita,note,legacy_pid)
  select d.club_id, coalesce(d.data->>'nome',''), coalesce(d.data->>'cognome',''),
    case when d.data->>'numero' ~ '^\d{1,3}$' then (d.data->>'numero')::int end, d.data->>'ruolo', d.data->>'telefono', d.data->>'foto',
    case when d.data->>'nascita' ~ '^\d{4}-\d{2}-\d{2}$' then (d.data->>'nascita')::date end, d.data->>'note', d.id
  from docs d where d.col='players' and not exists(select 1 from tesserati x where x.club_id=d.club_id and x.legacy_pid=d.id);
insert into public.tesseramenti(club_id,tesserato_id,season_id,team_id)
  select x.club_id, x.id, t.season_id, t.id from tesserati x join docs d on d.club_id=x.club_id and d.id=x.legacy_pid and d.col='players' join teams t on t.id=d.team_id
  on conflict do nothing;
insert into public.certificati(club_id,tesserato_id,tipo,scadenza)
  select x.club_id, x.id, 'agonistico', (d.data->>'certScad')::date from tesserati x join docs d on d.club_id=x.club_id and d.id=x.legacy_pid and d.col='players'
  where d.data->>'certScad' ~ '^\d{4}-\d{2}-\d{2}$' and not exists(select 1 from certificati c where c.tesserato_id=x.id);
insert into public.staff_soc(club_id,nome,ruolo,team_ids,legacy_id)
  select d.club_id, trim(coalesce(d.data->>'nome','')||' '||coalesce(d.data->>'cognome','')), d.data->>'ruolo', array_remove(array[d.team_id],null), d.id
  from docs d where d.col='staff' and not exists(select 1 from staff_soc s where s.club_id=d.club_id and s.legacy_id=d.id);
