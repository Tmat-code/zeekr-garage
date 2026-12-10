// ADMIN-manualen (admin + superadmin-laget). Forbliver DANSK (admin-kun =
// dansk, design valg 2). Udskilt fra ManualVisning i U6: moderator-manualen
// ligger nu som data i Værksted-ordbogen (lib/i18n/vaerksted/*.ts, da/sv/en)
// og renderes af ManualVisning; denne fil står bevidst uden for U6-scanneren.
//
// Skrevet ud fra den faktiske admin-kode (app/admin/* + components/admin/* +
// lib/admin.ts). Holdes i sync med features: retter du en flade, så ret den
// tilhørende sektion her OG i moderator-manualen (ordbogen) hvis fladen er
// moderator-synlig.

import type { ReactNode } from 'react';

// --- Små præsentations-byggeklodser ---

function Kort({
  ikon,
  titel,
  kunAdmin,
  kunSuperadmin,
  children,
}: {
  ikon: string;
  titel: string;
  kunAdmin?: boolean;
  kunSuperadmin?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-grafit-200 bg-flade p-5 sm:p-6">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span aria-hidden className="text-lg">
          {ikon}
        </span>
        <h3 className="text-lg font-semibold text-grafit-900">{titel}</h3>
        {kunSuperadmin && <span className="chip bg-grafit-900 text-white fast-palet">kun dig (superadmin)</span>}
        {kunAdmin && <span className="chip bg-kobber-100 text-kobber-800">kun admin</span>}
      </div>
      <div className="space-y-3 text-sm leading-relaxed text-grafit-700">{children}</div>
    </section>
  );
}

// Overskrift til en gruppe handlinger.
function Afsnit({ titel }: { titel: string }) {
  return (
    <h4 className="mt-1 text-xs font-semibold uppercase tracking-wide text-grafit-400">{titel}</h4>
  );
}

function Liste({ children }: { children: ReactNode }) {
  return <ul className="space-y-1.5 pl-5 [list-style:disc] marker:text-kobber-500">{children}</ul>;
}

function Punkt({ navn, children }: { navn?: string; children: ReactNode }) {
  return (
    <li>
      {navn && <span className="font-medium text-grafit-900">{navn}: </span>}
      {children}
    </li>
  );
}

// Inline "kun admin"-handling - vises kun i admin-visningen.
function AdminPunkt({ navn, children }: { navn?: string; children: ReactNode }) {
  return (
    <li>
      {navn && <span className="font-medium text-grafit-900">{navn} </span>}
      <span className="mr-1 align-middle text-[11px] font-semibold uppercase tracking-wide text-kobber-700">
        [kun admin]
      </span>
      {children}
    </li>
  );
}

// Scenarie-liste: fra "det sker" til "hvor + hvad".
function SituationListe({ children }: { children: ReactNode }) {
  return (
    <ul className="divide-y divide-grafit-100 overflow-hidden rounded-xl border border-grafit-200">
      {children}
    </ul>
  );
}

function Situation({ naar, children }: { naar: string; children: ReactNode }) {
  return (
    <li className="px-3 py-2.5">
      <p className="font-medium text-grafit-900">{naar}</p>
      <p className="mt-0.5 text-grafit-700">{children}</p>
    </li>
  );
}

// --- Selve admin-manualen (admin er altid sand her; moderator-manualen bor i
// Værksted-ordbogen og renderes af ManualVisning). ---

