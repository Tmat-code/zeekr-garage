-- P81 tilbagerulning (kun hvis noget går galt): fjerner værnet igen.
-- Appen virker også uden værnet (titel-rettelsen går gennem den gamle policy).
drop trigger if exists forum_threads_forfatter_vaern on public.forum_threads;
drop function if exists public.forum_traad_forfatter_vaern();
