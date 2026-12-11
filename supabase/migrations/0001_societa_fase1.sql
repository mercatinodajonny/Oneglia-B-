-- Golazo · Area Società · Fase 1
-- Scheda società, ruoli e permessi modificabili, protezione dei dati personali dei tesserati,
-- inviti con codice monouso, registrazione della società con prova immediata.
-- Solo aggiunte: nessun dato esistente viene cancellato.

-- 1) Scheda società
alter table public.clubs
  add column if not exists forma_giuridica text,
  add column if not exists rasd text,
  add column if not exists sede_legale text,
  add column if not exists impianto text,
  add column if not exists pec text,
  add column if not exists legale_nome text,
  add column if not exists legale_cf text,
  add column if not exists legale_carica text,
  add column if not exists comitato text,
  add column if not exists delegazione text,
  add column if not exists colori text,
  add column if not exists stemma text check (stemma is null or length(stemma) < 400000),
  add column if not exists chiave_pubblica text,
  add column if not exists creato_da text,
  add column if not exists prova_dal date;

-- 2) Ruoli: nuovo ruolo tesoriere e permesso "anagrafica.leggere" (dati personali completi dei tesserati).
--    Chi può modificare la rosa deve poter leggere tutti i dati, altrimenti un salvataggio li cancellerebbe.
create or replace function public.role_perms(r text)
 returns text[] language sql immutable as $$
  select case r
    when 'proprietario' then array['societa.gestire','utenti.gestire','rosa.leggere','rosa.modificare','anagrafica.leggere','allenamenti.gestire','presenze.gestire','partite.gestire','convocazioni.gestire','formazioni.gestire','risultati.inserire','statistiche.leggere','comunicazioni.inviare','cassa.leggere','cassa.gestire','documenti.gestire','salute.leggere','registro.leggere']
    when 'presidente' then array['societa.gestire','utenti.gestire','rosa.leggere','rosa.modificare','anagrafica.leggere','allenamenti.gestire','presenze.gestire','partite.gestire','convocazioni.gestire','formazioni.gestire','risultati.inserire','statistiche.leggere','comunicazioni.inviare','cassa.leggere','cassa.gestire','documenti.gestire','registro.leggere']
    when 'amministratore' then array['societa.gestire','utenti.gestire','rosa.leggere','rosa.modificare','anagrafica.leggere','allenamenti.gestire','presenze.gestire','partite.gestire','convocazioni.gestire','formazioni.gestire','risultati.inserire','statistiche.leggere','comunicazioni.inviare','cassa.leggere','cassa.gestire','documenti.gestire','salute.leggere','salute.scrivere','registro.leggere']
    when 'segretario' then array['rosa.leggere','rosa.modificare','anagrafica.leggere','statistiche.leggere','comunicazioni.inviare','cassa.leggere','cassa.gestire','documenti.gestire']
    when 'tesoriere' then array['rosa.leggere','anagrafica.leggere','cassa.leggere','cassa.gestire','statistiche.leggere']
    when 'direttore_sportivo' then array['rosa.leggere','rosa.modificare','anagrafica.leggere','partite.gestire','risultati.inserire','statistiche.leggere','comunicazioni.inviare']
    when 'resp_giovanile' then array['rosa.leggere','rosa.modificare','anagrafica.leggere','allenamenti.gestire','presenze.gestire','partite.gestire','convocazioni.gestire','statistiche.leggere','comunicazioni.inviare','documenti.gestire']
    when 'allenatore' then array['rosa.leggere','allenamenti.gestire','presenze.gestire','partite.gestire','convocazioni.gestire','formazioni.gestire','risultati.inserire','statistiche.leggere','comunicazioni.inviare','salute.disponibilita']
    when 'vice_allenatore' then array['rosa.leggere','allenamenti.gestire','presenze.gestire','convocazioni.gestire','formazioni.gestire','statistiche.leggere','salute.disponibilita']
    when 'preparatore_atletico' then array['rosa.leggere','allenamenti.gestire','presenze.gestire','statistiche.leggere','salute.disponibilita']
    when 'preparatore_portieri' then array['rosa.leggere','allenamenti.gestire','presenze.gestire','statistiche.leggere']
    when 'dirigente' then array['rosa.leggere','rosa.modificare','anagrafica.leggere','presenze.gestire','partite.gestire','convocazioni.gestire','risultati.inserire','statistiche.leggere','comunicazioni.inviare','cassa.leggere','cassa.gestire','salute.disponibilita']
    when 'medico' then array['rosa.leggere','salute.leggere','salute.scrivere','salute.disponibilita']
    else array[]::text[] end $$;

alter table public.memberships drop constraint if exists memberships_ruolo_check;
alter table public.memberships add constraint memberships_ruolo_check check (ruolo = any (array['proprietario','presidente','amministratore','segretario','tesoriere','direttore_sportivo','resp_giovanile','allenatore','vice_allenatore','preparatore_atletico','preparatore_portieri','dirigente','medico','giocatore','genitore']));

