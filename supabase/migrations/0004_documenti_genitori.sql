-- il genitore (o il ragazzo) carica i documenti del proprio figlio dalla sua area
drop policy if exists doc_i on public.documenti;
create policy doc_i on public.documenti for insert with check (has_perm(club_id,null,'documenti.gestire') or has_perm(club_id,null,'rosa.modificare') or (mio_tesserato(tesserato_id) and stato='caricato'));
drop policy if exists doc_obj_w on storage.objects;
create policy doc_obj_w on storage.objects for insert with check (bucket_id='documenti' and (
  has_perm((storage.foldername(name))[1],null,'documenti.gestire') or has_perm((storage.foldername(name))[1],null,'rosa.modificare')
  or ((storage.foldername(name))[2]='tesserati' and exists(select 1 from public.tesserati t where t.id::text=(storage.foldername(name))[3] and t.club_id=(storage.foldername(name))[1] and public.mio_tesserato(t.id)))));
