-- P77 N4: norsk (bokmål, nb) DB-indhold - kategorier, grupper, model-forum-
-- skabelonen, forum-reglerne, forside-beskeden og links. Samme mønster som U7
-- (20261128090000) + den svenske gennemlæsning (20261130120000).
-- KUN nb tilføjes: dansk, svensk og engelsk røres ikke (jsonb || med kun 'nb').
-- Idempotent: kun hvis den danske tekst matcher, og kun de nb-felter der
-- mangler - et nb-felt staben allerede har skrevet, vinder altid.
-- Kode-kopien: lib/forum-oversaettelser.ts (*_NB) + lib/links-oversaettelser.ts
-- (*_NB) - scripts/i18n-test.mjs tjekker at tabel og migration er ens.
-- zz_audit er slået til som 30-11 (den logger kun stab-handlinger; migrationen
-- giver ingen audit-rækker). Tilbagerulning: supabase/sql-snippets/p77n4_rul_tilbage.sql.
-- Ingen skema-ændring (N1 har allerede åbnet for nb overalt).
-- Kontrol EFTER: supabase/sql-snippets/p77n4_kontrol.sql.

-- 1) Kategori-triggeren: model-fora med standard-beskrivelsen får den også på
--    nb ("Alt om X - prat, spørsmål og erfaringer."). Genskabt ORDRET fra N1 +
--    nb-blokken; fast search_path som N1.
create or replace function public.forum_kategori_oversaettelser_trg()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  ov jsonb := coalesce(new.oversaettelser, '{}'::jsonb);
  soester jsonb;
  s text;
  gruppe_skift boolean;
begin
  if jsonb_typeof(ov) <> 'object' then ov := '{}'::jsonb; end if;

  gruppe_skift := tg_op = 'INSERT' or new.group_label is distinct from old.group_label;

  if gruppe_skift then
    -- Gruppens oversaettelse fra en anden raekke i (maal)gruppen.
    select c.oversaettelser into soester
      from public.forum_categories c
     where c.group_label = new.group_label
       and c.id is distinct from new.id
       and (c.oversaettelser -> 'sv' ? 'group_label' or c.oversaettelser -> 'en' ? 'group_label'
            or c.oversaettelser -> 'nb' ? 'group_label')
     order by c.display_order, c.id
     limit 1;
    foreach s in array array['sv', 'en', 'nb'] loop
      -- INSERT med eksplicit gruppe-oversaettelse beholder den; ellers arv.
      if tg_op = 'INSERT' and jsonb_typeof(ov -> s) = 'object' and ov -> s ? 'group_label' then
        continue;
      end if;
      if jsonb_typeof(ov -> s) = 'object' then
        ov := jsonb_set(ov, array[s], (ov -> s) - 'group_label');
      end if;
      if soester is not null and soester -> s ? 'group_label' then
        ov := jsonb_set(ov, array[s],
          coalesce(case when jsonb_typeof(ov -> s) = 'object' then ov -> s end, '{}'::jsonb)
          || jsonb_build_object('group_label', soester -> s -> 'group_label'));
      end if;
    end loop;
  end if;

  -- Model-fora med standard-beskrivelsen faar den paa sv/en/nb (hvis ikke skrevet).
  if new.model_id is not null
     and new.description = 'Alt om ' || new.name || ' - snak, spørgsmål og erfaringer.' then
    if not (coalesce(ov -> 'sv', '{}'::jsonb) ? 'description') then
      ov := jsonb_set(ov, array['sv'],
        coalesce(case when jsonb_typeof(ov -> 'sv') = 'object' then ov -> 'sv' end, '{}'::jsonb)
        || jsonb_build_object('description', 'Allt om ' || new.name || ' - prat, frågor och erfarenheter.'));
    end if;
    if not (coalesce(ov -> 'en', '{}'::jsonb) ? 'description') then
      ov := jsonb_set(ov, array['en'],
        coalesce(case when jsonb_typeof(ov -> 'en') = 'object' then ov -> 'en' end, '{}'::jsonb)
        || jsonb_build_object('description', 'All about ' || new.name || ' - chat, questions and experiences.'));
    end if;
    if not (coalesce(ov -> 'nb', '{}'::jsonb) ? 'description') then
      ov := jsonb_set(ov, array['nb'],
        coalesce(case when jsonb_typeof(ov -> 'nb') = 'object' then ov -> 'nb' end, '{}'::jsonb)
        || jsonb_build_object('description', 'Alt om ' || new.name || ' - prat, spørsmål og erfaringer.'));
    end if;
  end if;

  new.oversaettelser := public.rens_oversaettelser_maks(ov, array['name', 'description', 'group_label'], 1000);
  return new;
