-- P47c live-test (29-11): traek de 3 test-visninger fra igen.
--   Nicolaj fra Herning (594d694b...): +2 (anden bruger: foerste visning + ny session)
--   Zeekr X (80ea73d9...):              +1 (anonymt RPC-kald)
-- Forfatterens egne visninger gav 0 og skal ikke rettes.
-- Koer i Zeekr-Studio, og kun EN gang (den er ikke idempotent).

update public.forum_threads set view_count = greatest(view_count - 2, 0)
 where id = '594d694b-9ffa-4475-b799-3961ea4384db';
update public.forum_threads set view_count = greatest(view_count - 1, 0)
 where id = '80ea73d9-b74e-4126-a5c4-bbfc971afc7c';

-- Kontrol: Nicolaj 15 og Zeekr X 7, hvis ingen rigtige besoegende har kigget forbi imens.
select title, view_count from public.forum_threads
 where id in ('594d694b-9ffa-4475-b799-3961ea4384db', '80ea73d9-b74e-4126-a5c4-bbfc971afc7c');
