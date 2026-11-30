-- Svensk gennemlæsning af DB-indhold (30-11-2026): forum-kategoriernes svenske
-- navne/beskrivelser + forum-reglernes svenske tekst. Torben godkendte Claudes
-- forslag uden rettelser. Kun det SVENSKE ændres; dansk + engelsk er urørt.
-- Idempotent: hver rettelse rammer kun, hvis den gamle tekst stadig står der.
-- P32-audit (zz_audit) er slået TIL, så alt kan fortrydes i Audit.

-- 1) Standard-beskrivelsen for NYE model-fora: "snack" -> "prat".

create or replace function public.forum_kategori_oversaettelser_trg()
returns trigger
language plpgsql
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
       and (c.oversaettelser -> 'sv' ? 'group_label' or c.oversaettelser -> 'en' ? 'group_label')
     order by c.display_order, c.id
     limit 1;
    foreach s in array array['sv', 'en'] loop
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

  -- Model-fora med standard-beskrivelsen faar den paa sv/en (hvis ikke skrevet).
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
  end if;

  new.oversaettelser := public.rens_oversaettelser_maks(ov, array['name', 'description', 'group_label'], 1000);
  return new;
end;
$$;


-- 2) Kategori-navne (sv).
update public.forum_categories set oversaettelser = jsonb_set(oversaettelser, '{sv,name}', to_jsonb('Forumregler'::text))
 where oversaettelser -> 'sv' ->> 'name' = 'Community-regler';
update public.forum_categories set oversaettelser = jsonb_set(oversaettelser, '{sv,name}', to_jsonb('Intryck & långtidstester'::text))
 where oversaettelser -> 'sv' ->> 'name' = 'Recensioner & långtidstester';
update public.forum_categories set oversaettelser = jsonb_set(oversaettelser, '{sv,name}', to_jsonb('Bilder & video'::text))
 where oversaettelser -> 'sv' ->> 'name' = 'Bilder & videor';
update public.forum_categories set oversaettelser = jsonb_set(oversaettelser, '{sv,name}', to_jsonb('Däck, fälgar & chassi'::text))
 where oversaettelser -> 'sv' ->> 'name' = 'Däck, fälgar & underrede';
update public.forum_categories set oversaettelser = jsonb_set(oversaettelser, '{sv,name}', to_jsonb('Träffar, bilturer & evenemang'::text))
 where oversaettelser -> 'sv' ->> 'name' = 'Träffar, turer & evenemang';

-- 3) Kategori-beskrivelser (sv) - erstatning af den gamle formulering.
update public.forum_categories set oversaettelser = jsonb_set(oversaettelser, '{sv,description}',
         to_jsonb(replace(oversaettelser -> 'sv' ->> 'description', 'Så håller vi en god, konstruktiv ton. Läs innan du skriver.', 'Så här håller vi en god, konstruktiv ton. Läs innan du skriver.')))
 where strpos(oversaettelser -> 'sv' ->> 'description', 'Så håller vi en god, konstruktiv ton. Läs innan du skriver.') > 0;
update public.forum_categories set oversaettelser = jsonb_set(oversaettelser, '{sv,description}',
         to_jsonb(replace(oversaettelser -> 'sv' ->> 'description', 'Tvätt, vax, coating, lackvård och att hålla bilen fin.', 'Tvätt, vax, coating, lackvård och att hålla bilen snygg.')))
 where strpos(oversaettelser -> 'sv' ->> 'description', 'Tvätt, vax, coating, lackvård och att hålla bilen fin.') > 0;
update public.forum_categories set oversaettelser = jsonb_set(oversaettelser, '{sv,description}',
         to_jsonb(replace(oversaettelser -> 'sv' ->> 'description', 'Mattor, takräcken, folie, originaldelar och eftermarknad.', 'Mattor, takräcken, folie, originaldelar och eftermarknadsdelar.')))
 where strpos(oversaettelser -> 'sv' ->> 'description', 'Mattor, takräcken, folie, originaldelar och eftermarknad.') > 0;
update public.forum_categories set oversaettelser = jsonb_set(oversaettelser, '{sv,description}',
         to_jsonb(replace(oversaettelser -> 'sv' ->> 'description', 'Sommar/vinter, dimensioner, fälgar, fjädring och allt som rullar.', 'Sommar- och vinterdäck, dimensioner, fälgar, fjädring och allt som rullar.')))
 where strpos(oversaettelser -> 'sv' ->> 'description', 'Sommar/vinter, dimensioner, fälgar, fjädring och allt som rullar.') > 0;
update public.forum_categories set oversaettelser = jsonb_set(oversaettelser, '{sv,description}',
         to_jsonb(replace(oversaettelser -> 'sv' ->> 'description', 'Gör-det-själv-guider, tips och svar på frågorna som återkommer.', 'Gör-det-själv-guider, tips och svar på vanliga frågor.')))
 where strpos(oversaettelser -> 'sv' ->> 'description', 'Gör-det-själv-guider, tips och svar på frågorna som återkommer.') > 0;
update public.forum_categories set oversaettelser = jsonb_set(oversaettelser, '{sv,description}',
         to_jsonb(replace(oversaettelser -> 'sv' ->> 'description', 'Platsen där vi kommer överens om att ses: föreslå en tur,', 'Här bestämmer vi när och var vi ses: föreslå en biltur,')))
 where strpos(oversaettelser -> 'sv' ->> 'description', 'Platsen där vi kommer överens om att ses: föreslå en tur,') > 0;