-- 3) Permessi per ruolo modificabili dal presidente (tabella dei permessi della società)
create table if not exists public.club_role_perms(
  club_id text not null references public.clubs(id) on delete cascade,
  ruolo text not null check (ruolo not in ('proprietario','presidente')),
  perms text[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (club_id, ruolo));
alter table public.club_role_perms enable row level security;
create policy crp_read on public.club_role_perms for select using (in_club(club_id) or is_platform_admin());
create policy crp_write on public.club_role_perms for all
  using (has_perm(club_id, null, 'societa.gestire')) with check (has_perm(club_id, null, 'societa.gestire'));

create or replace function public.club_perms(c text, r text)
 returns text[] language sql stable security definer set search_path to 'public' as $$
  select coalesce((select perms from club_role_perms where club_id = c and ruolo = r and r not in ('proprietario','presidente')), role_perms(r)) $$;

create or replace function public.has_perm(c text, t text, p text)
 returns boolean language sql stable security definer set search_path to 'public' as $$
  select is_platform_admin() or exists(select 1 from memberships m where lower(m.email) = my_email() and not m.revocato and m.stato = 'attivo' and m.club_id = c
      and (m.team_id is null or (t is not null and m.team_id = t))
      and ((p = any(club_perms(m.club_id, m.ruolo)) or p = any(m.perms_add)) and not p = any(m.perms_remove))) $$;

create or replace function public.my_access()
 returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'club_id', m.club_id, 'club', c.nome, 'team_id', m.team_id, 'team', t.nome,
      'ruolo', m.ruolo, 'pid', m.pid, 'nome', m.nome, 'club_stato', c.stato,
      'perms', (select coalesce(array_agg(p), '{}') from unnest(club_perms(m.club_id, m.ruolo) || m.perms_add) p where not p = any(m.perms_remove)))), '[]'::jsonb)
  from memberships m join clubs c on c.id = m.club_id left join teams t on t.id = m.team_id
  where lower(m.email) = my_email() and not m.revocato and m.stato = 'attivo' $$;

-- 4) Dati personali dei tesserati: la scheda completa (telefono, nascita, certificato, note…)
--    la leggono solo i ruoli con "anagrafica.leggere" e l'interessato. Gli altri membri della squadra
--    ricevono solo i campi utili dalla funzione rosa_squadra.
drop policy if exists docs_read on public.docs;
create policy docs_read on public.docs for select using (
  is_platform_admin() or (in_scope(club_id, team_id) and (
       (col not in ('cassa','infortuni','players'))
    or (col = 'players' and (has_perm(club_id, team_id, 'anagrafica.leggere') or id = any(my_pids(club_id))))
    or (col = 'cassa' and (has_perm(club_id, team_id, 'cassa.leggere') or (data->>'pid') = any(my_pids(club_id))))
    or (col = 'infortuni' and (has_perm(club_id, team_id, 'salute.leggere') or has_perm(club_id, team_id, 'salute.disponibilita') or (data->>'pid') = any(my_pids(club_id)))))));

create or replace function public.rosa_squadra(c text, t text)
 returns table(id text, data jsonb) language sql stable security definer set search_path to 'public' as $$
  select d.id,
    case when has_perm(c, t, 'rosa.leggere') then
      -- staff tecnico: contatti utili, anno di nascita e scadenza del certificato (per il semaforo)
      jsonb_strip_nulls(jsonb_build_object('nome', d.data->'nome', 'cognome', d.data->'cognome', 'numero', d.data->'numero',
        'ruolo', d.data->'ruolo', 'stato', d.data->'stato', 'foto', d.data->'foto', 'telefono', d.data->'telefono',
        'telGenitore', d.data->'telGenitore', 'certScad', d.data->'certScad',
        'anno', case when d.data->>'nascita' ~ '^\d{4}' then to_jsonb(left(d.data->>'nascita', 4)) end))
    else
      -- compagni di squadra e genitori: solo nome, numero, ruolo e foto
      jsonb_strip_nulls(jsonb_build_object('nome', d.data->'nome', 'cognome', d.data->'cognome', 'numero', d.data->'numero',
        'ruolo', d.data->'ruolo', 'foto', d.data->'foto'))
    end
  from docs d
  where d.col = 'players' and d.club_id = c and d.team_id is not distinct from t and in_scope(c, t) $$;
grant execute on function public.rosa_squadra(text, text) to authenticated;

-- 5) Inviti: codice monouso con scadenza. Un account non viene mai confermato solo perché l'email combacia.
create table if not exists public.inviti_codici(
  membership_id uuid primary key references public.memberships(id) on delete cascade,
  codice text not null,
  scade timestamptz not null default now() + interval '14 days',
  usato timestamptz);
alter table public.inviti_codici enable row level security;  -- nessuna policy: si usa solo dalle funzioni

create or replace function public.nuovo_codice() returns text language sql volatile as $$
  select upper(substr(translate(encode(extensions.gen_random_bytes(9), 'base64'), '+/=0O1Il', 'XYZWQ9KL'), 1, 8)) $$;

