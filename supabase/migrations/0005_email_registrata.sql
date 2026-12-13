-- primo accesso: l'email deve essere stata inserita da una società (giocatore, genitore o staff)
create or replace function public.email_registrata(e text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists(select 1 from memberships m where lower(m.email)=lower(trim(e)) and coalesce(m.stato,'')<>'rifiutato')
      or exists(select 1 from genitori g where lower(g.email)=lower(trim(e)))
      or exists(select 1 from tesserati t where lower(t.email)=lower(trim(e))) $$;
revoke all on function public.email_registrata(text) from public;
grant execute on function public.email_registrata(text) to anon, authenticated;