function ManualIndhold({ admin, superadmin }: { admin: boolean; superadmin: boolean }) {
  return (
    <div className="space-y-5">
      {/* Hvad er Zeekr Garage */}
      <Kort ikon="🚗" titel="Hvad er Zeekr Garage">
        <p>
          Zeekr Garage er et uafhængigt, uofficielt community for Zeekr-ejere i Norden. Sitet har to
          halvdele: <span className="font-medium text-grafit-900">feedback-boardet</span>, hvor
          ejere melder fejl og ønsker ind, og andre trykker &quot;mig med&quot; for at lægge en
          stemme på (en <em>melding</em>), og <span className="font-medium text-grafit-900">forummet</span>
          , hvor man snakker (tråde og svar).
        </p>
        <p>
          Pointen med det hele: de bedste, mest bekræftede meldinger samles i en{' '}
          <span className="font-medium text-grafit-900">rapport til Zeekr</span> - professionel,
          struktureret ejer-feedback. Jo renere og mere civilt board og forum, jo stærkere står den
          rapport. Det er dét, moderering tjener - ikke at patruljere, men at holde signalet skarpt.
        </p>
        <p>
          <span className="font-medium text-grafit-900">Værkstedet</span> (her) er bagscenen, hvor
          det arbejde foregår.
        </p>
        <Liste>
          <Punkt navn="Hvor forum-rapporterne kommer fra">
            Brugerne trykker ⚑ ude på selve forummet; det markerede indhold lander i rapport-køen
            øverst på Forum-fanen. (Forveksl ikke de to slags &quot;rapport&quot;: en{' '}
            <em>forum-rapport</em> er en anmeldelse fra en bruger - <em>rapporten til Zeekr</em> er
            den samlede feedback, du sender videre.)
          </Punkt>
        </Liste>
      </Kort>

      {/* Sådan hænger det sammen */}
      <Kort ikon="🧭" titel="Sådan hænger Værkstedet sammen">
            <p>
              Værkstedet er bagscenen til Zeekr Garage - her modererer vi forummet og feedback-
              meldingerne, kuraterer links og OTA-historik, samler rapporten til Zeekr og holder
              styr på brugerne.
            </p>
            <p>
              Der er to roller.{' '}
              <span className="font-medium text-grafit-900">Moderator</span> klarer det daglige:
              rapporter, tråde og indlæg, anmeldte beskeder, feedback-meldinger og advarsler/
              suspensioner.{' '}
              <span className="font-medium text-grafit-900">Admin</span> kan alt det samme
              plus strukturen bagved: links, OTA, modeller, den officielle Zeekr-rapport,
              oprydning, videoerne og forside-beskeden - derfor ser du alt herunder. Hvem der er moderator
              eller admin styres af superadmin.
            </p>
        {superadmin && (
          <p>
            Som <span className="font-medium text-grafit-900">superadmin</span> (dig alene) styrer du
            desuden hvem der er moderator eller admin (rolle-styringen i Adgange er kun din), og du
            har <span className="font-medium text-grafit-900">Audit</span>-fanen: et fuldt spor over
            hvad stab har ændret, med mulighed for at fortryde en sikker delmængde.
          </p>
        )}
        <Liste>
          <Punkt navn="Navigation">
            Fane-rækken øverst følger fladerne:{' '}
            {superadmin
              ? 'Overblik, Feedback, Rapport, Forum, Links, OTA, Anmeldelser, Kontakt, Aktivitet, Adgange, Audit, Manual'
              : 'Overblik, Feedback, Rapport, Forum, Links, OTA, Anmeldelser, Kontakt, Aktivitet, Adgange, Manual'}
            . Forum-fanen får et lille kobber-tal, når der er åbne rapporter, og Feedback-fanen,
            når ejerne har svaret efter en OTA.
          </Punkt>
          <Punkt navn="Grundregel">
            Hver handling, der rammer en bruger - fjern med grund, advarsel, suspension - sender
            personen en officiel besked med grunden (under klokken - og på telefonen, hvis personen
            har slået det til) og lander i moderations-loggen. Ingen stumme fjernelser.
          </Punkt>
          <Punkt navn="Beskeder til dig">
            Nye forum-rapporter og nye henvendelser via Kontakt giver dig en klokke-besked. Vil du
            også have dem på telefonen, så slå det til under Min garage → Beskeder → Notifikationer
            på telefonen.
          </Punkt>
          <Punkt navn="Grunde">
            De faste grunde er Dublet, Tone / personangreb, Off-topic, Spam og Andet. Du kan altid
            uddybe i fritekst-feltet.
          </Punkt>
          <Punkt navn="Sprog">
            Admin-manualen og editorerne (kategorier, regler, links, OTA, forside-besked, rapport) er
            på dansk. Kategorier, regler, links og forside-beskeden har felter til svensk, engelsk og norsk
            - står de tomme, vises den danske tekst, og &quot;🌐 mangler sv/en/nb&quot; viser hvor.
            OTA-noterne maskinoversættes. Resten af Værkstedet og moderator-manualen følger
            brugerens sprog.
          </Punkt>
        </Liste>
      </Kort>

      {/* Typiske situationer */}
      <Kort ikon="🧰" titel="Typiske situationer - sådan gør du">
        <p>
          Fra &quot;det sker&quot; til &quot;hvor + hvad&quot;. Mangler du detaljerne, står de under
          den enkelte flade længere nede.
        </p>
        <SituationListe>
          <Situation naar="Et indlæg eller en tråd er grimt eller et personangreb">
            Er det allerede anmeldt: Forum-fanen → rapport-køen øverst → 🗑 Fjern med grund (eller 🛡
            Advar forfatteren). Ellers: Forum-moderering → søg tråden/indlægget frem → 🗑 Fjern med
            grund. Forfatteren får automatisk en besked.
          </Situation>
          <Situation naar="En bruger spammer eller bliver ved">
            Adgange → find brugeren → 🛡 Advar først; fortsætter det, ⏸ Suspendér (vælg antal dage).
          </Situation>
          <Situation naar="To tråde om samme fejl (dublet)">
            Forum-moderering → Fjern den ene med grund = Dublet, og skriv linket til originalen i
            uddyb-feltet.
          </Situation>
          <Situation naar="En privat besked er anmeldt">
            Anmeldelser-fanen → læs den → ✓ Markér håndteret, eller 🗑 Slet besked hvis den bryder
            reglerne.
          </Situation>
          <Situation naar="En melding er klassificeret forkert eller skal strammes op">
            Feedback-fanen → ret Status/Alvor/Kategori/Sprog på rækken, eller ✏️ Redigér titel og
            beskrivelse under ⋯-menuen.
          </Situation>
          <Situation naar="Zeekr har rettet en fejl i en opdatering">
            Feedback-fanen → find meldingen → ✓ Markér løst → Løst i OTA. Melder mange ejere
            &quot;Rettet for mig&quot;, står meldingen også under &quot;Efter OTA&quot; øverst med
            en knap til det.
          </Situation>
          <Situation naar="Samme fejl er meldt to gange (fx på dansk og svensk)">
            Feedback-fanen → ⋯ på den nyeste/mindste → 🔗 Læg sammen med... → vælg originalen. Så
            samles stemmerne på én melding over for Zeekr.
          </Situation>
          <Situation naar="En ejer har skrevet til staben via Kontakt">
            Kontakt-fanen → læs henvendelsen, svar evt. via mail-linket → ✓ Markér behandlet.
          </Situation>
          <Situation naar="En tråd i et modelforum ligger i det forkerte emne">
            Åbn tråden → 🔧 Moderering → vælg det rigtige emne → Flyt.
          </Situation>
          <Situation naar="Du vil fortælle brugerne om noget nyt">
            Forummet → Nyt fra admin → opret tråden → 📌 Fastgør. En fastgjort tråd i Nyt fra admin
            står øverst på forsiden under &quot;Nyeste i forummet&quot; de første 7 dage efter
            oprettelsen (på mobil højst 2) og falder derefter ud af sig selv. Er det vigtigt: sæt
            flueben ved &quot;Vis som meddelelse øverst på siden&quot; og vælg en periode - så ser alle
            indloggede en smal linje øverst på alle sider, til de har åbnet tråden eller lukket linjen.
            Der sendes intet (ingen klokke, mail eller besked på telefonen), og to meddelelser kan ikke
            ligge i samme periode. Ret eller stop den på selve tråden (fjern fluebenet → Gem = væk for
            alle). Vil du se den først: vælg &quot;Prøve - kun Testbruger ser linjen&quot; (kun superadmin;
            kræver <code>MEDDELELSE_PROEVE_BRUGER</code> = Testbrugers id i Coolify). Til en kort besked
            øverst på forsiden i en bestemt periode: brug i stedet Forside-besked (Overblik-fanen).
          </Situation>
          <Situation naar="En bruger får ikke beskeder på telefonen">
            Bed dem gå til Min garage → Beskeder → Notifikationer på telefonen → slå kontakten til →
            Tillad → Send test-besked. På iPhone virker det kun fra ikonet på hjemmeskærmen - ikonet
            har sit eget login, og det kræver iOS 16.4 eller nyere. Den fastgjorte guide i Nyt fra
            admin viser trinene. Kommer test-beskeden ikke, se kortet &quot;Beskeder på
            telefonen&quot;.
          </Situation>
          <Situation naar="En bruger vil ikke have beskeder om en bestemt tråd eller melding">
            Linjen på selve tråden eller meldingen slår det fra (og til igen). Det gælder både klokken
            og telefonen. I en tråd kommer svar direkte til personen stadig igennem.
          </Situation>
          <Situation naar="En bruger er stadig logget ind et sted, de ikke kan komme til (fx en solgt telefon)">
            Min garage → Konto → Log ud overalt logger dem ud på alle enheder og stopper beskederne på
            telefonen. Log ud i menuen gælder kun den enhed, man står på.
          </Situation>
          {admin && (
            <>
              <Situation naar="Du skal sende rapporten til Zeekr">
                Rapport-fanen → vælg udsnit (antal, indhold, sprog) → Forhåndsvis først → 📮 Dan
                Zeekr-rapport (markerer udsnittet som sendt).
              </Situation>
              <Situation naar="Der er kommet en ny OTA/software-opdatering">
                OTA-fanen → vælg model(ler), version + dato, og indsæt changeloggen (én linje bliver
                ét punkt). Versionen skrives fx OS 3.0.5, OS 2.2a eller OTA 5 - formularen viser
                hvordan den gemmes. Åbne fejl på modellen får så selv spørgsmålet "Stadig der /
                Rettet for mig", og svarene ses på Feedback-fanen under "Efter OTA".
              </Situation>
              <Situation naar="OTA-noten siger, at en meldt fejl er rettet">
                OTA-fanen → 🔗 Koble til fejl på opslaget → vælg note-linjen → søg fejlen frem →
                Vælg. Meldingen får mærket &quot;Zeekr siger, at OS 3.0.3 retter denne fejl&quot;, og
                ejerne svarer &quot;Stadig der / Rettet for mig&quot;. Siger de fleste nej, står den
                under &quot;Zeekr siger rettet, ejerne siger nej&quot; på Feedback-fanen og i
                rapporten. Status på meldingen ændres aldrig af koblingen.
              </Situation>
              <Situation naar="Et nyt link skal på links-siden">
                Links-fanen → opret linket i den rigtige gruppe (evt. med model-tag).
              </Situation>
              <Situation naar="En ny Zeekr-model skal oprettes">
                Forum-fanen → Tilføj model - den får automatisk sit eget forum under Modellerne.
              </Situation>
              <Situation naar="En bruger skal fjernes helt">
                Brugeren kan selv slette sin konto under Min garage (Forlad garagen). Skal du gøre
                det for dem: Adgange → 👤 Anonymisér - samme oprydning, men med sanktion og navn i
                loggen. Indholdet bliver stående uden navn (QA-signalet). Der er bevidst ingen
                hard-delete.
              </Situation>
            </>
          )}
          {superadmin && (
            <>
              <Situation naar="En ny moderator eller admin skal have adgang">
                Adgange → Giv adgang (email + rolle), eller Søg brugere → sæt rollen direkte. Kun du
                som superadmin kan det.
              </Situation>
              <Situation naar="Du vil se hvad en moderator eller admin har ændret - eller fortryde det">
                Audit → Pr. person → vælg personen → se deres spor. Felt-ændringer kan rulles tilbage
                med ↩ Fortryd (så længe rækken er urørt siden).
              </Situation>
            </>
          )}
        </SituationListe>
      </Kort>

      {/* Overblik */}
      <Kort ikon="📊" titel="Overblik (forsiden)">
        <p>
          Landingssiden i Værkstedet. Tal-tiles for Feedback (meldinger, bekræftelser, åbne, løst i
          OTA) og Forum (kategorier, tråde, indlæg), plus et genvejs-gitter til alle fladerne.
          Bekræftelser tæller også stemmerne fra bugherrer.dk med - &quot;heraf N på Zeekr
          Garage&quot; er garagens egne. Rent overblik - du handler ikke her.
        </p>
        {admin && (
          <>
            <Afsnit titel="Forside-besked" />
            <Liste>
              <AdminPunkt navn="Forside-besked">
                Nederst kan du lægge beskeder ind til toppen af forsiden - også på forhånd. Tryk{' '}
                <em>+ Ny besked</em>, skriv teksten og vælg start og evt. slut (dansk tid). Forsiden
                skifter selv til tiden. Der vises kun én ad gangen: den der startede senest. En
                besked uden slut kører, til du trykker <em>Stop nu</em>, og kommer frem igen, når en
                nyere besked slutter. Listen viser <em>Vises nu</em>, <em>Kommende</em> og{' '}
                <em>Udløbne</em>, hver med <em>Ret</em> og <em>Slet</em>. Teksten har felter til
                svensk, engelsk og norsk - står de tomme, ser alle den danske.
              </AdminPunkt>
            </Liste>
          </>
        )}
      </Kort>

      {/* Feedback */}
      <Kort ikon="🗒️" titel="Feedback - meldinger">
        <p>
          Alle ejernes meldinger, sorteret med flest stemmer øverst. Hver række viser stemmetal,
          titel, type (fejl eller ønske), model og evt. software-version, og et link til
          kommentarerne, hvis der er nogen.
        </p>
        <Afsnit titel="Sådan gør du" />
        <Liste>
          <Punkt navn="Klassificér">
            De fire dropdowns sætter Status, Alvor, Kategori og Sprog (meldingens originalsprog -
            ret det, hvis den automatiske genkendelse ramte forkert). Det gemmer med det samme.
            Norske meldinger står som Dansk med vilje - rapporten til Zeekr findes kun på dansk,
            svensk og engelsk, og norsk ligger tættest på dansk. Rykker status frem (fx fra
            Bekræftet til Sendt til Zeekr) eller sættes til Afklaret, får melderen, dem der har
            kommenteret og dem med &quot;mig med&quot; en klokke-besked - et skift tilbage giver
            ingen besked.
          </Punkt>
          <Punkt navn="Markér løst">
            Tryk <em>✓ Markér løst</em> og vælg enten <em>Løst i OTA</em> (Zeekr har rettet det i
            en opdatering) eller <em>💬 Afklaret</em> (afsluttet uden et OTA-fix, fx en misforstået
            melding).
          </Punkt>
          <Punkt navn="Redigér">
            Under ⋯-menuen: ret titel og beskrivelse (fx stramme en melding op før rapporten).
          </Punkt>
          <Punkt navn="Slet">
            Under ⋯-menuen, med en bekræftelse. Sletningen er uoprettelig og fjerner også meldingens
            billeder.
          </Punkt>
          <Punkt navn="Læg sammen">
            Under ⋯-menuen på DUBLETTEN: søg originalen frem (også på svensk/engelsk titel) og
            bekræft. Stemmer flyttes med én pr. bil, kommentarer, billeder og OTA-svar flyttes, og
            dubletten skjules overalt. Den står under <em>Sammenlagte dubletter</em>, hvor{' '}
            <em>↩ Fortryd</em> lægger alt tilbage. En importeret bugherrer-melding kan ikke være
            dubletten før cutover.
          </Punkt>
        </Liste>
        <Afsnit titel="Efter OTA (øverst på fanen)" />
        <p>
          Når der lægges en nyere OTA ind for en model, spørger åbne fejl selv ejerne &quot;Stadig
          der / Rettet for mig&quot;. Svarene samles i tre lister: <em>Mange melder rettet</em>{' '}
          (med en knap til Løst i OTA), <em>Stadig der</em> (kandidater til næste rapport) og
          versioner ejerne har meldt, som ikke står på OTA-siden endnu. Tallet på Feedback-fanen er
          antallet på listerne. Svarene tæller ikke som &quot;mig med&quot;.
        </p>
        <p>
          Over de tre lister står <em>Zeekr siger rettet, ejerne siger nej</em>: fejl, der er koblet
          til en linje i en OTA-note (OTA-fanen, kun admin), med note-linjen og ejernes tal på netop
          den version. <em>Ejerne siger nej</em> = mindst 3 svar og flere &quot;stadig der&quot; end
          &quot;rettet&quot; - så kommer fejlen også med i rapporten. Under 3 svar står der{' '}
          <em>for få svar endnu</em>. Koblinger, hvor ejerne ikke siger nej, ligger foldet sammen
          nederst. Listen har ingen knapper og ændrer aldrig status.
        </p>
        <p className="text-grafit-500">
          Fanen viser også &quot;Seneste feedback-aktivitet&quot; (nye meldinger og bekræftelser).
        </p>
        {admin && (
          <>
            <Afsnit titel="Oprydning og videoer (nederst på fanen)" />
            <Liste>
              <AdminPunkt navn="Oprydning - stemmer">
                Fjern &quot;mig med&quot;-stemmer fra før en dato, fx test-klik fra før lanceringen.
                Vælg dato, tryk <em>Vis antal</em>, og tryk så <em>Fjern N stemmer</em>. Kan ikke
                fortrydes.
              </AdminPunkt>
              <AdminPunkt navn="Forældreløse billed-filer">
                Rydder billed-filer uden reference (fortrudte uploads, rester fra slettede
                meldinger) i forum-, meld-, avatar- og besked-bucketen. Filer under et døgn gamle
                spares. Tryk <em>Vis antal</em>, så <em>Ryd N filer</em>. Kan ikke fortrydes. Kører
                også automatisk hver nat ca. kl. 04 (video-arbejderen) - finder den mere end 50 filer,
                sletter den intet og skriver &quot;STOPPET&quot; ved knappen. Status for sidste kørsel
                står ved knappen.
              </AdminPunkt>
              <AdminPunkt navn="Videoer i forummet">
                Viser hvor meget forummets videoer fylder i Cloudflare R2 i forhold til loftet (8
                GB), og hvor mange der står i kø eller er fejlet. Når loftet er nået, tager siden
                ikke imod flere videoer. En video slettes i R2, når den fjernes under ✏️ Ret, eller
                når indlægget slettes helt. Fjernes et indlæg med grund, skjules videoen bare med det.
                Melder en ejer, at en video ikke kom med: Coolify -&gt; zeekr-garage -&gt; Logs, søg
                efter <span className="font-mono text-grafit-600">[video]</span> - linjen viser, om uploaden nåede frem, og om den blev koblet
                til indlægget.
              </AdminPunkt>
            </Liste>
          </>
        )}
      </Kort>

      {/* Forum */}
      <Kort ikon="💬" titel="Forum - rapport-køen">
        <p>
          Øverst på Forum-fanen: indhold som brugere (eller senere AI) har markeret. Hvert kort
          viser om det er en tråd eller et indlæg, grunden, hvem der rapporterede, forfatteren og et
          uddrag.
        </p>
        <Afsnit titel="Tre valg pr. rapport" />
        <Liste>
          <Punkt navn="🗑 Fjern tråd/indlæg">
            Vælg en grund (forvalgt til rapportens egen) + evt. uddyb, og tryk{' '}
            <em>Fjern + giv besked</em>. Fjerner indholdet, giver forfatteren besked og markerer
            rapporten håndteret i ét hug.
          </Punkt>
          <Punkt navn="🛡 Advar forfatter">
            Grund + uddyb + <em>Send advarsel</em>. Sender en officiel besked uden at fjerne
            indholdet.
          </Punkt>
          <Punkt navn="Afvis rapport">
            Lukker rapporten uden handling - fx hvis den er grundløs.
          </Punkt>
        </Liste>
        <p className="text-grafit-500">
          En handling henter køen forfra, så det håndterede punkt falder ud. &quot;Vis flere&quot;
          henter næste side.
        </p>
      </Kort>

      <Kort ikon="💬" titel="Forum - moderering af tråde og indlæg">
        <p>
          To kolonner - Tråde og Indlæg. Søg i titel eller forfatter, eller slå{' '}
          <em>⚑ Kræver opmærksomhed</em> til (tråde/indlæg med en åben rapport, eller skrevet af en
          bruger der er spærret lige nu). &quot;Vis flere&quot; henter næste 25. Handlingerne slår
          igennem på forummet med det samme.
        </p>
        <Afsnit titel="Tråde" />
        <Liste>
          <Punkt navn="📌 Fastgør / Fjern fastgør">
            Sætter tråden øverst i sin kategori. 📌 ved titlen = allerede fastgjort. En fastgjort tråd
            i Nyt fra admin står desuden øverst på forsiden de første 7 dage.
          </Punkt>
          <Punkt navn="🔒 Lås / Lås op">
            Låser for nye svar. 🔒 ved titlen = allerede låst.
          </Punkt>
          <Punkt navn="🗑 Fjern tråd">Med grund + besked til forfatteren.</Punkt>
        </Liste>
        <Afsnit titel="Indlæg" />
        <Liste>
          <Punkt navn="🗑 Fjern">
            Med grund + besked. Åbnings-indlægget kan ikke fjernes for sig - brug &quot;Fjern
            tråd&quot; i tråd-kolonnen.
          </Punkt>
        </Liste>
        <p className="text-grafit-500">
          Forum-fanen har også &quot;Seneste forum-aktivitet&quot; (nye tråde og svar) - et rent
          overblik, ingen handlinger.
        </p>
      </Kort>

      <Kort ikon="🧵" titel="Forum - emner i modelfora">
        <p>
          Hvert modelforum (under Modellerne) er delt i 10 faste emner, så det ikke bliver ét langt
          feed. Man vælger emne først og ser så trådene i det. De generelle rum har ingen emner.
        </p>
        <Liste>
          <Punkt navn="Ny tråd">I et modelforum skal man vælge et emne, før tråden kan oprettes.</Punkt>
          <Punkt navn="Flyt emne">
            Ligger en tråd forkert: åbn tråden → 🔧 Moderering → vælg emne → <em>Flyt</em>.
            Forfatteren kan også selv flytte sin tråd, men aldrig fjerne emnet. Et emneskift kan
            fortrydes i Audit.
          </Punkt>
          <Punkt navn="Feedback er adskilt">
            Forummet har ingen &quot;mig med&quot;. Er en tråd i virkeligheden en fejl, så brug{' '}
            <em>→ Opret som feedback</em> på tråden.
          </Punkt>
        </Liste>
      </Kort>

      <Kort ikon="🔧" titel="Forum - moderering inde på forummet">
        <p>
          Inde i en tråd ser stab en 🔧 Moderering-linje under trådens indhold, og ekstra knapper på
          hvert indlæg.
        </p>
        <Afsnit titel="På tråden" />
        <Liste>
          <Punkt navn="→ Opret som feedback">
            Åbner Meld en fejl udfyldt med trådens titel og første indlæg, så en rigtig fejl kommer
            på feedback-boardet.
          </Punkt>
          <Punkt navn="📌 Fastgør / 🔒 Lås / 🗑 Fjern tråd">
            Det samme som på Forum-fanen, bare direkte på tråden.
          </Punkt>
          <Punkt navn="Flyt emne">Kun i modelfora - se kortet om emner.</Punkt>
        </Liste>
        <Afsnit titel="På et indlæg" />
        <Liste>
          <Punkt navn="✏️ Ret">
            Du kan rette andres indlæg: teksten, fjerne billeder og fjerne videoen.
          </Punkt>
          <Punkt navn="🗑 Fjern">Med grund + besked. Billeder og video forsvinder med indlægget.</Punkt>
          <Punkt navn="🧑 Fjern avatar">Fjerner et upassende profilbillede, med grund + besked.</Punkt>
        </Liste>
        <p className="text-grafit-500">
          Videoer omkodes efter upload (uden GPS) og viser &quot;Videoen behandles ...&quot; imens.
          Kunne en video ikke behandles, ser kun forfatteren og staben beskeden.
        </p>
      </Kort>

      <Kort ikon="🗂️" titel="Forum - kategorier">
        <p>
          Opret, omdøb, flyt mellem grupper, sortér og lås kategorier - direkte her, uden at gå i
          databasen. Navn, beskrivelse og gruppe-overskrift har felter til svensk, engelsk og norsk - står
          de tomme, vises den danske tekst, og &quot;🌐 mangler sv/en/nb&quot; viser hvor.
        </p>
        <Liste>
          <Punkt navn="Ny kategori">
            &quot;+ Ny kategori&quot; under en gruppe lægger den i netop den gruppe.
          </Punkt>
          <Punkt navn="Ny gruppe">&quot;+ Ny gruppe&quot; nederst laver en helt ny spand.</Punkt>
          <Punkt navn="Sortér + flyt">
            Pilene omsorterer kategorien i gruppen; dropdown&apos;en flytter den til en anden
            gruppe; pilene ved gruppe-overskriften omsorterer selve grupperne.
          </Punkt>
          <Punkt navn="Lås">
            En låst kategori kan kun moderatorer starte tråde i (fx en opslagstavle).
          </Punkt>
          <Punkt navn="Slet">Kun muligt når kategorien er tom - flyt eller fjern trådene først.</Punkt>
          <Punkt navn="Model-fora">
            Fora under Modellerne er fast koblet til en bil-model. De kan ikke flyttes, og
            Modellerne kan ikke få almindelige kategorier.
          </Punkt>
        </Liste>
      </Kort>

      <Kort ikon="📜" titel="Forum - regler">
        <p>
          De fælles spilleregler for forummet. Rediger teksten og gem - så slår den igennem på{' '}
          <span className="font-mono text-grafit-600">/forum/regler</span> med det samme. Under
          teksten er der felter til svensk, engelsk og norsk - står de tomme, ser svenske, engelske og norske
          læsere den danske tekst.
        </p>
      </Kort>

      {/* Links - admin */}
      {admin && (
        <Kort ikon="🔗" titel="Links" kunAdmin>
          <p>
            Kuratér den offentlige links-side (<span className="font-mono text-grafit-600">/links</span>
            ) uden at gå i databasen.
          </p>
          <Liste>
            <Punkt navn="Opret / omdøb / slet">Links og grupper styres direkte på fanen.</Punkt>
            <Punkt navn="Sortér + flyt">
              Pilene omsorterer i gruppen; dropdown&apos;en flytter et link til en anden gruppe;
              pilene ved gruppe-overskriften omsorterer grupperne.
            </Punkt>
            <Punkt navn="Model-tag">
              Et link kan tagges med en model; links uden model gælder alle. Model-filteret på
              links-siden dukker op af sig selv, når mindst to modeller har links.
            </Punkt>
            <Punkt navn="Sprog">
              Navn og gruppe-overskrift har felter til svensk, engelsk og norsk (&quot;🌐 mangler sv/en/nb&quot;
              viser hvor).
            </Punkt>
          </Liste>
          <Afsnit titel="Sådan ser links-siden ud" />
          <Liste>
            <Punkt navn="Foldbare grupper">
              Fra start er kun den første gruppe åben; vælger man en model, foldes alle ud.
            </Punkt>
            <Punkt navn="Samme link til flere modeller">
              Links i samme gruppe med samme navn og kilde, der hver har præcis én model, vises som
              én række med en knap pr. model (fx &quot;Officiel modelside: 9X 7X 7GT X 001&quot;).
              Læg dem derfor ind som ét link pr. model med ens navn og kilde. Et link med flere
              modeller eller ingen model står for sig selv.
            </Punkt>
          </Liste>
        </Kort>
      )}

      {/* OTA - admin */}
      {admin && (
        <Kort ikon="📦" titel="OTA-historik" kunAdmin>
          <p>
            Den strukturerede software-/OTA-log pr. model (adskilt fra snakken i forummet). Vises
            offentligt på <span className="font-mono text-grafit-600">/software</span>.
          </p>
          <Afsnit titel="Log en opdatering" />
          <Liste>
            <AdminPunkt navn="Vælg model(ler)">
              Samme opdatering kan dække flere modeller på én gang (mindst én kræves).
            </AdminPunkt>
            <AdminPunkt navn="Version + dato">
              Skriv versionen som fx OS 3.0.5, OS 2.2a eller OTA 5 - &quot;Gemmes som&quot; viser,
              hvordan den bliver gemt, så den står ens hver gang. Andre skrivemåder afvises, og
              samme version kan ikke ligge to gange på en model. Datoen er forudfyldt til i dag.
            </AdminPunkt>
            <AdminPunkt navn="Changelog">
              Indsæt changeloggen som ren tekst - én linje bliver ét punkt, med live-preview mens du
              skriver. En valgfri note kan komme oveni.
            </AdminPunkt>
            <AdminPunkt navn="Ret / slet">Hvert opslag kan rettes eller slettes fra listen.</AdminPunkt>
            <AdminPunkt navn="🔗 Koble til fejl">
              Siger en linje i noten, at en meldt fejl er rettet, så kobl den: 🔗 Koble til fejl på
              opslaget → Koble til fejl ved linjen → søg (titel, beskrivelse eller den oversatte
              titel; tom søgning viser de mest bekræftede) → Vælg. Kun åbne fejl på OTA&apos;ens
              modeller kan vælges, og en fejl kobles højst én gang pr. OTA (Flyt hertil flytter den
              til en anden linje). Fjern sletter koblingen igen. Panelet findes også under
              Ret-formularen og åbner selv efter et nyt opslag. Kun admin kan koble.
            </AdminPunkt>
            <AdminPunkt navn="Hvad koblingen gør">
              Meldingen får et offentligt mærke i svar-boksen: &quot;Zeekr siger, at OS 3.0.3 retter
              denne fejl - er den rettet hos dig?&quot; med note-linjen, og versionen står forvalgt.
              Ejernes svar tælles på netop den version (Feedback-fanen og rapporten). Koblingen
              ændrer aldrig status på meldingen og sender ingen klokke, mail eller besked på
              telefonen. Rettes noten
              senere, findes linjen igen på teksten; er den væk, står koblingen under &quot;Koblet
              til en linje, der ikke står i noten længere&quot;.
            </AdminPunkt>
          </Liste>
          <Afsnit titel="Efter en ny OTA" />
          <Liste>
            <AdminPunkt navn="Stadig der / Rettet for mig">
              Åbne fejl på modellen, meldt før opdateringen, spørger selv ejerne. Svarene ses på
              Feedback-fanen under &quot;Efter OTA&quot; og som en linje i rapporten.
            </AdminPunkt>
            <AdminPunkt navn="Versioner ejerne har meldt">
              Har ejere svaret på en version, der ikke står her endnu, vises den i en boks øverst
              på listen. Lægger du versionen ind, kommer svarene med af sig selv.
            </AdminPunkt>
          </Liste>
          <p className="text-grafit-500">
            Et nyt opslag sender en klokke-notifikation til ejere af de ramte modeller (ikke alle) -
            og en besked på telefonen til dem, der har slået det til.
            Noten maskinoversættes til svensk, engelsk og norsk på /software.
          </p>
        </Kort>
      )}

      {/* Beskeder på telefonen (P93) - admin */}
      {admin && (
        <Kort ikon="📱" titel="Beskeder på telefonen" kunAdmin>
          <p>
            Brugerne slår beskeder på telefonen til under Min garage → Beskeder → Notifikationer på
            telefonen. Så kommer hver klokke-besked også på telefonen: svar, private beskeder,
            kommentarer og status på meldinger, ny OTA, events og beskeder fra moderatorerne. Slår en
            bruger en tråd eller melding fra, kommer der hverken klokke eller besked på telefonen.
          </p>
          <Liste>
            <Punkt navn="Hvornår">
              Beskeden sendes få sekunder efter klokke-beskeden. Har den ventet over 60 minutter (fx
              mens siden var nede), kommer den kun under klokken.
            </Punkt>
            <Punkt navn="Log ud">
              Logger en bruger ud, holder beskederne pause og starter selv igen ved næste login på
              samme enhed. Log ud overalt, Forlad garagen og 👤 Anonymisér fjerner alle personens
              enheder.
            </Punkt>
            <AdminPunkt navn="Fejlsøgning">
              Coolify -&gt; zeekr-garage -&gt; Logs, søg efter{' '}
              <span className="font-mono text-grafit-600">[P93c push]</span> - linjerne viser, om
              afsenderen er startet, om den har mistet forbindelsen til databasen, og om døde enheder
              er fjernet.
            </AdminPunkt>
            <AdminPunkt navn="Nødstop">
              Sender den forkerte beskeder: sæt{' '}
              <span className="font-mono text-grafit-600">PUSH_KOE=fra</span> i Coolify (zeekr-garage)
              og redeploy. Klokken virker som før. Fjern linjen og redeploy for at starte igen.
            </AdminPunkt>
          </Liste>
        </Kort>
      )}

      {/* Anmeldelser */}
      <Kort ikon="🚩" titel="Anmeldelser - private beskeder">
        <p>
          Beskeder som nogen har anmeldt - du ser kun det anmeldte, ikke de øvrige samtaler. Hvert
          kort viser anmelderen, begrundelsen og selve beskeden.
        </p>
        <Liste>
          <Punkt navn="Åbn samtale">Hopper til samtalen, hvis du har brug for konteksten.</Punkt>
          <Punkt navn="✓ Markér håndteret">
            Lukker anmeldelsen (kan sættes tilbage til &quot;ny&quot; igen).
          </Punkt>
          <Punkt navn="🗑 Slet besked">
            Fjerner den anmeldte besked, med en bekræftelse. Anmeldelsen bliver stående som
            historik.
          </Punkt>
          <Punkt navn="Vis alle / kun nye">Skifter mellem alle anmeldelser og kun de ubehandlede.</Punkt>
        </Liste>
      </Kort>

      {/* Kontakt */}
      <Kort ikon="📨" titel="Kontakt - private henvendelser">
        <p>
          Beskeder som indloggede ejere har sendt til staben via Kontakt-siden - fx en klage over en
          anden bruger, sikkerhed/persondata eller noget personligt. Kun staben ser dem. Hvert kort
          viser afsender, emne, besked og evt. en svar-mail.
        </p>
        <Liste>
          <Punkt navn="✓ Markér behandlet">
            Behandlede henvendelser bliver stående nedtonet (kan sættes tilbage til ubehandlet).
            Ubehandlede står øverst.
          </Punkt>
          <Punkt navn="Svar">
            Klik på mail-adressen, hvis personen har angivet en. Svar ellers via en privat besked.
          </Punkt>
        </Liste>
      </Kort>

      {/* Rapport */}
      <Kort ikon="📮" titel="Rapport til Zeekr">
        <p>
          Her samles ejernes meldinger til den rapport, der er hele pointen med sitet. Øverst ser du
          &quot;Siden sidste rapport&quot; (hvor meget nyt der er kommet, og hvornår der sidst blev
          sendt til Zeekr og af hvem) og nederst en log over, hvem der har downloadet rapporter.
        </p>
        <Afsnit titel="Forhåndsvisning" />
        <Liste>
          <Punkt navn="Vælg udsnit">
            Antal (top 20/50/100/alle), indhold (fejl, ønsker eller begge), og sprog (dansk,
            engelsk, svensk).
          </Punkt>
          <Punkt navn="Til/fra">
            <em>Inkludér kommentarer</em> (uden den markerede løsning - Zeekr skal have fejlen, ikke
            workaround&apos;en) og <em>Kun nye + eskalerende</em>.
          </Punkt>
          <Punkt navn="Forhåndsvis PDF / CSV">
            Henter rapporten uden at ændre noget. Den må du gerne bruge frit.
          </Punkt>
          <Punkt navn="🔍 Test oversættelse">
            Tjekker at oversættelsen til engelsk/svensk virker (LibreTranslate). Er den ikke
            konfigureret, er rapporterne kun på dansk.
          </Punkt>
        </Liste>
        <p className="text-grafit-500">
          Har ejerne svaret efter en OTA, får fejlen en ekstra linje i rapporten (PDF, CSV og på
          fanen), fx &quot;Efter OS 3.0.5 (7GT): stadig til stede hos 5, rettet hos 2&quot;. Kun den
          nyeste version fra OTA-siden tæller med. Er fejlen koblet til en linje i en OTA-note, og
          har mindst 3 ejere svaret på den version med flere &quot;stadig der&quot; end
          &quot;rettet&quot;, kommer også linjen &quot;Zeekr siger rettet i OS 3.0.3 - ejerne siger
          nej (7 af 9)&quot; (på svensk og engelsk i de oversatte rapporter). Under 3 svar kommer
          den ikke med.
        </p>
        {admin ? (
          <>
            <Afsnit titel="Officiel rapport" />
            <Liste>
              <AdminPunkt navn="📮 Dan Zeekr-rapport">
                Markerer hele det valgte udsnit som sendt til Zeekr (med en bekræftelse). Gør det
                kun, når du faktisk sender rapporten nu. <em>↩︎ Fortryd sidste</em> ruller den sidste
                markering tilbage.
              </AdminPunkt>
            </Liste>
          </>
        ) : null}
      </Kort>

      {/* Aktivitet */}
      <Kort ikon="📈" titel="Aktivitet">
        <p>
          Vækst og engagement: unikke aktive brugere pr. dag (stemte, meldte, skrev i forummet eller
          sendte en besked) og nye brugere pr. dag, de sidste 30 dage. En deploy-timing-note peger
          på de roligste timer. Rent overblik - ingen handlinger.
        </p>
      </Kort>

      {/* Adgange */}
      <Kort ikon="👥" titel="Adgange - brugere og sanktioner">
        <p>
          Overblik over alle oprettede brugere. Søg på navn eller email, filtrér på rolle og status
          (aktiv, suspenderet, bannet), og sortér. Hver handling giver brugeren en officiel besked
          med grunden og lander i loggen. Du kan ikke sanktionere din egen konto, en admin eller
          superadmin.
        </p>
        <Afsnit titel="Handlinger pr. bruger" />
        <Liste>
          <Punkt navn="🛡 Advar">En officiel advarsel med grund, uden at spærre noget.</Punkt>
          <Punkt navn="⏸ Suspendér">
            Midlertidig skrive-spærre - vælg varighed (1 til 90 dage) + grund. Brugeren kan stadig
            læse.
          </Punkt>
          {admin ? (
            <>
              <AdminPunkt navn="⛔ Ban">
                Permanent skrive-spærre (kan ophæves igen). Brugeren kan læse, men ikke bidrage.
              </AdminPunkt>
              <AdminPunkt navn="✓ Ophæv spærring">Løfter en suspension eller et ban.</AdminPunkt>
              <AdminPunkt navn="👤 Anonymisér">
                Rydder persondata (navn, e-mail, profilbillede, VIN/noter), spærrer permanent og
                logger personen ud på alle enheder (også beskederne på telefonen stopper) - samme
                oprydning som når en bruger selv forlader
                garagen. Biler, stemmer, meldinger og forum-indlæg bevares (de er QA-signalet), men
                står som &quot;Ejer&quot; uden navn. Kan ikke fortrydes.
              </AdminPunkt>
              <AdminPunkt navn="🗑 Slet konto">
                Kun på konti med mærket &quot;Ikke bekræftet&quot;, som aldrig har været logget ind og
                hverken har rolle, indhold eller stemmer (fx en tastefejl i mailen). Sletter kontoen
                helt - mailen kan bruges igen. Sker også automatisk, når kontoen er over 7 dage
                gammel (video-arbejderen tjekker hvert 10. min). Kan ikke fortrydes.
              </AdminPunkt>
            </>
          ) : null}
        </Liste>
        <p className="text-grafit-500">
          En bruger kan selv slette sin konto nederst i Min garage (Forlad garagen). Så står
          indholdet som &quot;Ejer&quot; uden navn, og kontoen vises som anonymiseret her. Den kan
          ikke advares eller suspenderes. Stab skal have fjernet sin rolle først.
        </p>
        {superadmin ? (
          <>
            <Afsnit titel="Roller og invitationer (kun dig som superadmin)" />
            <Liste>
              <Punkt navn="Giv adgang">
                Inviter på email: har personen allerede en konto, får de rollen (moderator eller
                admin) med det samme; ellers tildeles den automatisk, når de opretter en konto med
                den email.
              </Punkt>
              <Punkt navn="Søg brugere">
                Find en hvilken som helst oprettet bruger på navn/email og sæt rollen direkte fra
                dropdown&apos;en.
              </Punkt>
              <Punkt navn="Personer med adgang">
                Skift rolle eller tryk <em>Fjern adgang</em>. Din egen adgang kan du ikke ændre, og
                superadmin-rollen kan ikke tildeles herfra (den er din alene, sat i databasen).
              </Punkt>
              <Punkt navn="Afventende invitationer">
                Invitationer der venter på, at personen opretter en konto - kan fjernes igen.
              </Punkt>
            </Liste>
          </>
        ) : admin ? (
          <>
            <Afsnit titel="Roller og invitationer" />
            <p className="text-grafit-500">
              At give eller fjerne moderator-/admin-rettigheder er forbeholdt superadmin. Du
              administrerer brugere (advar/suspendér/ban/ophæv/anonymisér), men ikke roller.
            </p>
          </>
        ) : null}
      </Kort>

      {/* Audit - superadmin */}
      {superadmin && (
        <Kort ikon="🕵️" titel="Audit - spor og fortryd" kunSuperadmin>
          <p>
            Et fuldt spor over hvad stab (moderatorer og admins) har ændret på sitet - kun du som
            superadmin kan se denne side. Hver ændring en stab-person laver i en flade logges
            automatisk (hvad, hvornår, før → efter). Almindelige brugeres aktivitet logges ikke.
          </p>
          <Afsnit titel="Sådan bruger du den" />
          <Liste>
            <Punkt navn="👤 Pr. person">
              Vælg en person i listen til venstre og se deres fulde spor. Hver linje viser, hvad der
              blev ændret, med før → efter.
            </Punkt>
            <Punkt navn="🕒 Seneste">
              En samlet strøm på tværs af alle - nyeste øverst - hvis du hellere vil se alt i
              tidsrækkefølge.
            </Punkt>
            <Punkt navn="↩ Fortryd">
              Ruller en ændring tilbage til det, der stod før. Virker kun på felt-ændringer (ikke på
              oprettelse, sletning, anonymisering eller sanktioner), og kun hvis rækken er urørt
              siden - ellers siger den til, så du retter manuelt. En fortrydelse logges selv.
            </Punkt>
          </Liste>
          <p className="text-grafit-500">
            Tanken er oversyn, ikke overvågning: loggen findes, så et brud med en udefrakommende
            admin kan ses og rettes - ikke for at kigge moderatorer over skulderen i det daglige.
          </p>
        </Kort>
      )}

      {/* Modeller - admin */}
      {admin && (
        <Kort ikon="🚗" titel="Modeller" kunAdmin>
          <p>
            Model-administrationen ligger på Forum-fanen (under &quot;Tilføj model&quot;). Den
            styrer hvilke Zeekr-modeller der kan vælges i Min garage, bruges til bekræftelser og
            tælles i rapporten.
          </p>
          <Liste>
            <AdminPunkt navn="Tilføj model">
              Opret en ny model (+ 0..n varianter). Den får automatisk sit eget forum under
              Modellerne og kan straks vælges i Min garage og meld.
            </AdminPunkt>
            <AdminPunkt navn="Arkivér">
              En model i brug kan arkiveres: den forsvinder fra &quot;vælg model&quot;-listerne,
              mens data og rapport bevares. <em>Genaktivér</em> låser op igen.
            </AdminPunkt>
            <AdminPunkt navn="Slet">
              Kun muligt når modellen er helt tom (0 tråde, 0 biler, 0 bekræftelser) - typisk en
              fejloprettet testmodel. Ellers arkivér i stedet.
            </AdminPunkt>
          </Liste>
        </Kort>
      )}

    </div>
  );
}

export default function AdminManual({ superadmin }: { superadmin: boolean }) {
  return <ManualIndhold admin superadmin={superadmin} />;
}
