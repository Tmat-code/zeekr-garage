-- Zeekr Garage - P81c: titel-rettelser kan igen fortrydes i Audit (Torben 4-12)
--
-- forum_threads.tsv er en genereret søge-kolonne af titlen (forum_soeg, 23-11).
-- En titel-ændring ændrer derfor også tsv, og tsv står ikke på revert-listen ->
-- Audit viste "Kan ikke fortrydes automatisk" ved alle titel-ændringer.
-- tsv ignoreres nu som de andre automatiske kolonner (den udregnes selv igen,
-- når titlen skrives tilbage). Ellers uændret. Idempotent.

create or replace function public.revert_ignorer_kolonne(p_tabel text, p_kol text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select p_kol in ('updated_at', 'updated_by')
     or (p_tabel = 'forum_threads'
         and p_kol in ('last_post_at', 'reply_count', 'view_count', 'tsv'));
$$;