end;
$$;

-- 2) Forum-kategorier: gruppe-overskrift, navn og beskrivelse på nb, matchet på
--    den danske tekst hver for sig. Model-fora (gruppe "Modellerne") rammes via
--    gruppen; triggeren lægger så beskrivelsen på i samme update.
with g(da, nb) as (
  values
    ('Velkommen', 'Velkommen'),
    ('Modellerne', 'Modellene'),
    ('Ejer-lounge', 'Eierlounge'),
    ('Teknik', 'Teknikk'),
    ('Fællesskab', 'Fellesskap'),
    ('Marked', 'Marked'),
    ('Om Zeekr Garage', 'Om Zeekr Garage')
),
n(da, nb) as (
  values
    ('Præsentér dig', 'Presenter deg'),
    ('Community-regler', 'Forumregler'),
    ('Guides', 'Guider'),
    ('Køb, priser & levering', 'Kjøp, priser & levering'),
    ('Anmeldelser & langtidstest', 'Anmeldelser & langtidstester'),
    ('Billeder & videoer', 'Bilder & video'),
    ('Bilpleje & detailing', 'Bilpleie & detailing'),
    ('Forsikring, service & værksted', 'Forsikring, service & verksted'),
    ('Opladning & rækkevidde', 'Lading & rekkevidde'),
    ('Tilbehør & dele', 'Tilbehør & deler'),
    ('App & infotainment', 'App & infotainment'),
    ('Dæk, fælge & undervogn', 'Dekk, felger & understell'),
    ('DIY & FAQ', 'DIY & FAQ'),
    ('Træf, køreture & events', 'Treff, kjøreturer & arrangementer'),
    ('Køb, salg & bytte', 'Kjøp, salg & bytte'),
    ('Ønsker og idéer', 'Ønsker og ideer'),
    ('Fejl og problemer på siden', 'Feil og problemer på siden'),
    ('Nyt fra admin', 'Nytt fra admin')
),
b(da, nb) as (
  values
    ('Ny her? Sig hej, og fortæl hvilken Zeekr du kører - eller drømmer om.', 'Ny her? Si hei, og fortell hvilken Zeekr du kjører - eller drømmer om.'),
    ('Sådan holder vi en god, konstruktiv tone. Læs før du poster.', 'Slik holder vi en god, konstruktiv tone. Les før du poster.'),
    ('Stab-skrevne guides og vejledninger. Spørgsmål er velkomne i svarene - selve guiderne skriver vi.', 'Guider og veiledninger skrevet av teamet. Spørsmål er velkomne i svarene - selve guidene skriver vi.'),
    ('Bestilling, priser, leveringstider og dialog med forhandleren.', 'Bestilling, priser, leveringstider og dialog med forhandleren.'),
    ('Dine indtryk efter uger og måneder bag rattet.', 'Dine inntrykk etter uker og måneder bak rattet.'),
    ('Vis din bil frem - foto, clips og roadtrips.', 'Vis frem bilen din - bilder, klipp og roadtrips.'),
    ('Vask, voks, coating, lakpleje og at holde bilen flot.', 'Vask, voks, coating, lakkpleie og å holde bilen pen.'),
    ('Forsikringsvalg, serviceintervaller, garanti og værkstedserfaringer.', 'Valg av forsikring, serviceintervaller, garanti og verkstederfaringer.'),
    ('Ladekurver, forbrug, vinter-rækkevidde og ladenetværk i Norden.', 'Ladekurver, forbruk, vinterrekkevidde og ladenettverk i Norden.'),
    ('Måtter, tagbøjler, folie, originaldele og aftermarket.', 'Matter, takstativ, folie, originaldeler og ettermarked.'),
    ('Zeekr-app, skærm, lyd, CarPlay/Android og smarte tips.', 'Zeekr-appen, skjerm, lyd, CarPlay/Android og smarte tips.'),
    ('Sommer/vinter, dimensioner, fælge, affjedring og alt der ruller.', 'Sommer/vinter, dimensjoner, felger, fjæring og alt som ruller.'),
    ('Gør-det-selv-guides, tips og svar på de spørgsmål der går igen.', 'Gjør-det-selv-guider, tips og svar på spørsmålene som går igjen.'),
    ('Stedet hvor vi finder ud af at mødes: foreslå en køretur, luft en idé til et træf, find en dato der passer flest. Er planen moden? Så bliver den til et rigtigt event under "Events" i menuen - med tilmelding og "Føj til kalender", så ingen glemmer det.', 'Her finner vi ut av når og hvor vi møtes: foreslå en kjøretur, luft en idé til et treff, finn en dato som passer flest. Er planen klar? Da blir den et ordentlig arrangement under "Arrangementer" i menyen - med påmelding og "Legg til i kalender", så ingen glemmer det.'),
    ('Markedsplads mellem ejere - brugte dele, tilbehør og biler. Privat, ikke erhverv.', 'Markedsplass mellom eiere - brukte deler, tilbehør og biler. Kun privatpersoner, ikke næringsdrivende.'),
    ('Hvad kunne gøre zeekr-garage.dk bedre? Foreslå funktioner og forbedringer til selve siden. (Ønsker og fejl til din BIL hører hjemme under Feedback.)', 'Hva kunne gjort zeekr-garage.dk bedre? Foreslå funksjoner og forbedringer til selve siden. (Ønsker og feil på BILEN din hører hjemme under Feedback.)'),
    ('Noget der ikke virker på selve siden - knapper, visning, login og lignende. (Fejl på din Zeekr meldes under Feedback.)', 'Noe som ikke virker på selve siden - knapper, visning, innlogging og lignende. (Feil på din Zeekr meldes inn under Feedback.)'),
    ('Nyt om siden fra admin - hvad der er lavet, og hvad der er på vej. Kun admin opretter opslag; alle er velkomne i kommentarerne.', 'Nytt om siden fra admin - hva som er gjort, og hva som er på vei. Bare admin starter tråder; alle er velkomne til å svare.')
)
update public.forum_categories c
   set oversaettelser = c.oversaettelser
       || jsonb_build_object('nb',
            jsonb_strip_nulls(jsonb_build_object('name', n.nb, 'description', b.nb, 'group_label', g.nb))
            || case when jsonb_typeof(c.oversaettelser -> 'nb') = 'object' then c.oversaettelser -> 'nb' else '{}'::jsonb end)
  from public.forum_categories c2
  left join g on g.da = c2.group_label
  left join n on n.da = c2.name
  left join b on b.da = c2.description
 where c.id = c2.id
   and (g.da is not null or n.da is not null or b.da is not null
        or c2.description = 'Alt om ' || c2.name || ' - snak, spørgsmål og erfaringer.')
   -- kun rækker hvor der faktisk mangler et nb-felt (ingen tomme audit-rækker)
   and ((g.nb is not null and not coalesce(c.oversaettelser -> 'nb' ? 'group_label', false))
     or (n.nb is not null and not coalesce(c.oversaettelser -> 'nb' ? 'name', false))
     or (b.nb is not null and not coalesce(c.oversaettelser -> 'nb' ? 'description', false))
     or (c2.model_id is not null
         and c2.description = 'Alt om ' || c2.name || ' - snak, spørgsmål og erfaringer.'
         and not coalesce(c.oversaettelser -> 'nb' ? 'description', false)));

