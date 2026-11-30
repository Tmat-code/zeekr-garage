-- P53: kontrol af at meldinger & co. kan læses ens af alle (anon = indlogget).
-- Kør i Zeekr-Studio (SQL Editor). Ændrer intet.
-- Forventet: én række, alt_ens = true, og ingen tabeller i "andre_laeseregler".
select
  bool_and(qual = 'true') as alt_ens,
  string_agg(case when qual <> 'true' then tablename || '.' || policyname end, ', ') as andre_laeseregler,
  count(*) as antal_laeseregler
from pg_policies
where schemaname = 'public'
  and tablename in ('issues', 'issue_models', 'issue_images', 'confirmations',
                    'comments', 'models', 'variants', 'profiles')
  and cmd in ('SELECT', 'ALL')
  and (roles @> array['public']::name[] or roles @> array['authenticated']::name[]);
