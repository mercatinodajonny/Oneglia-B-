-- video analisi: il mister (partite.gestire) salva video, clip e presentazioni della squadra; la squadra le legge
CREATE OR REPLACE FUNCTION public.write_perm(col text) RETURNS text LANGUAGE sql IMMUTABLE AS $function$
  select case col when 'players' then 'rosa.modificare' when 'staff' then 'rosa.modificare' when 'trainings' then 'allenamenti.gestire'
    when 'matches' then 'partite.gestire' when 'news' then 'comunicazioni.inviare' when 'cassa' then 'cassa.gestire'
    when 'infortuni' then 'salute.scrivere' when 'info' then 'partite.gestire'
    when 'video' then 'partite.gestire' when 'clip' then 'partite.gestire' when 'pres' then 'partite.gestire'
    else 'societa.gestire' end $function$;
