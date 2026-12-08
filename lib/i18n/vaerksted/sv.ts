// UI-i18n U6: Værkstedets moderator-del på SVENSK. Typet ud fra da.ts.
// Termer: Værkstedet = Verkstaden, melding = ärende, Anmeldelser = Anmälningar,
// Adgange = Behörigheter, suspendér = stäng av, håndteret/behandlet = hanterad.

import type { VOrdbog } from './da';

export const vsv: VOrdbog = {
  navn: 'Verkstaden',
  metaTitel: (side) => `${side} - Verkstaden`,

  ramme: {
    loggetIndSom: 'Inloggad som',
    tilForsiden: '← Till startsidan',
    logUd: 'Logga ut',
    tilbage: '← Tillbaka till Översikt',
  },

  roller: {
    superadmin: 'superadmin',
    admin: 'admin',
    moderator: 'moderator',
  },

  nav: {
    overblik: 'Översikt',
    feedback: 'Feedback',
    rapport: 'Rapport',
    forum: 'Forum',
    links: 'Länkar',
    ota: 'OTA',
    anmeldelser: 'Anmälningar',
    kontakt: 'Kontakt',
    aktivitet: 'Aktivitet',
    adgange: 'Behörigheter',
    audit: 'Audit',
    manual: 'Manual',
    aabneRapporter: (n) => `${n} öppna forumrapporter`,
  },

  genveje: {
    titel: 'Genvägar',
    feedback: 'Moderera ärenden + städning',
    forum: 'Trådar, kategorier och regler',
    anmeldelser: 'Anmälda privata meddelanden',
    kontakt: 'Privata förfrågningar till teamet',
    rapport: 'Sammanställ Zeekr-rapport (PDF/CSV)',
    aktivitet: 'Mönster över tid',
    adgange: 'Användare och roller',
    links: 'Användbara länkar på /links',
  },

  overblik: {
    titel: 'Översikt',
    aabn: (omraade) => `Öppna ${omraade}`,
    meldinger: 'Ärenden totalt',
    bekraeftelser: 'Bekräftelser totalt',
    herafLive: (n) => `varav ${n} på Zeekr Garage`,
    aabne: 'Öppna (ny + bekräftad)',
    loestIOta: 'Löst i OTA',
    kategorier: 'Kategorier',
    traade: 'Trådar',
    indlaeg: 'Inlägg',
  },

  faelles: {
    iAlt: (n) => `${n} totalt`,
    viser: (vist, total) => `Visar ${vist} av ${total}`,
    visFlere: 'Visa fler',
    ny: 'Ny',
    ejer: 'Ägare',
    enEjer: 'En ägare',
    fortryd: 'Avbryt',
    bekraeftSlet: 'Bekräfta borttagning',
    soeg: 'Sök',
    alle: 'Alla',
  },

  // P63
  otaSvar: {
    titel: 'Efter OTA: vad rapporterar ägarna?',
    intro: 'Ägarnas svar på "Finns kvar / Åtgärdat för mig". Räknas inte som "jag med". Listorna använder den senaste versionen från OTA-sidan som besvarats, per ärende och modell.',
    mangeRettet: 'Många rapporterar åtgärdat',
    mangeRettetIntro: 'Kandidater till "Löst i OTA" (minst 3 åtgärdat och fler åtgärdat än finns kvar).',
    stadigDer: 'Finns kvar',
    stadigDerIntro: 'Kandidater till nästa Zeekr-rapport (minst 2 finns kvar).',
    ikkeLagtInd: 'Versioner ägare har rapporterat',
    ikkeLagtIndIntro: 'Skrivna av ägare men finns inte på OTA-sidan än. Lägger du in versionen följer svaren med automatiskt.',
    ingen: 'Inga just nu.',
    tal: (stadig: number, rettet: number) => `finns kvar ${stadig} · åtgärdat ${rettet}`,
    svarPaa: (svar: number, meldinger: number) =>
      `${svar} ${svar === 1 ? 'svar' : 'svar'} i ${meldinger} ${meldinger === 1 ? 'ärende' : 'ärenden'}`,
    loestIOta: 'Löst i OTA',
    markeret: 'Markerat som löst i OTA.',
    badge: (n: number) => `${n} ${n === 1 ? 'ny punkt' : 'nya punkter'} på listorna efter OTA`,
    // P94c
    zeekrNej: 'Zeekr säger åtgärdat, ägarna säger nej',
    zeekrNejIntro:
      'Fel som kopplats till en rad i en OTA-not (Verkstaden -> OTA). Kommer med i Zeekr-rapporten när minst 3 ägare har svarat på den versionen och fler säger "finns kvar" än "åtgärdat". Ändrar aldrig status på ärendet.',
    ejerneNej: (stadig: number, svar: number) => `ägarna säger nej (${stadig} av ${svar})`,
    forFaa: (svar: number) => `för få svar än (${svar} av minst 3)`,
    ikkeNej: 'ägarna säger inte nej',
    linje: (nr: number) => `rad ${nr}`,
    ingenKoblet: 'Inga öppna fel är kopplade till en OTA-not än.',
    ikkeNejTitel: (n: number) => `${n} kopplade där ägarna inte säger nej`,
  },
  feedback: {
    alleMeldinger: 'Alla ärenden',
    senesteAktivitet: 'Senaste feedback-aktivitet',
    aktivitetIntro: 'Nya ärenden och bekräftelser.',
    ingenAktivitet: 'Ingen feedback-aktivitet än.',
    ingenMeldinger: 'Inga ärenden än.',
    flereHandlinger: 'Fler åtgärder',
    titelPh: 'Rubrik',
    beskrivelsePh: 'Beskrivning',
    gem: 'Spara',
    annuller: 'Avbryt',
    seKommentarer: 'Se kommentarer',
    svar: (n) => `${n} svar`,
    status: 'Status',
    alvor: 'Allvar',
    kategori: 'Kategori',
    sprog: 'Språk',
    sprogTitle: 'Ärendets originalspråk - styr översättningen av rapporten och rubrikerna',
    ingenKategori: '- ingen -',
    sletSpoerg: 'Ta bort det här ärendet?',
    loestHvordan: 'Löst hur?',
    loestIOta: '✓ Löst i OTA',
    loestIOtaTitle: 'Zeekr har åtgärdat det i en mjukvaruuppdatering',
    afklaret: '💬 Utrett',
    afklaretTitle: 'Avslutat utan OTA-fix, t.ex. felinformerad användare eller utrett i en kommentar',
    markerLoest: '✓ Markera som löst',
    rediger: '✏️ Redigera',
    slet: '🗑 Ta bort',
    // P43: slå ihop dubbletter
    laegSammen: '🔗 Slå ihop med...',
    samlTitel: 'Lägg det här ärendet under originalet',
    samlIntro:
      'Välj det ärende som ska behållas. Röster (en per bil), kommentarer och bilder flyttas dit, originalet ärver modellerna och det här ärendet döljs. Kan ångras.',
    samlSoegPh: 'Sök efter originalet (rubrik, även på de andra språken)',
    samlIngenTraef: 'Inga ärenden matchar.',
    samlVaelg: 'Välj',
    samlBekraeft: (dublet, original) => `Lägga "${dublet}" under "${original}"?`,
    samlKnap: '🔗 Slå ihop',
    samlImporteret:
      'Importerat från bugherrer - kan inte vara dubbletten före cutover. Lägg i stället det andra ärendet under det här.',
    stemmer: (n) => `${n} ${n === 1 ? 'röst' : 'röster'}`,
    sammenlagtTitel: 'Ihopslagna dubbletter',
    sammenlagtIntro:
      'Dubbletter som har lagts under ett original. De är dolda överallt (tavlan, sökningen, rapporten). Ångra flyttar tillbaka röster, kommentarer, bilder och OTA-svar.',
    ingenSammenlagte: 'Inga ihopslagna dubbletter.',
    dublet: 'Dubblett',
    original: 'Original',
    flyttet: (s, d, k, b, o, od) =>
      `${s} ${s === 1 ? 'röst flyttad' : 'röster flyttade'}` +
      (d > 0 ? ` (${d} från samma bil ${d === 1 ? 'borttagen' : 'borttagna'})` : '') +
      ` · ${k} ${k === 1 ? 'kommentar' : 'kommentarer'} · ${b} ${b === 1 ? 'bild' : 'bilder'}` +
      ` · ${o} OTA-svar` +
      (od > 0 ? ` (${od} från samma ägare ${od === 1 ? 'borttaget' : 'borttagna'})` : ''),
    af: (navn, dato) => `${navn ?? 'Okänd'} · ${dato}`,
    fortrydKnap: '↩ Ångra',
    fortrydSpoerg: 'Ångra sammanslagningen?',
  },

  aktivitetFeed: {
    nyMelding: 'Nytt ärende:',
    bekraeftelsePaa: 'Bekräftelse på',
    nyTraad: 'Ny tråd:',
    nytSvarI: 'Nytt svar i',
    enMelding: 'ett ärende',
    enTraad: 'en tråd',
    ingen: 'Ingen aktivitet än.',
  },

  forumSide: {
    rapporterTitel: 'Inkomna rapporter',
    ingenAabne: 'inga öppna',
    aabne: (n) => `${n} öppna`,
    rapporterIntro:
      'Innehåll som användare (eller senare AI) har flaggat. Ta bort tråden/inlägget med en anledning (författaren får ett officiellt meddelande), varna författaren eller avvisa rapporten. En åtgärd härifrån markerar rapporten som hanterad.',
    modTitel: 'Forummoderering',
    modTaeller: (traade, indlaeg) => `${traade} trådar · ${indlaeg} inlägg`,
    modIntro:
      'Fäst, lås eller ta bort trådar och inlägg. Åtgärderna slår igenom i forumet direkt. Sök eller filtrera fram det som kräver uppmärksamhet, och hämta fler med "Visa fler".',
    aktivitetTitel: 'Senaste forumaktivitet',
    aktivitetIntro: 'Nya trådar och svar i forumet.',
    ingenAktivitet: 'Ingen forumaktivitet än.',
  },

  forumMod: {
    harRapportTitle: 'Har en öppen rapport',
    rapportMaerke: '⚑ rapport',
    spaerretTitle: 'Författaren är spärrad just nu',
    spaerretMaerke: '🚫 spärrad',
    fastgjort: 'Fäst',
    laast: 'Låst',
    svar: (n) => `${n} svar`,
    visninger: (n) => (n === 1 ? '1 visning' : `${n} visningar`),
    fjernFastgoer: 'Ta bort fästning',
    fastgoer: '📌 Fäst',
    laasOp: 'Lås upp',
    laas: '🔒 Lås',
    fjernTraad: '🗑 Ta bort tråd',
    fjernTraadSubmit: 'Ta bort tråd + meddela',
    iTraad: 'i',
    aabning: '(startinlägg)',
    aabningsIndlaeg: 'Startinlägg - använd "Ta bort tråd"',
    fjern: '🗑 Ta bort',
    fjernIndlaegSubmit: 'Ta bort inlägg + meddela',
    soegLabel: 'Sök i rubrik eller författare',
    soegPh: 't.ex. däcktryck eller ett namn',
    vis: 'Visa',
    kraeverOpm: '⚑ Kräver uppmärksamhet',
    opmForklaring:
      '"Kräver uppmärksamhet" = trådar/inlägg som antingen har en öppen rapport eller är skrivna av en användare som är spärrad just nu.',
    traadeOverskrift: (vist, total) => `Trådar (visar ${vist} av ${total})`,
    indlaegOverskrift: (vist, total) => `Inlägg (visar ${vist} av ${total})`,
    ingenTraadeMatcher: 'Inga trådar matchar.',
    ingenTraade: 'Inga trådar än.',
    ingenIndlaegMatcher: 'Inga inlägg matchar.',
    ingenIndlaeg: 'Inga inlägg än.',
    visFlereTraade: 'Visa fler trådar',
    visFlereIndlaeg: 'Visa fler inlägg',
    kunneIkkeHenteTraade: 'Kunde inte hämta trådar.',
    kunneIkkeHenteIndlaeg: 'Kunde inte hämta inlägg.',
  },

  rapporter: {
    indlaeg: 'Inlägg',
    traad: 'Tråd',
    grund: (grund) => `Anledning: ${grund}`,
    aiFlag: 'AI-flagga',
    rapporteretAf: (navn) => `· rapporterad av ${navn}`,
    alleredeFjernet: 'redan borttagen',
    forfatter: (navn) => `· författare: ${navn}`,
    fjernIndlaeg: '🗑 Ta bort inlägg',
    fjernTraad: '🗑 Ta bort tråd',
    advarForfatter: '🛡 Varna författaren',
    afvis: 'Avvisa rapport',
    fjernIndlaegSubmit: 'Ta bort inlägg + meddela',
    fjernTraadSubmit: 'Ta bort tråd + meddela',
    sendAdvarsel: 'Skicka varning',
    ingenAabne: 'Inga öppna rapporter. 🎉',
    visFlere: 'Visa fler rapporter',
    kunneIkkeHente: 'Kunde inte hämta rapporter.',
  },

  anmeldelser: {
    titel: 'Anmälningar',
    intro:
      'Anmälda privata meddelanden. Du ser bara det som någon har anmält - inte övriga konversationer. Markera som hanterat, eller ta bort ett meddelande som bryter mot reglerna.',
    haandteret: 'Hanterad',
    anmeldtAf: (navn, tid) => `Anmäld av ${navn} · ${tid}`,
    begrundelse: 'Motivering:',
    ingenBegrundelse: 'Ingen motivering angiven.',
    skrev: (navn) => `${navn} skrev`,
    beskedSlettet: 'Meddelandet är borttaget. Anmälan finns kvar som historik.',
    helSamtale: 'Hela konversationen är anmäld (inget enskilt meddelande utpekat).',
    aabnSamtale: 'Öppna konversationen',
    markerNy: 'Markera som ny',
    markerHaandteret: '✓ Markera som hanterad',
    sletBesked: '🗑 Ta bort meddelande',
    nye: (n) => `${n} nya`,
    haandterede: (n) => `${n} hanterade`,
    visKunNye: 'Visa bara nya',
    visAlle: 'Visa alla',
    ingenEndnu: 'Inga anmälningar än.',
    ingenNye: 'Inga nya anmälningar. Allt är hanterat. 👍',
  },

  kontakt: {
    henvendelser: 'Förfrågningar',
    ingenEndnuTaeller: 'inga än',
    intro:
      'Privata meddelanden från ägare via kontaktsidan - klagomål på en användare, säkerhet/personuppgifter eller något personligt. Syns bara för teamet.',
    behandlet: 'Hanterad',
    markerUbehandlet: '↩ Markera som ohanterad',
    markerBehandlet: '✓ Markera som hanterad',
    visFlere: 'Visa fler förfrågningar',
    ingen: 'Inga förfrågningar än. 🎉',
    kunneIkkeHente: 'Kunde inte hämta förfrågningar.',
  },

  aktivitet: {
    titel: 'Aktivitet',
    intro:
      'Tillväxt och engagemang - unika aktiva användare och nya användare per dag, senaste 30 dagarna (dansk tid).',
    aktive30: 'Aktiva (30 dagar)',
    nye30: 'Nya användare (30 dagar)',
    brugereIAlt: 'Användare totalt',
    aktivePrDag: 'Aktiva användare per dag',
    aktiveForklaring:
      'Unika användare som gjorde något den dagen: röstade, rapporterade, skrev i forumet (tråd eller svar) eller skickade ett meddelande.',
    ingenData: 'Ingen registrerad aktivitet under perioden än.',
    nyePrDag: 'Nya användare per dag',
    nyeForklaring: 'Registreringar (skapade profiler).',
    iDag: 'i dag',
    deploy: (roligst, travlest) =>
      `🔧 Deploy-tidpunkt: lugnast runt kl. ${roligst}${
        travlest ? ` (mest trafik kl. ${travlest})` : ''
      } - de lugna timmarna är säkrast att deploya (kort driftstopp drabbar färst).`,
    // P89: slettede konti (forladt garagen / anonymiseret / aldrig bekræftet).
    slettede: {
      titel: 'Raderade konton',
      intro: 'Bara siffror, inga namn. Det de har skrivit finns kvar - utan namn.',
      selv: 'Lämnade garaget själva',
      stab: 'Anonymiserade av teamet',
      ubekraeftet: 'Aldrig bekräftade - borttagna',
      ubekraeftetNote: 'Automatiskt efter 7 dagar eller med Radera konto.',
      iAlt: 'totalt',
      sidste30: (n) => `${n} senaste 30 dagarna`,
      prUge: 'Per vecka',
      prMaaned: 'Per månad',
      uge: 'Vecka',
      ugeNr: (nr) => `Vecka ${nr}`,
      maaned: 'Månad',
      kolSelv: 'Lämnade själva',
      kolStab: 'Anonymiserade',
      kolUbekraeftet: 'Obekräftade',
      fejl: 'Siffrorna kunde inte hämtas just nu. Försök att ladda om sidan.',
      locale: 'sv-SE',
    },
    serverNote:
      '💡 Det här är gemenskapens aktivitet (användare som använder sajten) - inte serverns CPU/minne. Den faktiska serverbelastningen ser du i Coolifys egen övervakning av applikationen.',
  },

  brugere: {
    adgangeTitel: 'Behörigheter',
    titel: 'Användare',
    intro: (erAdmin) =>
      `Översikt över alla registrerade användare. Sök och filtrera, och vidta åtgärder mot en användare: varna eller stäng av${
        erAdmin ? ', bannlys, häv spärr eller anonymisera' : ''
      }. Varje åtgärd ger användaren ett officiellt meddelande med anledningen och hamnar i modereringsloggen.`,
    dage: (n) => (n === 1 ? '1 dag' : `${n} dagar`),
    aktiv: 'Aktiv',
    suspenderetTil: (dato) => `Avstängd till ${dato}`,
    suspenderet: 'Avstängd',
    anonymiseret: 'Anonymiserad',
    bannet: 'Bannlyst',
    ingenRolle: 'ingen roll',
    anonymiseretNavn: '(anonymiserad)',
    dig: '(du)',
    oprettet: (tid) => `skapad ${tid}`,
    sidstLogget: (tid) => `senast inloggad ${tid}`,
    aldrigLogget: 'aldrig inloggad',
    advar: '🛡 Varna',
    suspender: '⏸ Stäng av',
    ban: '⛔ Bannlys',
    ophaev: '✓ Häv spärren',
    anonymiser: '👤 Anonymisera',
    egenKonto: 'Du kan inte sanktionera ditt eget konto.',
    maalErAdmin: 'En admin kan inte sanktioneras - ta bort admin-rollen först.',
    kontoAnonymiseret: 'Kontot är anonymiserat.',
    sendAdvarsel: 'Skicka varning',
    varighed: 'Varaktighet:',
    suspenderSubmit: 'Stäng av + meddela',
    banForklaring:
      'Permanent skrivspärr. Användaren kan fortfarande läsa men inte bidra. Kan hävas igen.',
    banSubmit: 'Bannlys + meddela',
    anonymForklaring: 'Raderar personuppgifter (namn, e-post, VIN/anteckningar) och spärrar permanent.',
    anonymForklaring2:
      'Bilar, bekräftelser och foruminlägg behålls (de är QA-signalen) - men visas utan författare. Åtgärden kan inte ångras.',
    anonymSubmit: 'Anonymisera personen',
    navnEllerEmail: 'Namn eller e-post',
    soegPh: 't.ex. Mette eller mette@...',
    rolle: 'Roll',
    udenRolle: 'Utan roll',
    rolleModerator: 'Moderator',
    rolleAdmin: 'Admin',
    status: 'Status',
    sorter: 'Sortera',
    nyeste: 'Nyaste',
    sidstAktive: 'Senast aktiva',
    navn: 'Namn',
    ingenMatcher: 'Inga användare matchar.',
    kunneIkkeHente: 'Kunde inte hämta användare.',
    // P75: ubekræftet konto
    ikkeBekraeftet: 'Inte bekräftat',
    slettesOm: (n) =>
      n <= 0 ? 'Raderas automatiskt i dag' : n === 1 ? 'Raderas automatiskt om 1 dag' : `Raderas automatiskt om ${n} dagar`,
    slettesIkke: 'Raderas inte automatiskt (har innehåll eller en roll)',
    paamindelseSendt: (dato) => `Påminnelse skickad ${dato}`,
    ingenPaamindelse: 'Ingen påminnelse ännu',
    sletKonto: '🗑 Radera konto',
    sletForklaring:
      'Kontot har aldrig bekräftat sin e-post och har inget innehåll. Det raderas helt (namn, e-post och bil från registreringen) och kan inte återställas. E-postadressen kan användas för ett nytt konto efteråt.',
    sletSubmit: 'Ja, radera kontot',
    sletAnnuller: 'Avbryt',
  },

  fejl: {
    ingenAdgang: 'Du har inte behörighet att göra det.',
    ugyldigStatus: 'Ogiltig status.',
    ugyldigAlvor: 'Ogiltig allvarsgrad.',
    ugyldigKategori: 'Ogiltig kategori.',
    ugyldigtSprog: 'Ogiltigt språk.',
    tomTitel: 'Rubriken får inte vara tom.',
    ugyldigGrund: 'Ogiltig anledning.',
    ugyldigeDage: 'Antal dagar måste vara mellan 1 och 3650.',
    egenKonto: 'Du kan inte sanktionera ditt eget konto.',
    maalErAdmin: 'En admin eller superadmin kan inte sanktioneras - ta bort rollen först.',
    brugerFindesIkke: 'Användaren finns inte.',
    henvendelseFindesIkke: 'Förfrågan finns inte längre.',
    meldingFindesIkke: 'Ärendet finns inte längre.',
    samlSelv: 'Ett ärende kan inte slås ihop med sig självt.',
    samlImporteret: 'Ett importerat bugherrer-ärende kan inte vara dubbletten före cutover.',
    samlAllerede: 'Ärendet är redan ihopslaget.',
    samlOriginalSkjult: 'Originalet är självt ihopslaget med ett annat ärende - välj det i stället.',
    samlHarIndlagte: 'Det här ärendet har själv fått dubbletter inlagda - ångra dem först, eller använd det som original.',
    samlTypeForskel: 'Ett fel och ett önskemål kan inte slås ihop.',
    sammenlaegningFindesIkke: 'Sammanslagningen finns inte längre.',
    alleredeFortrudt: 'Sammanslagningen är redan ångrad.',
    fortrydManuelt: 'Dubbletten pekar inte längre på originalet - ångra manuellt.',
    kanIkkeSlettes: 'Kontot kan inte raderas längre - det är bekräftat, har fått innehåll eller en roll. Använd Anonymisera i stället.',
    nogetGikGalt: 'Något gick fel. Försök igen.',
  },

  manual: {
    titel: 'Manual',
    intro: 'Uppslagsverk för hur Verkstaden fungerar - sida för sida.',
    adminManual: 'Admin-manual',
    modManual: 'Moderatormanual',
    serAdmin: 'Du ser admin-manualen - allt i Verkstaden (på danska).',
    serMod: 'Du ser moderatormanualen - exakt det en moderator ser. Bra för introduktion.',
    kort: [
      {
        ikon: '🚗',
        titel: 'Vad är Zeekr Garage',
        blokke: [
          {
            p: 'Zeekr Garage är en oberoende, inofficiell gemenskap för Zeekr-ägare i Norden. Sajten har två halvor: **feedback-tavlan**, där ägare rapporterar fel och önskemål (ett _ärende_) och andra trycker "jag med" för att ge sin röst, och **forumet**, där man pratar (trådar och svar).',
          },
          {
            p: 'Poängen med alltihop: de bästa, mest bekräftade ärendena samlas i en **rapport till Zeekr** - professionell, strukturerad ägarfeedback. Ju renare och sakligare tavlan och forumet är, desto starkare blir rapporten. Det är det modereringen är till för - inte att patrullera, utan att hålla signalen skarp.',
          },
          { p: '**Verkstaden** (här) är backstage, där det arbetet görs.' },
          {
            liste: [
              {
                navn: 'Var forumrapporterna kommer ifrån',
                tekst:
                  'Användarna trycker ⚑ ute i själva forumet; det flaggade innehållet hamnar i rapportkön högst upp på fliken Forum. (Blanda inte ihop de två sorterna av "rapport": en _forumrapport_ är en anmälan från en användare - _rapporten till Zeekr_ är den samlade feedbacken som skickas vidare.)',
              },
            ],
          },
        ],
      },
      {
        ikon: '🧭',
        titel: 'Så hänger Verkstaden ihop',
        blokke: [
          {
            p: 'Verkstaden är Zeekr Garages backstage - här håller vi forumet och feedback-ärendena sakliga och användbara, så att den feedback ägarna ger blir en stark rapport till Zeekr.',
          },
          {
            p: 'Som moderator sköter du det dagliga: forumrapporter, trådar och inlägg, anmälda meddelanden, privata förfrågningar, feedback-ärenden och varningar/avstängningar. Den här manualen täcker allt.',
          },
          {
            liste: [
              {
                navn: 'Navigering',
                tekst:
                  'Flikraden överst följer sidorna: Översikt, Feedback, Rapport, Forum, Anmälningar, Kontakt, Aktivitet, Behörigheter och Manual. Fliken Forum får en liten kopparsiffra när det finns öppna rapporter, och fliken Feedback när ägarna har svarat efter en OTA.',
              },
              {
                navn: 'Grundregel',
                tekst:
                  'Varje åtgärd som drabbar en användare - ta bort med anledning, varning, avstängning - skickar ett officiellt meddelande med anledningen till personen (under klockan - och i telefonen, om personen har slagit på det) och hamnar i modereringsloggen. Inga tysta borttagningar.',
              },
              {
                navn: 'Notiser till dig',
                tekst:
                  'Nya forumrapporter och nya förfrågningar via Kontakt ger dig en notis under klockan. Vill du också få dem i telefonen, slå på det under Mitt garage → Notiser → Notiser i telefonen.',
              },
              {
                navn: 'Anledningar',
                tekst:
                  'De fasta anledningarna är Dubblett, Ton / personangrepp, Off-topic, Spam och Annat. Du kan alltid förtydliga i fritextfältet.',
              },
              {
                navn: 'Språk',
                tekst:
                  'Verkstaden följer ditt språk (väljs i sidfoten eller i Mitt garage → Konto → Språk). Användarnas innehåll - ärenden, inlägg, meddelanden, förfrågningar - visas på det språk det är skrivet på. Fliken Rapport finns bara på danska. Kategori- och regelredigeraren på fliken Forum är på danska, men har fält för svenska, engelska och norska.',
              },
            ],
          },
        ],
      },
      {
        ikon: '🧰',
        titel: 'Typiska situationer - så gör du',
        blokke: [
          {
            p: 'Från "det här händer" till "var + vad". Saknar du detaljerna står de under respektive sida längre ner.',
          },
          {
            situationer: [
              {
                naar: 'Ett inlägg eller en tråd är otrevlig eller innehåller personangrepp',
                tekst:
                  'Är det redan anmält: fliken Forum → rapportkön överst → 🗑 Ta bort med anledning (eller 🛡 Varna författaren). Annars: Forummoderering → sök fram tråden/inlägget → 🗑 Ta bort med anledning. Författaren får automatiskt ett meddelande.',
              },
              {
                naar: 'En användare spammar eller ger sig inte',
                tekst:
                  'Behörigheter → hitta användaren → 🛡 Varna först; fortsätter det, ⏸ Stäng av (välj antal dagar).',
              },
              {
                naar: 'Två trådar om samma fel (dubblett)',
                tekst:
                  'Forummoderering → Ta bort den ena med anledningen Dubblett, och skriv länken till originalet i fritextfältet.',
              },
              {
                naar: 'Ett privat meddelande har anmälts',
                tekst:
                  'Fliken Anmälningar → läs det → ✓ Markera som hanterad, eller 🗑 Ta bort meddelande om det bryter mot reglerna.',
              },
              {
                naar: 'En ägare har skrivit till teamet via Kontakt',
                tekst:
                  'Fliken Kontakt → läs förfrågan, svara ev. via e-postlänken (om personen har angett en e-post) → ✓ Markera som hanterad.',
              },
              {
                naar: 'Ett ärende är felklassat eller behöver stramas upp',
                tekst:
                  'Fliken Feedback → ändra Status/Allvar/Kategori/Språk på raden, eller ✏️ Redigera rubrik och beskrivning under ⋯-menyn.',
              },
              {
                naar: 'Zeekr har åtgärdat ett fel i en uppdatering',
                tekst: 'Fliken Feedback → hitta ärendet → ✓ Markera som löst → Löst i OTA.',
              },
              {
                naar: 'Samma fel är rapporterat två gånger (t.ex. på danska och svenska)',
                tekst:
                  'Fliken Feedback → ⋯ på det nyaste/minsta → 🔗 Slå ihop med... → välj originalet. Då samlas rösterna på ett ärende inför Zeekr.',
              },
              {
                naar: 'En tråd i ett modellforum ligger i fel ämne',
                tekst: 'Öppna tråden → 🔧 Moderering → välj rätt ämne → Flytta.',
              },
              {
                naar: 'En bild eller en video i ett inlägg ska bort, men resten får stå kvar',
                tekst: 'Öppna tråden → ✏️ Redigera på inlägget → ta bort bilden eller tryck Ta bort video → spara. Ska hela inlägget bort, använd 🗑 Ta bort med anledning.',
              },
              {
                naar: 'Du vill berätta något nytt för användarna',
                tekst:
                  'Forumet → Nytt från admin → skapa tråden → 📌 Fäst. En fäst tråd i Nytt från admin visas överst på startsidan under "Senaste i forumet" de första 7 dagarna efter att den skapades och försvinner sedan av sig själv. Är det viktigt: bocka i "Visa som meddelande högst upp på sidan" och välj en period - då ser alla inloggade en smal rad högst upp på alla sidor, tills de har öppnat tråden eller stängt raden. Inget skickas, och två meddelanden kan inte ligga i samma period. Stoppa det i tråden: ta bort bocken → Spara.',
              },
              {
                naar: 'En användare får inga notiser i telefonen',
                tekst:
                  'Be personen gå till Mitt garage → Notiser → Notiser i telefonen → slå på reglaget → Tillåt → Skicka testnotis. På iPhone fungerar det bara från ikonen på hemskärmen - ikonen har en egen inloggning, och det kräver iOS 16.4 eller senare. Den fästa guiden i Nytt från admin visar stegen.',
              },
              {
                naar: 'En användare vill inte ha notiser om en viss tråd eller ett visst ärende',
                tekst:
                  'Raden i själva tråden eller ärendet stänger av det (och slår på det igen). Det gäller både klockan och telefonen. I en tråd kommer svar direkt till personen ändå.',
              },
              {
                naar: 'En användare är fortfarande inloggad någonstans som hen inte kommer åt (t.ex. en såld telefon)',
                tekst:
                  'Mitt garage → Konto → Logga ut överallt loggar ut personen på alla enheter och stoppar notiserna i telefonen. Logga ut i menyn gäller bara den enhet man använder.',
              },
            ],
          },
        ],
      },
      {
        ikon: '📊',
        titel: 'Översikt (startsidan)',
        blokke: [
          {
            p: 'Startsidan i Verkstaden. Siffror för Feedback (ärenden, bekräftelser, öppna, lösta i OTA) och Forum (kategorier, trådar, inlägg), plus ett rutnät med genvägar till alla sidor. Bekräftelser räknar även rösterna från bugherrer.dk - "varav N på Zeekr Garage" är garagets egna. Ren översikt - du agerar inte här.',
          },
        ],
      },
      {
        ikon: '🗒️',
        titel: 'Feedback - ärenden',
        blokke: [
          {
            p: 'Alla ägarnas ärenden, sorterade med flest röster överst. Varje rad visar antal röster, rubrik, typ (fel eller önskemål), modell och ev. mjukvaruversion, samt en länk till kommentarerna om det finns några.',
          },
          { afsnit: 'Så gör du' },
          {
            liste: [
              {
                navn: 'Klassificera',
                tekst:
                  'De fyra rullgardinsmenyerna sätter Status, Allvar, Kategori och Språk (ärendets originalspråk - ändra det om den automatiska igenkänningen blev fel). Det sparas direkt. Norska ärenden står som Dansk med avsikt - rapporten till Zeekr finns bara på danska, svenska och engelska, och norska ligger närmast danska. Flyttas statusen framåt (t.ex. från Bekräftad till Skickad till Zeekr) eller sätts till Utrett, får rapportören, de som kommenterat och de med "jag med" en notis - ett steg bakåt ger ingen notis.',
              },
              {
                navn: 'Markera som löst',
                tekst:
                  'Tryck _✓ Markera som löst_ och välj antingen _Löst i OTA_ (Zeekr har åtgärdat det i en uppdatering) eller _💬 Utrett_ (avslutat utan OTA-fix, t.ex. ett missförstått ärende).',
              },
              {
                navn: 'Redigera',
                tekst: 'Under ⋯-menyn: ändra rubrik och beskrivning (t.ex. strama upp ett ärende före rapporten).',
              },
              {
                navn: 'Ta bort',
                tekst:
                  'Under ⋯-menyn, med en bekräftelse. Borttagningen går inte att ångra och tar även bort ärendets bilder.',
              },
              {
                navn: 'Slå ihop',
                tekst:
                  'Under ⋯-menyn på DUBBLETTEN: sök fram originalet (även på dansk/engelsk rubrik) och bekräfta. Röster flyttas med en per bil, kommentarer, bilder och OTA-svar flyttas, och dubbletten döljs överallt. Den står under _Ihopslagna dubbletter_ längst ned, där _↩ Ångra_ lägger tillbaka allt. Ett importerat bugherrer-ärende kan inte vara dubbletten före cutover.',
              },
            ],
          },
          { note: 'Fliken visar också "Senaste feedback-aktivitet" (nya ärenden och bekräftelser).' },
          {
            note: 'Överst: "Efter OTA" med tre listor utifrån ägarnas svar på "Finns kvar / Åtgärdat för mig" (frågan dyker upp av sig själv på öppna fel när en nyare OTA läggs in för modellen). "Många rapporterar åtgärdat" har en knapp till Löst i OTA. Siffran på Feedback-fliken är antalet på listorna. Svaren räknas inte som "jag med". Ovanför listorna: "Zeekr säger åtgärdat, ägarna säger nej" - fel som en admin har kopplat till en rad i en OTA-not (OTA-fliken), med raden och ägarnas siffror för just den versionen. Under 3 svar står det "för få svar än". Listan ändrar aldrig status på ärendet.',
          },
        ],
      },
      {
        ikon: '💬',
        titel: 'Forum - rapportkön',
        blokke: [
          {
            p: 'Högst upp på fliken Forum: innehåll som användare (eller senare AI) har flaggat. Varje kort visar om det är en tråd eller ett inlägg, anledningen, vem som rapporterade, författaren och ett utdrag.',
          },
          { afsnit: 'Tre val per rapport' },
          {
            liste: [
              {
                navn: '🗑 Ta bort tråd/inlägg',
                tekst:
                  'Välj en anledning (förvald till rapportens egen anledning) + ev. förtydligande, och tryck _Ta bort + meddela_. Tar bort innehållet, meddelar författaren och markerar rapporten som hanterad i ett svep.',
              },
              {
                navn: '🛡 Varna författaren',
                tekst:
                  'Anledning + förtydligande + _Skicka varning_. Skickar ett officiellt meddelande utan att ta bort innehållet.',
              },
              { navn: 'Avvisa rapport', tekst: 'Stänger rapporten utan åtgärd - t.ex. om den är ogrundad.' },
            ],
          },
          {
            note: 'En åtgärd hämtar kön på nytt, så den hanterade punkten försvinner. "Visa fler" hämtar nästa sida.',
          },
        ],
      },
      {
        ikon: '💬',
        titel: 'Forum - moderering av trådar och inlägg',
        blokke: [
          {
            p: 'Två kolumner - Trådar och Inlägg. Sök i rubrik eller författare, eller slå på _⚑ Kräver uppmärksamhet_ (trådar/inlägg med en öppen rapport eller skrivna av en användare som är spärrad just nu). "Visa fler" hämtar nästa 25. Åtgärderna slår igenom i forumet direkt.',
          },
          { afsnit: 'Trådar' },
          {
            liste: [
              {
                navn: '📌 Fäst / Ta bort fästning',
                tekst: 'Lägger tråden överst i sin kategori. 📌 vid rubriken = redan fäst. En fäst tråd i Nytt från admin visas dessutom överst på startsidan de första 7 dagarna.',
              },
              { navn: '🔒 Lås / Lås upp', tekst: 'Låser för nya svar. 🔒 vid rubriken = redan låst.' },
              { navn: '🗑 Ta bort tråd', tekst: 'Med anledning + meddelande till författaren.' },
            ],
          },
          { afsnit: 'Inlägg' },
          {
            liste: [
              {
                navn: '🗑 Ta bort',
                tekst:
                  'Med anledning + meddelande. Startinlägget kan inte tas bort för sig - använd "Ta bort tråd" i trådkolumnen.',
              },
            ],
          },
          {
            note: 'Fliken Forum har också "Senaste forumaktivitet" (nya trådar och svar) - en ren översikt, inga åtgärder.',
          },
        ],
      },
      {
        ikon: '🧵',
        titel: 'Forum - ämnen i modellforum',
        blokke: [
          { p: 'Varje modellforum (under Modellerne) är indelat i 10 fasta ämnen, så att det inte blir ett enda långt flöde. Man väljer ämne först och ser sedan trådarna i det. De allmänna rummen har inga ämnen.' },
          {
            liste: [
              { navn: 'Ny tråd', tekst: 'I ett modellforum måste man välja ett ämne innan tråden kan skapas.' },
              { navn: 'Flytta ämne', tekst: 'Ligger en tråd fel: öppna tråden → 🔧 Moderering → välj ämne → _Flytta_. Författaren kan också själv flytta sin tråd, men aldrig ta bort ämnet.' },
              { navn: 'Feedback hålls isär', tekst: 'Forumet har inget "jag med". Är en tråd egentligen ett fel, använd _→ Skapa som feedback_ på tråden.' },
            ],
          },
        ],
      },
      {
        ikon: '🔧',
        titel: 'Forum - moderering inne i forumet',
        blokke: [
          { p: 'Inne i en tråd ser du som moderator en 🔧 Moderering-rad under trådens innehåll, och extra knappar på varje inlägg.' },
          { afsnit: 'På tråden' },
          {
            liste: [
              { navn: '→ Skapa som feedback', tekst: 'Öppnar Rapportera ett fel ifyllt med trådens innehåll, så att ett riktigt fel hamnar på feedback-tavlan.' },
              { navn: '📌 Fäst / 🔒 Lås / 🗑 Ta bort tråd', tekst: 'Samma som på fliken Forum, bara direkt på tråden.' },
              { navn: 'Flytta ämne', tekst: 'Bara i modellforum - se kortet om ämnen.' },
            ],
          },
          { afsnit: 'På ett inlägg' },
          {
            liste: [
              { navn: '✏️ Redigera', tekst: 'Du kan redigera andras inlägg: texten, ta bort bilder och ta bort videon.' },
              { navn: '🗑 Ta bort', tekst: 'Med anledning + meddelande. Bilder och video försvinner med inlägget.' },
              { navn: '🧑 Ta bort avatar', tekst: 'Tar bort en olämplig profilbild, med anledning + meddelande.' },
            ],
          },
          { note: 'Videor konverteras efter uppladdning och visas med "Videon bearbetas ..." under tiden. Om en video inte kunde bearbetas ser bara författaren och teamet meddelandet.' },
        ],
      },
      {
        ikon: '🗂️',
        titel: 'Forum - kategorier',
        blokke: [
          {
            p: 'Skapa, byt namn, flytta mellan grupper, sortera och lås kategorier - direkt här, utan att gå in i databasen. (Redigeraren är på danska. Namn och beskrivning har fält för svenska, engelska och norska - är de tomma visas den danska texten, och "🌐 mangler sv/en/nb" visar var.)',
          },
          {
            liste: [
              { navn: 'Ny kategori', tekst: '"+ Ny kategori" under en grupp lägger den i just den gruppen.' },
              { navn: 'Ny grupp', tekst: '"+ Ny gruppe" längst ner skapar en helt ny grupp.' },
              {
                navn: 'Sortera + flytta',
                tekst:
                  'Pilarna sorterar om kategorin i gruppen; rullgardinsmenyn flyttar den till en annan grupp; pilarna vid gruppens rubrik sorterar om själva grupperna.',
              },
              {
                navn: 'Lås',
                tekst: 'I en låst kategori kan bara moderatorer starta trådar (t.ex. en anslagstavla).',
              },
              { navn: 'Ta bort', tekst: 'Bara möjligt när kategorin är tom - flytta eller ta bort trådarna först.' },
              {
                navn: 'Modellforum',
                tekst:
                  'Forum under Modellerne är fast kopplade till en bilmodell. De kan inte flyttas, och Modellerne kan inte få vanliga kategorier.',
              },
            ],
          },
        ],
      },
      {
        ikon: '📜',
        titel: 'Forum - regler',
        blokke: [
          {
            p: 'Forumets gemensamma spelregler. Redigera texten och spara - då slår den igenom på `/forum/regler` direkt. (Redigeraren är på danska. Under texten finns fält för svenska, engelska och norska - är de tomma ser svenska, engelska och norska läsare den danska texten.)',
          },
        ],
      },
      {
        ikon: '🚩',
        titel: 'Anmälningar - privata meddelanden',
        blokke: [
          {
            p: 'Meddelanden som någon har anmält - du ser bara det anmälda, inte övriga konversationer. Varje kort visar anmälaren, motiveringen och själva meddelandet.',
          },
          {
            liste: [
              { navn: 'Öppna konversationen', tekst: 'Hoppar till konversationen om du behöver sammanhanget.' },
              {
                navn: '✓ Markera som hanterad',
                tekst: 'Stänger anmälan (kan sättas tillbaka till "ny" igen).',
              },
              {
                navn: '🗑 Ta bort meddelande',
                tekst:
                  'Tar bort det anmälda meddelandet, med en bekräftelse. Anmälan finns kvar som historik.',
              },
              { navn: 'Visa alla / bara nya', tekst: 'Växlar mellan alla anmälningar och bara de ohanterade.' },
            ],
          },
        ],
      },
      {
        ikon: '📨',
        titel: 'Kontakt - privata förfrågningar',
        blokke: [
          {
            p: 'Meddelanden som inloggade ägare har skickat till teamet via kontaktsidan - t.ex. ett klagomål på en annan användare, säkerhet/personuppgifter eller något personligt. Bara teamet ser dem. Varje kort visar avsändare, ämne, meddelande och ev. en svarsadress.',
          },
          {
            liste: [
              {
                navn: '✓ Markera som hanterad',
                tekst:
                  'Hanterade förfrågningar ligger kvar nedtonade (kan sättas tillbaka till ohanterad). Ohanterade ligger överst.',
              },
              {
                navn: 'Svara',
                tekst: 'Klicka på e-postadressen om personen har angett en. Svara annars via ett privat meddelande.',
              },
            ],
          },
        ],
      },
      {
        ikon: '📮',
        titel: 'Rapport till Zeekr',
        blokke: [
          {
            p: 'Här samlas ägarnas ärenden i den rapport som är hela poängen med sajten. Överst ser du "Sedan senaste rapport" (hur mycket nytt som har kommit) och längst ner en logg över vem som har laddat ner rapporter. (Fliken är på danska; själva rapporten kan skapas på danska, engelska eller svenska.)',
          },
          { afsnit: 'Förhandsvisning' },
          {
            liste: [
              {
                navn: 'Välj urval',
                tekst:
                  'Antal (topp 20/50/100/alla), innehåll (fel, önskemål eller båda) och språk (danska, engelska, svenska).',
              },
              {
                navn: 'På/av',
                tekst:
                  '_Inkludér kommentarer_ (utan den markerade lösningen - Zeekr ska få felet, inte workarounden) och _Kun nye + eskalerende_.',
              },
              {
                navn: 'Forhåndsvis PDF / CSV',
                tekst: 'Hämtar rapporten utan att ändra något. Den får du använda fritt.',
              },
              {
                navn: '🔍 Test oversættelse',
                tekst:
                  'Kontrollerar att översättningen till engelska/svenska fungerar (LibreTranslate). Är den inte konfigurerad finns rapporterna bara på danska.',
              },
            ],
          },
          { note: 'Har ägarna svarat efter en OTA får felet en extra rad i rapporten (PDF, CSV och på fliken), t.ex. "Efter OS 3.0.5 (7GT): kvarstår hos 5, åtgärdat hos 2". Bara den nyaste versionen från OTA-sidan räknas. Är felet kopplat till en rad i en OTA-not och har minst 3 ägare svarat på den versionen med fler "finns kvar" än "åtgärdat", kommer även raden "Zeekr säger åtgärdat i OS 3.0.3 - ägarna säger nej (7 av 9)".' },
        ],
      },
      {
        ikon: '📈',
        titel: 'Aktivitet',
        blokke: [
          {
            p: 'Tillväxt och engagemang: unika aktiva användare per dag (röstade, rapporterade, skrev i forumet eller skickade ett meddelande) och nya användare per dag, de senaste 30 dagarna. En notis om deploy-tidpunkt pekar på de lugnaste timmarna. Ren översikt - inga åtgärder.',
          },
        ],
      },
      {
        ikon: '👥',
        titel: 'Behörigheter - användare och sanktioner',
        blokke: [
          {
            p: 'Översikt över alla registrerade användare. Sök på namn eller e-post, filtrera på roll och status (aktiv, avstängd, bannlyst) och sortera. Varje åtgärd ger användaren ett officiellt meddelande med anledningen och hamnar i loggen. Du kan inte sanktionera ditt eget konto, en admin eller superadmin.',
          },
          { afsnit: 'Åtgärder per användare' },
          {
            liste: [
              { navn: '🛡 Varna', tekst: 'En officiell varning med anledning, utan att spärra något.' },
              {
                navn: '⏸ Stäng av',
                tekst:
                  'Tillfällig skrivspärr - välj längd (1 till 90 dagar) + anledning. Användaren kan fortfarande läsa.',
              },
            ],
          },
          { note: 'Står författaren som "Ägare" utan namn har personen raderat sitt konto (Lämna garaget) eller blivit anonymiserad. Innehållet står kvar och kan modereras som allt annat, men kontot kan inte varnas eller stängas av.' },
          { note: 'Märket "Inte bekräftat" betyder att kontot aldrig har bekräftat sin e-post (t.ex. ett skrivfel). Bara en admin kan radera ett sådant konto, och det raderas automatiskt efter 7 dagar.' },
        ],
      },
    ],
  },
};
