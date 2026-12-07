-- P98 tilbagerulning (kun hvis det går helt galt - koden skal rulles tilbage FØRST).
drop function if exists public.min_meddelelse(date);
drop table if exists public.meddelelse_klaret;
drop trigger if exists p98_meddelelse_vagt on public.forum_threads;
drop function if exists public.p98_meddelelse_vagt();
drop index if exists public.forum_threads_meddelelse_idx;
alter table public.forum_threads drop constraint if exists forum_threads_meddelelse_periode;
alter table public.forum_threads
  drop column if exists meddelelse_kun_til,
  drop column if exists meddelelse_til,
  drop column if exists meddelelse_fra;
