-- 1.1 certificati e documenti: chi scrive non legge per forza (la lettura resta alle policy *_r)
drop policy if exists doc_w on public.documenti;
create policy doc_i on public.documenti for insert with check (has_perm(club_id,null,'documenti.gestire') or has_perm(club_id,null,'rosa.modificare'));
create policy doc_u on public.documenti for update using (has_perm(club_id,null,'documenti.gestire') or has_perm(club_id,null,'rosa.modificare')) with check (has_perm(club_id,null,'documenti.gestire') or has_perm(club_id,null,'rosa.modificare'));
create policy doc_d on public.documenti for delete using (has_perm(club_id,null,'documenti.gestire'));
drop policy if exists cer_w on public.certificati;
create policy cer_i on public.certificati for insert with check (has_perm(club_id,null,'documenti.gestire') or has_perm(club_id,null,'rosa.modificare'));
create policy cer_u on public.certificati for update using (has_perm(club_id,null,'documenti.gestire') or has_perm(club_id,null,'rosa.modificare')) with check (has_perm(club_id,null,'documenti.gestire') or has_perm(club_id,null,'rosa.modificare'));
create policy cer_d on public.certificati for delete using (has_perm(club_id,null,'documenti.gestire'));
-- 1.2 il genitore (o il ragazzo) apre i file dei propri documenti e certificati
drop policy if exists doc_obj_r on storage.objects;
create policy doc_obj_r on storage.objects for select using (bucket_id='documenti' and (
  has_perm((storage.foldername(name))[1],null,'documenti.gestire') or has_perm((storage.foldername(name))[1],null,'anagrafica.leggere')
  or exists(select 1 from public.documenti d where d.path=name and public.mio_tesserato(d.tesserato_id))
  or exists(select 1 from public.certificati c where c.path=name and public.mio_tesserato(c.tesserato_id))));
-- 1.3 nominare un presidente (o proprietario) richiede societa.gestire
drop policy if exists mship_all on public.memberships;
create policy mship_all on public.memberships for all using (has_perm(club_id,team_id,'utenti.gestire'))
  with check (has_perm(club_id,team_id,'utenti.gestire') and (ruolo not in ('proprietario','presidente') or has_perm(club_id,null,'societa.gestire')));