-- 3) Forum-reglerne: kun hvis den danske tekst stadig er seed-teksten
--    (whitespace-normaliseret) - som U7.
update public.forum_rules
   set oversaettelser = oversaettelser
       || jsonb_build_object('nb', jsonb_build_object('content', $regler$Velkommen til Garasjen. Her er noen enkle spilleregler, så forumet blir et hyggelig sted for alle Zeekr-eiere. (Moderatorene kan alltid endre teksten her.)

## Tonen
- Snakk ordentlig til hverandre - også når dere er uenige.
- Vi er et konstruktivt eierfellesskap, ikke en klagemur. Vil du at bilen din skal bli bedre, så hjelp oss med å gjøre feedbacken god.
- Ingen personangrep, hets eller nedlatende språk.

## Hold trådene fokuserte
- Skriv i riktig kategori - velg gjerne modellforumet hvis det handler om en bestemt modell.
- Søk først - kanskje finnes det allerede en tråd om det.
- Har du funnet en ekte feil? Meld den inn under Feedback, så samler vi den strukturert til Zeekr. En forumtråd forsvinner i mengden.

## Bilder og personvern
- Del gjerne bilder av bilen din, men vær forsiktig med skilter, VIN og andre personopplysninger.
- Ikke del andres personopplysninger uten lov.

## Marked
- Kjøp, salg og bytte hører hjemme i Marked-kategorien.
- Zeekr Garage er ikke part i handler mellom eiere - avtal det praktiske selv, og vær forsiktig.

## Moderering
- Moderatorene kan endre, låse eller fjerne innhold som bryter reglene.
- Har du sett noe som ikke hører hjemme her? Skriv til en moderator.

Takk for at du er med på å holde en god stemning. God prat!$regler$))
 where id = 1
   and not coalesce(oversaettelser -> 'nb' ? 'content', false)
   and btrim(regexp_replace(coalesce(content, ''), '\s+', ' ', 'g'))
     = btrim(regexp_replace($regler$Velkommen i Garagen. Her er et par enkle spilleregler, så forummet bliver et rart sted for alle Zeekr-ejere. (Moderatorerne kan altid rette teksten her.)

## Tonen
- Tal ordentligt til hinanden - også når I er uenige.
- Vi er et konstruktivt ejer-fællesskab, ikke en klagemur. Vil du se din bil blive bedre, så hjælp os med at gøre feedbacken god.
- Ingen personangreb, hetz eller nedladende sprog.

## Hold trådene skarpe
- Skriv i den rigtige kategori - vælg gerne model-forummet, hvis det handler om en bestemt model.
- Søg først - måske er din tråd allerede i gang.
- Stødt på en rigtig fejl? Opret den på Feedback, så samler vi den struktureret til Zeekr. En forum-tråd forsvinder i mængden.

## Billeder og privatliv
- Del gerne billeder af din bil, men pas på med nummerplader, VIN og andre personlige oplysninger.
- Del ikke andres personlige oplysninger uden lov.

## Marked
- Køb, salg og bytte hører til i Marked-kategorien.
- Zeekr Garage er ikke part i handler mellem ejere - aftal selv det praktiske, og vær forsigtig.

## Moderering
- Moderatorerne kan rette, låse eller fjerne indhold, der bryder reglerne.
- Har du set noget, der ikke hører hjemme? Skriv til en moderator.

Tak fordi du er med til at holde en god stemning. God snak!$regler$, '\s+', ' ', 'g'));

