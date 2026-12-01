-- P62: ryd test-beskeder op (alle der starter med "P62-TEST").
-- Koer i Zeekr-Studio. Kontrol bagefter skal give 0.
delete from public.site_announcements where message like 'P62-TEST%';

select count(*) as p62_test_tilbage
  from public.site_announcements where message like 'P62-TEST%';
