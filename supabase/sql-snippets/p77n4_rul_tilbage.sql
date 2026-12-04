-- P77 N4 tilbagerulning (kun hvis det går helt galt): fjerner ALLE norske
-- tekster fra DB-indholdet igen. Dansk/svensk/engelsk røres ikke. Norske
-- læsere ser så den danske tekst (tomt felt = dansk). Kategori-triggerens
-- nb-blok kan blive liggende (den giver kun nye model-fora en norsk beskrivelse).
-- OBS: fjerner også norske tekster staben selv har skrevet i Værkstedet efter N4.
update public.forum_categories set oversaettelser = oversaettelser - 'nb' where oversaettelser ? 'nb';
update public.forum_rules       set oversaettelser = oversaettelser - 'nb' where oversaettelser ? 'nb';
update public.site_announcements set oversaettelser = oversaettelser - 'nb' where oversaettelser ? 'nb';
update public.link_groups       set oversaettelser = oversaettelser - 'nb' where oversaettelser ? 'nb';
update public.links             set oversaettelser = oversaettelser - 'nb' where oversaettelser ? 'nb';
-- Kontrol: forventet = antal model-fora med standard-beskrivelsen (6 i dag) -
-- triggeren lægger deres norske beskrivelse på igen; det er harmløst.
select (select count(*) from public.forum_categories where oversaettelser ? 'nb')
     + (select count(*) from public.forum_rules where oversaettelser ? 'nb')
     + (select count(*) from public.site_announcements where oversaettelser ? 'nb')
     + (select count(*) from public.link_groups where oversaettelser ? 'nb')
     + (select count(*) from public.links where oversaettelser ? 'nb') as nb_tilbage;