-- 4) Forside-beskeden (P62, site_announcements): den nuværende velkomst-tekst.
--    Andre beskeder får norsk i Værkstedet (tomt felt = dansk).
with fb(da, nb) as (
  values
    ('Velkommen i garagen! 🚗 Ny her? Sig hej i Præsentér dig på forummet - fortæl hvilken Zeekr du kører.', 'Velkommen til garasjen! 🚗 Ny her? Si hei i Presenter deg på forumet - fortell hvilken Zeekr du kjører.')
)
update public.site_announcements a
   set oversaettelser = a.oversaettelser
       || jsonb_build_object('nb', jsonb_build_object('message', fb.nb))
  from fb
 where btrim(regexp_replace(a.message, '\s+', ' ', 'g')) = fb.da
   and not coalesce(a.oversaettelser -> 'nb' ? 'message', false);

-- 5) Link-grupper (titel) og links (navn + tekst-kilde).
with t(da, nb) as (
  values
    ('Officielt fra Zeekr', 'Offisielt fra Zeekr'),
    ('Specs & test', 'Spesifikasjoner & tester'),
    ('Køb, pris & leasing', 'Kjøp, pris & leasing'),
    ('Tilbehør & dele', 'Tilbehør & deler'),
    ('Praktisk & fællesskab', 'Praktisk & fellesskap')
)
update public.link_groups lg
   set oversaettelser = lg.oversaettelser
       || jsonb_build_object('nb', jsonb_build_object('titel', t.nb))
  from t
 where lg.titel = t.da
   and not coalesce(lg.oversaettelser -> 'nb' ? 'titel', false);