create or replace function public.mship_codice() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.stato = 'in_attesa' then
    insert into inviti_codici(membership_id, codice) values (new.id, nuovo_codice())
    on conflict (membership_id) do update set codice = excluded.codice, scade = now() + interval '14 days', usato = null;
  end if;
  return new;
end $$;
drop trigger if exists mship_codice on public.memberships;
create trigger mship_codice after insert or update of stato, email, ruolo, team_id on public.memberships
  for each row when (new.stato = 'in_attesa') execute function public.mship_codice();
insert into public.inviti_codici(membership_id, codice)
  select id, public.nuovo_codice() from public.memberships where stato = 'in_attesa'
  on conflict do nothing;

create or replace function public.codice_invito(p_id uuid) returns text
 language plpgsql security definer set search_path to 'public' as $$
declare m memberships; k inviti_codici;
begin
  select * into m from memberships where id = p_id;
  if m.id is null or not has_perm(m.club_id, m.team_id, 'utenti.gestire') then return null; end if;
  select * into k from inviti_codici where membership_id = p_id;
  if k.membership_id is null or k.scade < now() or k.usato is not null then
    insert into inviti_codici(membership_id, codice) values (p_id, nuovo_codice())
    on conflict (membership_id) do update set codice = excluded.codice, scade = now() + interval '14 days', usato = null
    returning * into k;
  end if;
  return k.codice;
end $$;

drop function if exists public.conferma_accesso(uuid, boolean);
create or replace function public.conferma_accesso(p_id uuid, p_ok boolean, p_codice text default null)
 returns boolean language plpgsql security definer set search_path to 'public' as $$
declare k inviti_codici;
begin
  if p_ok then
    select * into k from inviti_codici where membership_id = p_id;
    if k.membership_id is null or k.usato is not null or k.scade < now()
       or upper(trim(coalesce(p_codice, ''))) <> k.codice then return false; end if;
  end if;
  perform set_config('golazo.conferma', 'si', true);
  update memberships set stato = case when p_ok then 'attivo' else 'rifiutato' end
   where id = p_id and lower(email) = my_email() and stato = 'in_attesa' and not revocato;
  if found and p_ok then update inviti_codici set usato = now() where membership_id = p_id; end if;
  return found;
end $$;
grant execute on function public.conferma_accesso(uuid, boolean, text) to authenticated;
grant execute on function public.codice_invito(uuid) to authenticated;

-- 6) Registrazione della società: prova immediata, attivazione completa confermata dall'amministratore Golazo.
create or replace function public.crea_societa(p jsonb) returns text
 language plpgsql security definer set search_path to 'public' as $$
declare e text := my_email(); cid text; base text; n int := 0; sid text; nome text := trim(coalesce(p->>'nome',''));
begin
  if e is null or e = '' then raise exception 'Accedi prima di registrare la società'; end if;
  if length(nome) < 3 then raise exception 'Scrivi il nome della società'; end if;
  if coalesce(p->>'codice_fiscale','') !~ '^[0-9A-Za-z]{11,16}$' then raise exception 'Codice fiscale della società non valido'; end if;
  if exists(select 1 from clubs where creato_da = e and created_at > now() - interval '1 day') then
    raise exception 'Hai già registrato una società oggi'; end if;
  if exists(select 1 from clubs where upper(codice_fiscale) = upper(p->>'codice_fiscale')) then
    raise exception 'Questa società è già su Golazo: chiedi al presidente di invitarti'; end if;
  base := left(regexp_replace(lower(nome), '[^a-z0-9]+', '-', 'g'), 40); base := trim(both '-' from base);
  cid := base;
  while exists(select 1 from clubs where id = cid) loop n := n + 1; cid := base || '-' || n; end loop;
  insert into clubs(id, nome, tipo, codice_fiscale, partita_iva, forma_giuridica, email, telefono, stato, piano, creato_da, prova_dal, chiave_pubblica)
    values (cid, nome, case when p->>'forma_giuridica' ilike 'SSD%' then 'SSD' when p->>'forma_giuridica' = 'ASD' then 'ASD' else 'altro' end, upper(p->>'codice_fiscale'), nullif(p->>'partita_iva',''), nullif(p->>'forma_giuridica',''),
            e, nullif(p->>'telefono',''), 'prova', 'prova', e, current_date, nullif(p->>'chiave_pubblica',''));
  sid := cid || '-' || to_char(current_date - interval '6 months', 'YYYY');
  insert into seasons(id, club_id, nome, attiva) values (sid, cid, to_char(current_date - interval '6 months', 'YYYY') || '/' || to_char(current_date + interval '6 months', 'YY'), true)
    on conflict do nothing;
  insert into memberships(email, club_id, team_id, ruolo, nome, stato)
    values (e, cid, null, 'presidente', nullif(p->>'referente',''), 'attivo');
  return cid;
end $$;
grant execute on function public.crea_societa(jsonb) to authenticated;
