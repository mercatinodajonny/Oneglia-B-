-- 0007 · Sicurezza dei dati (audit del 16/12/2026). Da applicare solo con l'approvazione di Alessio.
-- Non cancella dati: cambia solo chi può leggere o scrivere.

-- 1. Vecchia conferma automatica degli account: non è collegata a nessun trigger, la eliminiamo perché nessuno la ricolleghi.
drop function if exists public.auto_confirm_invited();

-- 2. Clip e presentazioni video: lo staff le vede tutte; giocatori e genitori solo le clip in cui sono segnati
--    e le presentazioni condivise con la squadra. Il resto dei docs resta com'era.
drop policy if exists docs_read on public.docs;
create policy docs_read on public.docs for select using (
  is_platform_admin() or (
    in_scope(club_id, team_id) and (
      (col <> all (array['cassa','infortuni','players','clip','pres']))
      or (col = 'players' and (has_perm(club_id, team_id, 'anagrafica.leggere') or id = any (my_pids(club_id))))
      or (col = 'cassa' and (has_perm(club_id, team_id, 'cassa.leggere') or (data ->> 'pid') = any (my_pids(club_id))))
      or (col = 'infortuni' and (has_perm(club_id, team_id, 'salute.leggere') or has_perm(club_id, team_id, 'salute.disponibilita') or (data ->> 'pid') = any (my_pids(club_id))))
      or (col in ('clip','pres') and has_perm(club_id, team_id, 'partite.gestire'))
      or (col = 'clip' and exists (select 1 from jsonb_array_elements_text(coalesce(data -> 'pids', '[]'::jsonb)) p(v) where p.v = any (my_pids(club_id))))
      or (col = 'pres' and coalesce((data ->> 'squadra')::boolean, false))
    )
  )
);

-- 3. Dati riservati della società: codice fiscale del legale rappresentante e firma solo a chi gestisce la società.
--    La firma serve anche sulle ricevute: il genitore la ottiene solo per le ricevute dei propri figli.
revoke select on public.clubs from authenticated, anon;
grant select (id, nome, tipo, codice_fiscale, partita_iva, sede, email, telefono, matricola_figc, stato, piano, created_at,
  abbonamento, forma_giuridica, rasd, sede_legale, impianto, pec, legale_nome, legale_carica, comitato, delegazione, colori,
  stemma, chiave_pubblica, creato_da, prova_dal, iban, safeguarding, soglia_compensi) on public.clubs to authenticated;
create or replace function public.club_riservati(c text) returns table(legale_cf text, firma text)
  language sql stable security definer set search_path to 'public' as $$
  select legale_cf, firma from clubs where id = c and (has_perm(c, null, 'societa.gestire') or is_platform_admin()) $$;
create or replace function public.firma_ricevuta(i uuid) returns table(firma text)
  language sql stable security definer set search_path to 'public' as $$
  select c.firma from incassi x join clubs c on c.id = x.club_id
  where x.id = i and (has_perm(x.club_id, null, 'cassa.leggere') or mio_tesserato(x.tesserato_id)) $$;
revoke all on function public.club_riservati(text) from public, anon;
revoke all on function public.firma_ricevuta(uuid) from public, anon;
grant execute on function public.club_riservati(text) to authenticated;
grant execute on function public.firma_ricevuta(uuid) to authenticated;

-- 4. Consensi dei minori: li firma un genitore registrato; il giocatore firma da solo solo se è maggiorenne.
drop policy if exists con_i on public.consensi;
create policy con_i on public.consensi for insert with check (
  has_perm(club_id, null, 'rosa.modificare')
  or exists (select 1 from genitori g where g.tesserato_id = consensi.tesserato_id and lower(g.email) = my_email())
  or exists (select 1 from tesserati t where t.id = consensi.tesserato_id and lower(t.email) = my_email()
             and t.nascita is not null and t.nascita <= (current_date - interval '18 years'))
);

-- 5. Nessuno può darsi permessi extra da solo.
drop policy if exists mship_all on public.memberships;
create policy mship_all on public.memberships for all using (has_perm(club_id, team_id, 'utenti.gestire'))
  with check (
    has_perm(club_id, team_id, 'utenti.gestire')
    and ((ruolo <> all (array['proprietario','presidente'])) or has_perm(club_id, null, 'societa.gestire'))
    and (lower(email) <> my_email() or (coalesce(cardinality(perms_add), 0) = 0))
  );

-- 6. Ricevute: numero unico per società e stagione; importi positivi e ragionevoli.
create unique index if not exists incassi_numero_unico on public.incassi (club_id, season_id, numero) where numero is not null;
alter table public.incassi drop constraint if exists incassi_importo_ok;
alter table public.incassi add constraint incassi_importo_ok check (importo > 0 and importo < 100000) not valid;