with n(da, nb) as (
  values
    ('Officiel modelside', 'Offisiell modellside'),
    ('Connected Services', 'Connected Services'),
    ('Brugermanualer & kontakt', 'Instruksjonsbøker & kontakt'),
    ('Tekniske detaljer', 'Tekniske detaljer'),
    ('Anmeldelse & test', 'Anmeldelse & test'),
    ('Test & anmeldelse', 'Test & anmeldelse'),
    ('Pris & info', 'Pris & info'),
    ('Erhverv & leasing', 'Bedrift & leasing'),
    ('Privatleasing', 'Privatleasing'),
    ('Nye biler', 'Nye biler'),
    ('Biler på markedet', 'Biler til salgs'),
    ('Eftermarkedsudstyr', 'Ettermarkedsutstyr'),
    ('Eftermarkedsudstyr (globalt)', 'Ettermarkedsutstyr (globalt)'),
    ('Fælge & dæk', 'Felger & dekk'),
    ('Vinduesviskere', 'Vindusviskere'),
    ('Bilmåtter & bagagerumsmåtter', 'Bilmatter & bagasjeromsmatter'),
    ('Fragt- & biltracking', 'Frakt- & bilsporing'),
    ('Fællesskab & erfaringer', 'Fellesskap & erfaringer')
),
k(da, nb) as (
  values
    ('zeekr.eu · alle modeller', 'zeekr.eu · alle modeller'),
    ('Facebook-gruppe', 'Facebook-gruppe'),
    ('Rul ned til "Lær bilen at kende" og vælg din bil', 'Rull ned til "Lær bilen at kende" og velg bilen din (norsk finnes)')
)
update public.links l
   set oversaettelser = l.oversaettelser
       || jsonb_build_object('nb',
            jsonb_strip_nulls(jsonb_build_object('navn', n.nb, 'kilde', k.nb))
            || case when jsonb_typeof(l.oversaettelser -> 'nb') = 'object' then l.oversaettelser -> 'nb' else '{}'::jsonb end)
  from public.links l2
  left join n on n.da = l2.navn
  left join k on k.da = l2.kilde
 where l.id = l2.id
   and ((n.nb is not null and not coalesce(l.oversaettelser -> 'nb' ? 'navn', false))
     or (k.nb is not null and not coalesce(l.oversaettelser -> 'nb' ? 'kilde', false)));
