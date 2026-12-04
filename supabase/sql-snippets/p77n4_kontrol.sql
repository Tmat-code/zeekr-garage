-- P77 N4 kontrol - kør EFTER migrationen 20261204170000_p77n4_norsk_indhold.sql.
-- Forventet: 0 | 0 | true | 1 | 0 | 0 | true
--   kategorier_uden_nb   = 0 (alle kategorier har nb-navn eller er model-fora med nb-beskrivelse)
--   grupper_uden_nb      = 0 (ingen kategori mangler nb-gruppe-overskrift)
--   regler_nb            = true
--   besked_nb            = 1 (velkomst-beskeden)
--   linkgrupper_uden_nb  = 0
--   links_uden_nb        = 0 (alle links med dansk navn har nb-navn)
--   sv_en_urort          = true (svensk + engelsk står som før - stikprøve)
select
  (select count(*) from public.forum_categories
    where not coalesce(oversaettelser -> 'nb' ? 'name', false)
      and not (model_id is not null and coalesce(oversaettelser -> 'nb' ? 'description', false))) as kategorier_uden_nb,
  (select count(*) from public.forum_categories
    where not coalesce(oversaettelser -> 'nb' ? 'group_label', false)) as grupper_uden_nb,
  (select oversaettelser -> 'nb' ->> 'content' like 'Velkommen til Garasjen.%' from public.forum_rules where id = 1) as regler_nb,
  (select count(*) from public.site_announcements where oversaettelser -> 'nb' ? 'message') as besked_nb,
  (select count(*) from public.link_groups where not coalesce(oversaettelser -> 'nb' ? 'titel', false)) as linkgrupper_uden_nb,
  (select count(*) from public.links where not coalesce(oversaettelser -> 'nb' ? 'navn', false)) as links_uden_nb,
  (select (select oversaettelser -> 'sv' ->> 'name' from public.forum_categories where name = 'Community-regler') = 'Forumregler'
      and (select oversaettelser -> 'en' ->> 'name' from public.forum_categories where name = 'Guides') = 'Guides') as sv_en_urort;
