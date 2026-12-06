-- P93d Android-test oprydning (6-12-2026): test-tråden "P93d Android-test af push - ignorer"
-- (oprettet af Testbruger), svarene i den og klokke-beskederne om den.
-- Sønnens telefon slås fra i Min garage (UI); står den der stadig, fjernes den her.
-- Kontrol til sidst - forventet: 0 | 0
begin;

delete from public.notifications
 where reference = (select id from public.forum_threads where slug = 'p93d-android-test-af-push-ignorer-n0l2c7');

delete from public.svar_mail_log
 where post_id in (select fp.id from public.forum_posts fp
                    where fp.thread_id = (select id from public.forum_threads where slug = 'p93d-android-test-af-push-ignorer-n0l2c7'));

delete from public.forum_threads where slug = 'p93d-android-test-af-push-ignorer-n0l2c7';

delete from public.push_abonnementer a
 using public.profiles p
 where p.id = a.user_id and p.display_name = 'Testbruger' and a.enhed like 'android%';

commit;

select
  (select count(*) from public.forum_threads where slug like 'p93d-android-test%')                  as test_traad,
  (select count(*) from public.push_abonnementer a join public.profiles p on p.id = a.user_id
     where p.display_name = 'Testbruger' and a.enhed like 'android%')                               as android_enhed;