update public.forum_categories set oversaettelser = jsonb_set(oversaettelser, '{sv,description}',
         to_jsonb(replace(oversaettelser -> 'sv' ->> 'description', 'Privat, inte företag.', 'Endast privatpersoner, inga företag.')))
 where strpos(oversaettelser -> 'sv' ->> 'description', 'Privat, inte företag.') > 0;
update public.forum_categories set oversaettelser = jsonb_set(oversaettelser, '{sv,description}',
         to_jsonb(replace(oversaettelser -> 'sv' ->> 'description', 'Bara admin skapar inlägg; alla är välkomna i kommentarerna.', 'Bara admin startar trådar; alla är välkomna att svara.')))
 where strpos(oversaettelser -> 'sv' ->> 'description', 'Bara admin skapar inlägg; alla är välkomna i kommentarerna.') > 0;
update public.forum_categories set oversaettelser = jsonb_set(oversaettelser, '{sv,description}',
         to_jsonb(replace(oversaettelser -> 'sv' ->> 'description', ' - snack, frågor och erfarenheter.', ' - prat, frågor och erfarenheter.')))
 where strpos(oversaettelser -> 'sv' ->> 'description', ' - snack, frågor och erfarenheter.') > 0;

-- 4) Forum-reglerne (sv).
update public.forum_rules set oversaettelser = jsonb_set(oversaettelser, '{sv,content}',
         to_jsonb(replace(oversaettelser -> 'sv' ->> 'content', 'Vill du se din bil bli bättre, så hjälp oss', 'Vill du att din bil ska bli bättre, så hjälp oss')))
 where id = 1 and strpos(oversaettelser -> 'sv' ->> 'content', 'Vill du se din bil bli bättre, så hjälp oss') > 0;
update public.forum_rules set oversaettelser = jsonb_set(oversaettelser, '{sv,content}',
         to_jsonb(replace(oversaettelser -> 'sv' ->> 'content', '## Håll trådarna skarpa', '## Håll trådarna fokuserade')))
 where id = 1 and strpos(oversaettelser -> 'sv' ->> 'content', '## Håll trådarna skarpa') > 0;
update public.forum_rules set oversaettelser = jsonb_set(oversaettelser, '{sv,content}',
         to_jsonb(replace(oversaettelser -> 'sv' ->> 'content', 'Sök först - kanske är din tråd redan igång.', 'Sök först - det kanske redan finns en tråd om det.')))
 where id = 1 and strpos(oversaettelser -> 'sv' ->> 'content', 'Sök först - kanske är din tråd redan igång.') > 0;
update public.forum_rules set oversaettelser = jsonb_set(oversaettelser, '{sv,content}',
         to_jsonb(replace(oversaettelser -> 'sv' ->> 'content', 'Har du hittat ett riktigt fel? Skapa det under Feedback', 'Har du hittat ett riktigt fel? Rapportera det under Feedback')))
 where id = 1 and strpos(oversaettelser -> 'sv' ->> 'content', 'Har du hittat ett riktigt fel? Skapa det under Feedback') > 0;
update public.forum_rules set oversaettelser = jsonb_set(oversaettelser, '{sv,content}',
         to_jsonb(replace(oversaettelser -> 'sv' ->> 'content', 'men akta dig för registreringsskyltar', 'men var försiktig med registreringsskyltar')))
 where id = 1 and strpos(oversaettelser -> 'sv' ->> 'content', 'men akta dig för registreringsskyltar') > 0;

-- 5) Kontrol (kør efter migrationen): forventet gamle_tilbage = 0, nye_navne = 5,
--    nye_beskrivelser = 8 + antal model-fora (6 i dag) = 14, regler_rettet = true.
--    select
--      (select count(*) from public.forum_categories
--        where oversaettelser -> 'sv' ->> 'name' in ('Community-regler','Recensioner & långtidstester','Bilder & videor','Däck, fälgar & underrede','Träffar, turer & evenemang')
--           or oversaettelser -> 'sv' ->> 'description' ~ '( - snack, |Platsen där|Privat, inte företag|skapar inlägg|frågorna som återkommer|Sommar/vinter,|och eftermarknad\.|bilen fin\.|^Så håller)')
--      + (select count(*) from public.forum_rules
--          where oversaettelser -> 'sv' ->> 'content' ~ '(skarpa|akta dig|Skapa det|kanske är din|se din bil bli)') as gamle_tilbage,
--      (select count(*) from public.forum_categories
--        where oversaettelser -> 'sv' ->> 'name' in ('Forumregler','Intryck & långtidstester','Bilder & video','Däck, fälgar & chassi','Träffar, bilturer & evenemang')) as nye_navne,
--      (select count(*) from public.forum_categories
--        where oversaettelser -> 'sv' ->> 'description' ~ '( - prat, |Här bestämmer vi|Endast privatpersoner|startar trådar|vanliga frågor|Sommar- och vinterdäck|eftermarknadsdelar|bilen snygg|^Så här håller)') as nye_beskrivelser,
--      (select oversaettelser -> 'sv' ->> 'content' ~ 'fokuserade' from public.forum_rules where id = 1) as regler_rettet;
