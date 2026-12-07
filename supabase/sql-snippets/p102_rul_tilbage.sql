-- P102 tilbagerulning (kun hvis det går helt galt; koden før P102 bruger intet af dette).
drop function if exists public.p102_markeer_alt();
drop function if exists public.p102_markeer_rum(uuid, text);
drop function if exists public.p102_laest_traad(uuid);
drop function if exists public.p102_ulaest();
drop table if exists public.forum_laest;
drop table if exists public.forum_laest_alt;
notify pgrst, 'reload schema';
