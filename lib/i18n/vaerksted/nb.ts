// P77 N5: Værkstedets moderator-del på NORSK (bokmål). Typet ud fra da.ts;
// oversat fra den danske kilde, sv.ts som skabelon for form. Læses igennem af
// en nordmand i N6.
// Termer (som lib/i18n/nb.ts): Værkstedet = Verkstedet, melding (feedback) =
// innmelding, besked = melding, Anmeldelser = Rapportert, Adgange = Tilganger,
// suspendér = suspender, ban = utesteng, fastgør = fest, stab = teamet,
// dublet = duplikat, mig med = meg også, Manual = Håndbok.
// Kategori-/regel-editoren har (siden N4) felter til sv, en og nb - det siger
// den norske manual. Admin-delen forbliver dansk (U6).

import type { VOrdbog } from './da';

export const vnb: VOrdbog = {
  navn: 'Verkstedet',
  metaTitel: (side) => `${side} - Verkstedet`,

  ramme: {
    loggetIndSom: 'Logget inn som',
    tilForsiden: '← Til forsiden',
    logUd: 'Logg ut',
    tilbage: '← Tilbake til Oversikt',
  },

  roller: {
    superadmin: 'superadmin',
    admin: 'admin',
    moderator: 'moderator',
  },

  nav: {
    overblik: 'Oversikt',
    feedback: 'Feedback',
    rapport: 'Rapport',
    forum: 'Forum',
    links: 'Lenker',
    ota: 'OTA',
    anmeldelser: 'Rapportert',
    kontakt: 'Kontakt',
    aktivitet: 'Aktivitet',
    adgange: 'Tilganger',
    audit: 'Audit',
    manual: 'Håndbok',
    aabneRapporter: (n) => `${n} åpne forumrapporter`,
  },

  genveje: {
    titel: 'Snarveier',
    feedback: 'Moderer innmeldinger + opprydding',
    forum: 'Tråder, kategorier og regler',
    anmeldelser: 'Rapporterte private meldinger',
    kontakt: 'Private henvendelser til teamet',
    rapport: 'Sett sammen Zeekr-rapport (PDF/CSV)',
    aktivitet: 'Mønstre over tid',
    adgange: 'Brukere og roller',
    links: 'Nyttige lenker på /links',
  },

  overblik: {
    titel: 'Oversikt',
    aabn: (omraade) => `Åpne ${omraade}`,
    meldinger: 'Innmeldinger totalt',
    bekraeftelser: 'Bekreftelser totalt',
    herafLive: (n) => `herav ${n} på Zeekr Garage`,
    aabne: 'Åpne (ny + bekreftet)',
    loestIOta: 'Løst i OTA',
    kategorier: 'Kategorier',
    traade: 'Tråder',
    indlaeg: 'Innlegg',
  },

  faelles: {
    iAlt: (n) => `${n} totalt`,
    viser: (vist, total) => `Viser ${vist} av ${total}`,
    visFlere: 'Vis flere',
    ny: 'Ny',
    ejer: 'Eier',
    enEjer: 'En eier',
    fortryd: 'Avbryt',
    bekraeftSlet: 'Bekreft sletting',
    soeg: 'Søk',
    alle: 'Alle',
  },

  // P63
  otaSvar: {
    titel: 'Etter OTA: hva melder eierne?',
    intro: 'Eiernes svar på "Fortsatt der / Rettet for meg". Teller ikke som "meg også". Listene ser på den nyeste versjonen fra OTA-siden som er besvart, per innmelding og modell.',
    mangeRettet: 'Mange melder rettet',
    mangeRettetIntro: 'Kandidater til "Løst i OTA" (minst 3 rettet og flere rettet enn fortsatt der).',
    stadigDer: 'Fortsatt der',
    stadigDerIntro: 'Kandidater til neste Zeekr-rapport (minst 2 fortsatt der).',
    ikkeLagtInd: 'Versjoner eiere har meldt',
    ikkeLagtIndIntro: 'Skrevet av eiere, men står ikke på OTA-siden ennå. Legger du inn versjonen, kommer svarene med av seg selv.',
    ingen: 'Ingen akkurat nå.',
    tal: (stadig: number, rettet: number) => `fortsatt der ${stadig} · rettet ${rettet}`,
    svarPaa: (svar: number, meldinger: number) =>
      `${svar} ${svar === 1 ? 'svar' : 'svar'} på ${meldinger} ${meldinger === 1 ? 'innmelding' : 'innmeldinger'}`,
    loestIOta: 'Løst i OTA',
    markeret: 'Markert som løst i OTA.',
    badge: (n: number) => `${n} ${n === 1 ? 'nytt punkt' : 'nye punkter'} på listene etter OTA`,
    // P94c
    zeekrNej: 'Zeekr sier rettet, eierne sier nei',
    zeekrNejIntro:
      'Feil som er koblet til en linje i et OTA-notat (Verkstedet -> OTA). Kommer med i Zeekr-rapporten når minst 3 eiere har svart på den versjonen, og flere sier "fortsatt der" enn "rettet". Endrer aldri status på meldingen.',
    ejerneNej: (stadig: number, svar: number) => `eierne sier nei (${stadig} av ${svar})`,
    forFaa: (svar: number) => `for få svar ennå (${svar} av minst 3)`,
    ikkeNej: 'eierne sier ikke nei',
    linje: (nr: number) => `linje ${nr}`,
    ingenKoblet: 'Ingen åpne feil er koblet til et OTA-notat ennå.',
    ikkeNejTitel: (n: number) => `${n} koblet der eierne ikke sier nei`,
  },
  feedback: {
    alleMeldinger: 'Alle innmeldinger',
    senesteAktivitet: 'Siste feedback-aktivitet',
    aktivitetIntro: 'Nye innmeldinger og bekreftelser.',
    ingenAktivitet: 'Ingen feedback-aktivitet ennå.',
    ingenMeldinger: 'Ingen innmeldinger ennå.',
    flereHandlinger: 'Flere handlinger',
    titelPh: 'Tittel',
    beskrivelsePh: 'Beskrivelse',
    gem: 'Lagre',
    annuller: 'Avbryt',
    seKommentarer: 'Se kommentarer',
    svar: (n) => `${n} svar`,
    status: 'Status',
    alvor: 'Alvorlighet',
    kategori: 'Kategori',
    sprog: 'Språk',
    sprogTitle: 'Innmeldingens originalspråk - styrer oversettelsen av rapporten og titlene',
    ingenKategori: '- ingen -',
    sletSpoerg: 'Slette denne innmeldingen?',
    loestHvordan: 'Løst hvordan?',
    loestIOta: '✓ Løst i OTA',
    loestIOtaTitle: 'Zeekr har rettet det i en programvareoppdatering',
    afklaret: '💬 Avklart',
    afklaretTitle: 'Avsluttet uten OTA-fiks, f.eks. feilinformert bruker eller avklart i en kommentar',
    markerLoest: '✓ Merk som løst',
    rediger: '✏️ Rediger',
    slet: '🗑 Slett',
    // P43: slå sammen duplikater
    laegSammen: '🔗 Slå sammen med...',
    samlTitel: 'Legg denne innmeldingen inn under originalen',
    samlIntro:
      'Velg innmeldingen som skal beholdes. Stemmer (én per bil), kommentarer og bilder flyttes dit, originalen arver modellene, og denne innmeldingen skjules. Kan angres.',
    samlSoegPh: 'Søk etter originalen (tittel, også på de andre språkene)',
    samlIngenTraef: 'Ingen innmeldinger passer.',
    samlVaelg: 'Velg',
    samlBekraeft: (dublet, original) => `Legge "${dublet}" inn under "${original}"?`,
    samlKnap: '🔗 Slå sammen',
    samlImporteret:
      'Importert fra bugherrer - kan ikke være duplikatet før cutover. Legg i stedet den andre innmeldingen inn under denne.',
    stemmer: (n) => `${n} ${n === 1 ? 'stemme' : 'stemmer'}`,
    sammenlagtTitel: 'Sammenslåtte duplikater',
    sammenlagtIntro:
      'Duplikater som er lagt inn under en original. De er skjult overalt (tavla, søket, rapporten). Angre flytter stemmer, kommentarer, bilder og OTA-svar tilbake.',
    ingenSammenlagte: 'Ingen sammenslåtte duplikater.',
    dublet: 'Duplikat',
    original: 'Original',
    flyttet: (s, d, k, b, o, od) =>
      `${s} ${s === 1 ? 'stemme' : 'stemmer'} flyttet` +
      (d > 0 ? ` (${d} fra samme bil fjernet)` : '') +
      ` · ${k} ${k === 1 ? 'kommentar' : 'kommentarer'} · ${b} ${b === 1 ? 'bilde' : 'bilder'}` +
      ` · ${o} OTA-svar` +
      (od > 0 ? ` (${od} fra samme eier fjernet)` : ''),
    af: (navn, dato) => `${navn ?? 'Ukjent'} · ${dato}`,
    fortrydKnap: '↩ Angre',
    fortrydSpoerg: 'Angre sammenslåingen?',
  },

  aktivitetFeed: {
    nyMelding: 'Ny innmelding:',
    bekraeftelsePaa: 'Bekreftelse på',
    nyTraad: 'Ny tråd:',
    nytSvarI: 'Nytt svar i',
    enMelding: 'en innmelding',
    enTraad: 'en tråd',
    ingen: 'Ingen aktivitet ennå.',
  },

  forumSide: {
    rapporterTitel: 'Innkomne rapporter',
    ingenAabne: 'ingen åpne',
    aabne: (n) => `${n} åpne`,
    rapporterIntro:
      'Innhold som brukere (eller senere AI) har markert. Fjern tråden/innlegget med en grunn (forfatteren får en offisiell melding), advar forfatteren, eller avvis rapporten. En handling herfra markerer rapporten som håndtert.',
    modTitel: 'Forummoderering',
    modTaeller: (traade, indlaeg) => `${traade} tråder · ${indlaeg} innlegg`,
    modIntro:
      'Fest, lås eller fjern tråder og innlegg. Handlingene slår igjennom på forumet med en gang. Søk eller filtrer fram det som krever oppmerksomhet, og hent flere med "Vis flere".',
    aktivitetTitel: 'Siste forumaktivitet',
    aktivitetIntro: 'Nye tråder og svar på forumet.',
    ingenAktivitet: 'Ingen forumaktivitet ennå.',
  },

  forumMod: {
    harRapportTitle: 'Har en åpen rapport',
    rapportMaerke: '⚑ rapport',
    spaerretTitle: 'Forfatteren er sperret akkurat nå',
    spaerretMaerke: '🚫 sperret',
    fastgjort: 'Festet',
    laast: 'Låst',
    svar: (n) => `${n} svar`,
    visninger: (n) => (n === 1 ? '1 visning' : `${n} visninger`),
    fjernFastgoer: 'Løsne',
    fastgoer: '📌 Fest',
    laasOp: 'Lås opp',
    laas: '🔒 Lås',
    fjernTraad: '🗑 Fjern tråd',
    fjernTraadSubmit: 'Fjern tråd + gi beskjed',
    iTraad: 'i',
    aabning: '(åpningsinnlegg)',
    aabningsIndlaeg: 'Åpningsinnlegg - bruk "Fjern tråd"',
    fjern: '🗑 Fjern',
    fjernIndlaegSubmit: 'Fjern innlegg + gi beskjed',
    soegLabel: 'Søk i tittel eller forfatter',
    soegPh: 'f.eks. dekktrykk eller et navn',
    vis: 'Vis',
    kraeverOpm: '⚑ Krever oppmerksomhet',
    opmForklaring:
      '"Krever oppmerksomhet" = tråder/innlegg som enten har en åpen rapport, eller er skrevet av en bruker som er sperret akkurat nå.',
    traadeOverskrift: (vist, total) => `Tråder (viser ${vist} av ${total})`,
    indlaegOverskrift: (vist, total) => `Innlegg (viser ${vist} av ${total})`,
    ingenTraadeMatcher: 'Ingen tråder passer.',
    ingenTraade: 'Ingen tråder ennå.',
    ingenIndlaegMatcher: 'Ingen innlegg passer.',
    ingenIndlaeg: 'Ingen innlegg ennå.',
    visFlereTraade: 'Vis flere tråder',
    visFlereIndlaeg: 'Vis flere innlegg',
    kunneIkkeHenteTraade: 'Kunne ikke hente tråder.',
    kunneIkkeHenteIndlaeg: 'Kunne ikke hente innlegg.',
  },

  rapporter: {
    indlaeg: 'Innlegg',
    traad: 'Tråd',
    grund: (grund) => `Grunn: ${grund}`,
    aiFlag: 'AI-flagg',
    rapporteretAf: (navn) => `· rapportert av ${navn}`,
    alleredeFjernet: 'allerede fjernet',
    forfatter: (navn) => `· forfatter: ${navn}`,
    fjernIndlaeg: '🗑 Fjern innlegg',
    fjernTraad: '🗑 Fjern tråd',
    advarForfatter: '🛡 Advar forfatteren',
    afvis: 'Avvis rapport',
    fjernIndlaegSubmit: 'Fjern innlegg + gi beskjed',
    fjernTraadSubmit: 'Fjern tråd + gi beskjed',
    sendAdvarsel: 'Send advarsel',
    ingenAabne: 'Ingen åpne rapporter. 🎉',
    visFlere: 'Vis flere rapporter',
    kunneIkkeHente: 'Kunne ikke hente rapporter.',
  },

  anmeldelser: {
    titel: 'Rapporterte meldinger',
    intro:
      'Rapporterte private meldinger. Du ser bare det noen har rapportert - ikke andre samtaler. Merk som håndtert, eller slett en melding som bryter reglene.',
    haandteret: 'Håndtert',
    anmeldtAf: (navn, tid) => `Rapportert av ${navn} · ${tid}`,
    begrundelse: 'Begrunnelse:',
    ingenBegrundelse: 'Ingen begrunnelse oppgitt.',
    skrev: (navn) => `${navn} skrev`,
    beskedSlettet: 'Meldingen er slettet. Rapporten blir stående som historikk.',
    helSamtale: 'Hele samtalen er rapportert (ingen enkelt melding utpekt).',
    aabnSamtale: 'Åpne samtalen',
    markerNy: 'Merk som ny',
    markerHaandteret: '✓ Merk som håndtert',
    sletBesked: '🗑 Slett melding',
    nye: (n) => `${n} nye`,
    haandterede: (n) => `${n} håndterte`,
    visKunNye: 'Vis bare nye',
    visAlle: 'Vis alle',
    ingenEndnu: 'Ingen rapporterte meldinger ennå.',
    ingenNye: 'Ingen nye rapporter. Alt er håndtert. 👍',
  },

  kontakt: {
    henvendelser: 'Henvendelser',
    ingenEndnuTaeller: 'ingen ennå',
    intro:
      'Private meldinger fra eiere via Kontakt-siden - klage på en bruker, sikkerhet/personopplysninger eller noe personlig. Ses bare av teamet.',
    behandlet: 'Behandlet',
    markerUbehandlet: '↩ Merk som ubehandlet',
    markerBehandlet: '✓ Merk som behandlet',
    visFlere: 'Vis flere henvendelser',
    ingen: 'Ingen henvendelser ennå. 🎉',
    kunneIkkeHente: 'Kunne ikke hente henvendelser.',
  },

  aktivitet: {
    titel: 'Aktivitet',
    intro:
      'Vekst og engasjement - unike aktive brukere og nye brukere per dag, siste 30 dager (dansk tid).',
    aktive30: 'Aktive (30 dager)',
    nye30: 'Nye brukere (30 dager)',
    brugereIAlt: 'Brukere totalt',
    aktivePrDag: 'Aktive brukere per dag',
    aktiveForklaring:
      'Unike brukere som gjorde noe den dagen: stemte, meldte inn, skrev i forumet (tråd eller svar) eller sendte en melding.',
    ingenData: 'Ingen registrert aktivitet i perioden ennå.',
    nyePrDag: 'Nye brukere per dag',
    nyeForklaring: 'Registreringer (opprettede profiler).',
    iDag: 'i dag',
    deploy: (roligst, travlest) =>
      `🔧 Deploy-tidspunkt: roligst rundt kl. ${roligst}${
        travlest ? ` (travlest kl. ${travlest})` : ''
      } - de stille timene er tryggest å deploye i (kort nedetid rammer færrest).`,
    // P89: slettede konti (forladt garagen / anonymiseret / aldrig bekræftet).
    slettede: {
      titel: 'Slettede kontoer',
      intro: 'Bare tall, ingen navn. Det de har skrevet, står fortsatt - uten navn.',
      selv: 'Forlot garasjen selv',
      stab: 'Anonymisert av teamet',
      ubekraeftet: 'Aldri bekreftet - fjernet',
      ubekraeftetNote: 'Automatisk etter 7 dager eller med Slett konto.',
      iAlt: 'totalt',
      sidste30: (n) => `${n} siste 30 dager`,
      prUge: 'Per uke',
      prMaaned: 'Per måned',
      uge: 'Uke',
      ugeNr: (nr) => `Uke ${nr}`,
      maaned: 'Måned',
      kolSelv: 'Forlot selv',
      kolStab: 'Anonymisert',
      kolUbekraeftet: 'Ubekreftet',
      fejl: 'Tallene kunne ikke hentes akkurat nå. Prøv å laste inn siden på nytt.',
      locale: 'nb-NO',
    },
    serverNote:
      '💡 Dette er fellesskapets aktivitet (brukere som bruker siden) - ikke serverens CPU/minne. Den faktiske serverbelastningen ser du i Coolifys egen overvåking av applikasjonen.',
  },

  brugere: {
    adgangeTitel: 'Tilganger',
    titel: 'Brukere',
    intro: (erAdmin) =>
      `Oversikt over alle registrerte brukere. Søk og filtrer, og gjør noe med en bruker: advar eller suspender${
        erAdmin ? ', utesteng, opphev eller anonymiser' : ''
      }. Hver handling gir brukeren en offisiell melding med grunnen og havner i modereringsloggen.`,
    dage: (n) => (n === 1 ? '1 dag' : `${n} dager`),
    aktiv: 'Aktiv',
    suspenderetTil: (dato) => `Suspendert til ${dato}`,
    suspenderet: 'Suspendert',
    anonymiseret: 'Anonymisert',
    bannet: 'Utestengt',
    ingenRolle: 'ingen rolle',
    anonymiseretNavn: '(anonymisert)',
    dig: '(deg)',
    oprettet: (tid) => `opprettet ${tid}`,
    sidstLogget: (tid) => `sist logget inn ${tid}`,
    aldrigLogget: 'aldri logget inn',
    advar: '🛡 Advar',
    suspender: '⏸ Suspender',
    ban: '⛔ Utesteng',
    ophaev: '✓ Opphev sperringen',
    anonymiser: '👤 Anonymiser',
    egenKonto: 'Du kan ikke sanksjonere din egen konto.',
    maalErAdmin: 'En admin kan ikke sanksjoneres - fjern admin-rollen først.',
    kontoAnonymiseret: 'Kontoen er anonymisert.',
    sendAdvarsel: 'Send advarsel',
    varighed: 'Varighet:',
    suspenderSubmit: 'Suspender + gi beskjed',
    banForklaring:
      'Permanent skrivesperre. Brukeren kan fortsatt lese, men ikke bidra. Kan oppheves igjen.',
    banSubmit: 'Utesteng + gi beskjed',
    anonymForklaring: 'Sletter personopplysninger (navn, e-post, VIN/notater) og sperrer permanent.',
    anonymForklaring2:
      'Biler, bekreftelser og foruminnlegg beholdes (de er QA-signalet) - men vises uten forfatter. Handlingen kan ikke angres.',
    anonymSubmit: 'Anonymiser personen',
    navnEllerEmail: 'Navn eller e-post',
    soegPh: 'f.eks. Mette eller mette@...',
    rolle: 'Rolle',
    udenRolle: 'Uten rolle',
    rolleModerator: 'Moderator',
    rolleAdmin: 'Admin',
    status: 'Status',
    sorter: 'Sorter',
    nyeste: 'Nyeste',
    sidstAktive: 'Sist aktive',
    navn: 'Navn',
    ingenMatcher: 'Ingen brukere passer.',
    kunneIkkeHente: 'Kunne ikke hente brukere.',
    // P75: ubekreftet konto
    ikkeBekraeftet: 'Ikke bekreftet',
    slettesOm: (n) =>
      n <= 0 ? 'Slettes automatisk i dag' : n === 1 ? 'Slettes automatisk om 1 dag' : `Slettes automatisk om ${n} dager`,
    slettesIkke: 'Slettes ikke automatisk (har innhold eller en rolle)',
    paamindelseSendt: (dato) => `Påminnelse sendt ${dato}`,
    ingenPaamindelse: 'Ingen påminnelse ennå',
    sletKonto: '🗑 Slett konto',
    sletForklaring:
      'Kontoen har aldri bekreftet e-posten sin og har ikke noe innhold. Den slettes helt (navn, e-post og bil fra registreringen) og kan ikke gjenopprettes. E-posten kan brukes til en ny konto etterpå.',
    sletSubmit: 'Ja, slett kontoen',
    sletAnnuller: 'Avbryt',
  },

  fejl: {
    ingenAdgang: 'Du har ikke tilgang til å gjøre det.',
    ugyldigStatus: 'Ugyldig status.',
    ugyldigAlvor: 'Ugyldig alvorlighet.',
    ugyldigKategori: 'Ugyldig kategori.',
    ugyldigtSprog: 'Ugyldig språk.',
    tomTitel: 'Tittelen kan ikke være tom.',
    ugyldigGrund: 'Ugyldig grunn.',
    ugyldigeDage: 'Antall dager må være mellom 1 og 3650.',
    egenKonto: 'Du kan ikke sanksjonere din egen konto.',
    maalErAdmin: 'En admin eller superadmin kan ikke sanksjoneres - fjern rollen først.',
    brugerFindesIkke: 'Brukeren finnes ikke.',
    henvendelseFindesIkke: 'Henvendelsen finnes ikke lenger.',
    meldingFindesIkke: 'Innmeldingen finnes ikke lenger.',
    samlSelv: 'En innmelding kan ikke slås sammen med seg selv.',
    samlImporteret: 'En importert bugherrer-innmelding kan ikke være duplikatet før cutover.',
    samlAllerede: 'Innmeldingen er allerede slått sammen.',
    samlOriginalSkjult: 'Originalen er selv slått sammen med en annen innmelding - velg den i stedet.',
    samlHarIndlagte: 'Denne innmeldingen har selv fått duplikater lagt inn - angre dem først, eller bruk den som original.',
    samlTypeForskel: 'En feil og et ønske kan ikke slås sammen.',
    sammenlaegningFindesIkke: 'Sammenslåingen finnes ikke lenger.',
    alleredeFortrudt: 'Sammenslåingen er allerede angret.',
    fortrydManuelt: 'Duplikatet peker ikke lenger på originalen - angre manuelt.',
    kanIkkeSlettes: 'Kontoen kan ikke slettes lenger - den er bekreftet, har fått innhold eller en rolle. Bruk Anonymiser i stedet.',
    nogetGikGalt: 'Noe gikk galt. Prøv igjen.',
  },

  manual: {
    titel: 'Håndbok',
    intro: 'Oppslagsverk for hvordan Verkstedet virker - flate for flate.',
    adminManual: 'Admin-håndbok',
    modManual: 'Moderatorhåndbok',
    serAdmin: 'Du ser admin-håndboken - alt i Verkstedet (på dansk).',
    serMod: 'Du ser moderatorhåndboken - akkurat det en moderator ser. Fin til opplæring.',
    kort: [
      {
        ikon: '🚗',
        titel: 'Hva er Zeekr Garage',
        blokke: [
          {
            p: 'Zeekr Garage er et uavhengig, uoffisielt fellesskap for Zeekr-eiere i Norden. Siden har to halvdeler: **feedback-tavla**, der eiere melder inn feil og ønsker (en _innmelding_) og andre trykker "meg også" for å gi sin stemme, og **forumet**, der man prater (tråder og svar).',
          },
          {
            p: 'Poenget med det hele: de beste, mest bekreftede innmeldingene samles i en **rapport til Zeekr** - profesjonell, strukturert eier-feedback. Jo ryddigere og mer saklig tavla og forumet er, desto sterkere står den rapporten. Det er dét moderering er til for - ikke å patruljere, men å holde signalet skarpt.',
          },
          { p: '**Verkstedet** (her) er bak kulissene, der det arbeidet skjer.' },
          {
            liste: [
              {
                navn: 'Hvor forumrapportene kommer fra',
                tekst:
                  'Brukerne trykker ⚑ ute på selve forumet; det markerte innholdet havner i rapportkøen øverst på Forum-fanen. (Ikke bland de to slags "rapport": en _forumrapport_ er en rapport fra en bruker - _rapporten til Zeekr_ er den samlede feedbacken som sendes videre.)',
              },
            ],
          },
        ],
      },
      {
        ikon: '🧭',
        titel: 'Slik henger Verkstedet sammen',
        blokke: [
          {
            p: 'Verkstedet er bak kulissene på Zeekr Garage - her holder vi forumet og innmeldingene saklige og brukbare, så feedbacken eierne gir, blir til en sterk rapport til Zeekr.',
          },
          {
            p: 'Som moderator håndterer du det daglige: forumrapporter, tråder og innlegg, rapporterte meldinger, private henvendelser, innmeldinger og advarsler/suspensjoner. Denne håndboken dekker alt.',
          },
          {
            liste: [
              {
                navn: 'Navigasjon',
                tekst:
                  'Fanene øverst følger flatene: Oversikt, Feedback, Rapport, Forum, Rapportert, Kontakt, Aktivitet, Tilganger og Håndbok. Forum-fanen får et lite kobbertall når det finnes åpne rapporter, og Feedback-fanen når eierne har svart etter en OTA.',
              },
              {
                navn: 'Grunnregel',
                tekst:
                  'Hver handling som rammer en bruker - fjerning med grunn, advarsel, suspensjon - sender personen en offisiell melding med grunnen (under bjella - og på telefonen, hvis personen har slått det på) og havner i modereringsloggen. Ingen stille fjerninger.',
              },
              {
                navn: 'Varsler til deg',
                tekst:
                  'Nye forumrapporter og nye henvendelser via Kontakt gir deg et varsel under bjella. Vil du også ha dem på telefonen, slår du det på under Min garasje → Varsler → Varsler på telefonen.',
              },
              {
                navn: 'Grunner',
                tekst:
                  'De faste grunnene er Duplikat, Tone / personangrep, Utenfor emnet, Spam og Annet. Du kan alltid utdype i fritekstfeltet.',
              },
              {
                navn: 'Språk',
                tekst:
                  'Verkstedet følger språket ditt (velges i bunnteksten eller i Min garasje → Konto → Språk). Brukernes innhold - innmeldinger, innlegg, meldinger, henvendelser - står på språket det er skrevet på. Rapport-fanen er bare på dansk. Kategori- og regelredigeringen på Forum-fanen er på dansk, men har felter for svensk, engelsk og norsk.',
              },
            ],
          },
        ],
      },
      {
        ikon: '🧰',
        titel: 'Typiske situasjoner - slik gjør du',
        blokke: [
          {
            p: 'Fra "det skjer" til "hvor + hva". Mangler du detaljene, står de under den enkelte flaten lenger nede.',
          },
          {
            situationer: [
              {
                naar: 'Et innlegg eller en tråd er stygt eller et personangrep',
                tekst:
                  'Er det allerede rapportert: Forum-fanen → rapportkøen øverst → 🗑 Fjern med grunn (eller 🛡 Advar forfatteren). Ellers: Forummoderering → søk fram tråden/innlegget → 🗑 Fjern med grunn. Forfatteren får automatisk en melding.',
              },
              {
                naar: 'En bruker spammer eller gir seg ikke',
                tekst:
                  'Tilganger → finn brukeren → 🛡 Advar først; fortsetter det, ⏸ Suspender (velg antall dager).',
              },
              {
                naar: 'To tråder om samme feil (duplikat)',
                tekst:
                  'Forummoderering → Fjern den ene med grunn = Duplikat, og skriv lenken til originalen i utdyp-feltet.',
              },
              {
                naar: 'En privat melding er rapportert',
                tekst:
                  'Rapportert-fanen → les den → ✓ Merk som håndtert, eller 🗑 Slett melding hvis den bryter reglene.',
              },
              {
                naar: 'En eier har skrevet til teamet via Kontakt',
                tekst:
                  'Kontakt-fanen → les henvendelsen, svar eventuelt via e-postlenken (hvis personen har oppgitt en e-post) → ✓ Merk som behandlet.',
              },
              {
                naar: 'En innmelding er klassifisert feil eller må strammes opp',
                tekst:
                  'Feedback-fanen → endre Status/Alvorlighet/Kategori/Språk på raden, eller ✏️ Rediger tittel og beskrivelse under ⋯-menyen.',
              },
              {
                naar: 'Zeekr har rettet en feil i en oppdatering',
                tekst: 'Feedback-fanen → finn innmeldingen → ✓ Merk som løst → Løst i OTA.',
              },
              {
                naar: 'Samme feil er meldt inn to ganger (f.eks. på dansk og svensk)',
                tekst:
                  'Feedback-fanen → ⋯ på den nyeste/minste → 🔗 Slå sammen med... → velg originalen. Da samles stemmene på én innmelding overfor Zeekr.',
              },
              {
                naar: 'En tråd i et modellforum ligger i feil emne',
                tekst: 'Åpne tråden → 🔧 Moderering → velg riktig emne → Flytt.',
              },
              {
                naar: 'Et bilde eller en video i et innlegg må bort, men resten kan bli',
                tekst: 'Åpne tråden → ✏️ Rediger på innlegget → fjern bildet eller trykk Fjern video → lagre. Skal hele innlegget bort, bruk 🗑 Fjern med grunn.',
              },
              {
                naar: 'Du vil fortelle brukerne om noe nytt',
                tekst:
                  'Forumet → Nytt fra admin → opprett tråden → 📌 Fest. En festet tråd i Nytt fra admin står øverst på forsiden under "Nyeste i forumet" de første 7 dagene etter at den ble opprettet, og faller deretter ut av seg selv. Er det viktig: huk av for "Vis som melding øverst på siden" og velg en periode - da ser alle innloggede en smal linje øverst på alle sider, til de har åpnet tråden eller lukket linjen. Ingenting sendes, og to meldinger kan ikke ligge i samme periode. Stopp den i tråden: fjern haken → Lagre.',
              },
              {
                naar: 'En bruker får ikke varsler på telefonen',
                tekst:
                  'Be dem gå til Min garasje → Varsler → Varsler på telefonen → slå på bryteren → Tillat → Send testvarsel. På iPhone virker det bare fra ikonet på hjemskjermen - ikonet har sin egen innlogging, og det krever iOS 16.4 eller nyere. Den festede guiden i Nytt fra admin viser trinnene.',
              },
              {
                naar: 'En bruker vil ikke ha varsler om en bestemt tråd eller innmelding',
                tekst:
                  'Linjen på selve tråden eller innmeldingen slår det av (og på igjen). Det gjelder både bjella og telefonen. I en tråd kommer svar direkte til personen fortsatt gjennom.',
              },
              {
                naar: 'En bruker er fortsatt logget inn et sted de ikke kommer til (f.eks. en solgt telefon)',
                tekst:
                  'Min garasje → Konto → Logg ut overalt logger dem ut på alle enheter og stopper varslene på telefonen. Logg ut i menyen gjelder bare enheten man står på.',
              },
            ],
          },
        ],
      },
      {
        ikon: '📊',
        titel: 'Oversikt (forsiden)',
        blokke: [
          {
            p: 'Landingssiden i Verkstedet. Talltavler for Feedback (innmeldinger, bekreftelser, åpne, løst i OTA) og Forum (kategorier, tråder, innlegg), pluss et rutenett med snarveier til alle flatene. Bekreftelser teller også med stemmene fra bugherrer.dk - "herav N på Zeekr Garage" er garasjens egne. Ren oversikt - du gjør ingenting her.',
          },
        ],
      },
      {
        ikon: '🗒️',
        titel: 'Feedback - innmeldinger',
        blokke: [
          {
            p: 'Alle eiernes innmeldinger, sortert med flest stemmer øverst. Hver rad viser stemmetall, tittel, type (feil eller ønske), modell og eventuelt programvareversjon, og en lenke til kommentarene hvis det finnes noen.',
          },
          { afsnit: 'Slik gjør du' },
          {
            liste: [
              {
                navn: 'Klassifiser',
                tekst:
                  'De fire nedtrekksmenyene setter Status, Alvorlighet, Kategori og Språk (innmeldingens originalspråk - endre det hvis den automatiske gjenkjenningen bommet). Det lagres med en gang. Norske innmeldinger står som Dansk med vilje - rapporten til Zeekr finnes bare på dansk, svensk og engelsk, og norsk ligger nærmest dansk. Flyttes statusen fremover (f.eks. fra Bekreftet til Sendt til Zeekr) eller settes til Avklart, får den som meldte, de som har kommentert og de med "meg også" et varsel - et steg tilbake gir ikke varsel.',
              },
              {
                navn: 'Merk som løst',
                tekst:
                  'Trykk _✓ Merk som løst_ og velg enten _Løst i OTA_ (Zeekr har rettet det i en oppdatering) eller _💬 Avklart_ (avsluttet uten OTA-fiks, f.eks. en misforstått innmelding).',
              },
              {
                navn: 'Rediger',
                tekst: 'Under ⋯-menyen: endre tittel og beskrivelse (f.eks. stramme opp en innmelding før rapporten).',
              },
              {
                navn: 'Slett',
                tekst:
                  'Under ⋯-menyen, med en bekreftelse. Slettingen kan ikke gjøres om og fjerner også innmeldingens bilder.',
              },
              {
                navn: 'Slå sammen',
                tekst:
                  'Under ⋯-menyen på DUPLIKATET: søk fram originalen (også på svensk/engelsk tittel) og bekreft. Stemmer flyttes med én per bil, kommentarer, bilder og OTA-svar flyttes, og duplikatet skjules overalt. Det står under _Sammenslåtte duplikater_ nederst, der _↩ Angre_ legger alt tilbake. En importert bugherrer-innmelding kan ikke være duplikatet før cutover.',
              },
            ],
          },
          { note: 'Fanen viser også "Siste feedback-aktivitet" (nye innmeldinger og bekreftelser).' },
          {
            note: 'Øverst: "Etter OTA" med tre lister ut fra eiernes svar på "Fortsatt der / Rettet for meg" (spørsmålet kommer av seg selv på åpne feil når det legges inn en nyere OTA for modellen). "Mange melder rettet" har en knapp til Løst i OTA. Tallet på Feedback-fanen er antallet på listene. Svarene teller ikke som "meg også". Over listene: "Zeekr sier rettet, eierne sier nei" - feil som en admin har koblet til en linje i et OTA-notat (OTA-fanen), med linjen og eiernes tall for akkurat den versjonen. Under 3 svar står det "for få svar ennå". Listen endrer aldri status på meldingen.',
          },
        ],
      },
      {
        ikon: '💬',
        titel: 'Forum - rapportkøen',
        blokke: [
          {
            p: 'Øverst på Forum-fanen: innhold som brukere (eller senere AI) har markert. Hvert kort viser om det er en tråd eller et innlegg, grunnen, hvem som rapporterte, forfatteren og et utdrag.',
          },
          { afsnit: 'Tre valg per rapport' },
          {
            liste: [
              {
                navn: '🗑 Fjern tråd/innlegg',
                tekst:
                  'Velg en grunn (forhåndsvalgt til rapportens egen) + eventuelt utdyp, og trykk _Fjern + gi beskjed_. Fjerner innholdet, gir forfatteren beskjed og markerer rapporten som håndtert i én operasjon.',
              },
              {
                navn: '🛡 Advar forfatteren',
                tekst: 'Grunn + utdyp + _Send advarsel_. Sender en offisiell melding uten å fjerne innholdet.',
              },
              { navn: 'Avvis rapport', tekst: 'Lukker rapporten uten handling - f.eks. hvis den er grunnløs.' },
            ],
          },
          {
            note: 'En handling henter køen på nytt, så det håndterte punktet faller ut. "Vis flere" henter neste side.',
          },
        ],
      },
      {
        ikon: '💬',
        titel: 'Forum - moderering av tråder og innlegg',
        blokke: [
          {
            p: 'To kolonner - Tråder og Innlegg. Søk i tittel eller forfatter, eller slå på _⚑ Krever oppmerksomhet_ (tråder/innlegg med en åpen rapport, eller skrevet av en bruker som er sperret akkurat nå). "Vis flere" henter de neste 25. Handlingene slår igjennom på forumet med en gang.',
          },
          { afsnit: 'Tråder' },
          {
            liste: [
              {
                navn: '📌 Fest / Løsne',
                tekst: 'Setter tråden øverst i kategorien sin. 📌 ved tittelen = allerede festet. En festet tråd i Nytt fra admin står dessuten øverst på forsiden de første 7 dagene.',
              },
              { navn: '🔒 Lås / Lås opp', tekst: 'Låser for nye svar. 🔒 ved tittelen = allerede låst.' },
              { navn: '🗑 Fjern tråd', tekst: 'Med grunn + melding til forfatteren.' },
            ],
          },
          { afsnit: 'Innlegg' },
          {
            liste: [
              {
                navn: '🗑 Fjern',
                tekst:
                  'Med grunn + melding. Åpningsinnlegget kan ikke fjernes alene - bruk "Fjern tråd" i trådkolonnen.',
              },
            ],
          },
          {
            note: 'Forum-fanen har også "Siste forumaktivitet" (nye tråder og svar) - ren oversikt, ingen handlinger.',
          },
        ],
      },
      {
        ikon: '🧵',
        titel: 'Forum - emner i modellforaene',
        blokke: [
          { p: 'Hvert modellforum (under Modellene) er delt i 10 faste emner, så det ikke blir én lang strøm. Man velger emne først og ser så trådene i det. De generelle rommene har ingen emner.' },
          {
            liste: [
              { navn: 'Ny tråd', tekst: 'I et modellforum må man velge et emne før tråden kan opprettes.' },
              { navn: 'Flytt emne', tekst: 'Ligger en tråd feil: åpne tråden → 🔧 Moderering → velg emne → _Flytt_. Forfatteren kan også flytte tråden sin selv, men aldri fjerne emnet.' },
              { navn: 'Feedback er adskilt', tekst: 'Forumet har ingen "meg også". Er en tråd egentlig en feil, bruk _→ Opprett som feedback_ på tråden.' },
            ],
          },
        ],
      },
      {
        ikon: '🔧',
        titel: 'Forum - moderering inne på forumet',
        blokke: [
          { p: 'Inne i en tråd ser du som moderator en 🔧 Moderering-linje under trådens innhold, og ekstra knapper på hvert innlegg.' },
          { afsnit: 'På tråden' },
          {
            liste: [
              { navn: '→ Opprett som feedback', tekst: 'Åpner Meld inn en feil, utfylt med trådens innhold, så en virkelig feil havner på feedback-tavla.' },
              { navn: '📌 Fest / 🔒 Lås / 🗑 Fjern tråd', tekst: 'Det samme som på Forum-fanen, bare direkte på tråden.' },
              { navn: 'Flytt emne', tekst: 'Bare i modellforaene - se kortet om emner.' },
            ],
          },
          { afsnit: 'På et innlegg' },
          {
            liste: [
              { navn: '✏️ Rediger', tekst: 'Du kan redigere andres innlegg: teksten, fjerne bilder og fjerne videoen.' },
              { navn: '🗑 Fjern', tekst: 'Med grunn + melding. Bilder og video forsvinner med innlegget.' },
              { navn: '🧑 Fjern avatar', tekst: 'Fjerner et upassende profilbilde, med grunn + melding.' },
            ],
          },
          { note: 'Videoer kodes om etter opplasting og vises med "Videoen behandles ..." imens. Kunne en video ikke behandles, ser bare forfatteren og teamet beskjeden.' },
        ],
      },
      {
        ikon: '🗂️',
        titel: 'Forum - kategorier',
        blokke: [
          {
            p: 'Opprett, gi nytt navn, flytt mellom grupper, sorter og lås kategorier - direkte her, uten å gå inn i databasen. (Redigeringen er på dansk. Navn og beskrivelse har felter for svensk, engelsk og norsk - står de tomme, vises den danske teksten, og "🌐 mangler sv/en/nb" viser hvor.)',
          },
          {
            liste: [
              { navn: 'Ny kategori', tekst: '"+ Ny kategori" under en gruppe legger den i akkurat den gruppen.' },
              { navn: 'Ny gruppe', tekst: '"+ Ny gruppe" nederst lager en helt ny gruppe.' },
              {
                navn: 'Sorter + flytt',
                tekst:
                  'Pilene sorterer kategorien i gruppen; nedtrekksmenyen flytter den til en annen gruppe; pilene ved gruppeoverskriften sorterer selve gruppene.',
              },
              {
                navn: 'Lås',
                tekst: 'I en låst kategori kan bare moderatorer starte tråder (f.eks. en oppslagstavle).',
              },
              { navn: 'Slett', tekst: 'Bare mulig når kategorien er tom - flytt eller fjern trådene først.' },
              {
                navn: 'Modellfora',
                tekst:
                  'Fora under Modellene er fast koblet til en bilmodell. De kan ikke flyttes, og Modellene kan ikke få vanlige kategorier.',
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
            p: 'Forumets felles spilleregler. Rediger teksten og lagre - da slår den igjennom på `/forum/regler` med en gang. (Redigeringen er på dansk. Under teksten finnes felter for svensk, engelsk og norsk - står de tomme, ser lesere på de språkene den danske teksten.)',
          },
        ],
      },
      {
        ikon: '🚩',
        titel: 'Rapportert - private meldinger',
        blokke: [
          {
            p: 'Meldinger som noen har rapportert - du ser bare det rapporterte, ikke de andre samtalene. Hvert kort viser hvem som rapporterte, begrunnelsen og selve meldingen.',
          },
          {
            liste: [
              { navn: 'Åpne samtalen', tekst: 'Hopper til samtalen hvis du trenger sammenhengen.' },
              { navn: '✓ Merk som håndtert', tekst: 'Lukker rapporten (kan settes tilbake til "ny" igjen).' },
              {
                navn: '🗑 Slett melding',
                tekst:
                  'Fjerner den rapporterte meldingen, med en bekreftelse. Rapporten blir stående som historikk.',
              },
              { navn: 'Vis alle / bare nye', tekst: 'Bytter mellom alle rapporter og bare de ubehandlede.' },
            ],
          },
        ],
      },
      {
        ikon: '📨',
        titel: 'Kontakt - private henvendelser',
        blokke: [
          {
            p: 'Meldinger som innloggede eiere har sendt til teamet via Kontakt-siden - f.eks. en klage på en annen bruker, sikkerhet/personopplysninger eller noe personlig. Bare teamet ser dem. Hvert kort viser avsender, emne, melding og eventuelt en svar-e-post.',
          },
          {
            liste: [
              {
                navn: '✓ Merk som behandlet',
                tekst:
                  'Behandlede henvendelser blir stående nedtonet (kan settes tilbake til ubehandlet). Ubehandlede står øverst.',
              },
              { navn: 'Svar', tekst: 'Klikk på e-postadressen hvis personen har oppgitt en. Ellers svarer du via en privat melding.' },
            ],
          },
        ],
      },
      {
        ikon: '📮',
        titel: 'Rapport til Zeekr',
        blokke: [
          {
            p: 'Her samles eiernes innmeldinger i rapporten som er hele poenget med siden. Øverst ser du "Siden sidste rapport" (hvor mye nytt som har kommet) og nederst en logg over hvem som har lastet ned rapporter. (Fanen er på dansk; selve rapporten kan lages på dansk, engelsk eller svensk.)',
          },
          { afsnit: 'Forhåndsvisning' },
          {
            liste: [
              {
                navn: 'Velg utvalg',
                tekst:
                  'Antall (topp 20/50/100/alle), innhold (feil, ønsker eller begge) og språk (dansk, engelsk, svensk).',
              },
              {
                navn: 'Av/på',
                tekst:
                  '_Inkludér kommentarer_ (uten den markerte løsningen - Zeekr skal ha feilen, ikke den midlertidige løsningen) og _Kun nye + eskalerende_.',
              },
              {
                navn: 'Forhåndsvis PDF / CSV',
                tekst: 'Henter rapporten uten å endre noe. Den kan du bruke fritt.',
              },
              {
                navn: '🔍 Test oversættelse',
                tekst:
                  'Sjekker at oversettelsen til engelsk/svensk virker (LibreTranslate). Er den ikke satt opp, finnes rapportene bare på dansk.',
              },
            ],
          },
          { note: 'Har eierne svart etter en OTA, får feilen en ekstra linje i rapporten (PDF, CSV og på fanen), f.eks. "Efter OS 3.0.5 (7GT): stadig til stede hos 5, rettet hos 2". Bare den nyeste versjonen fra OTA-siden teller med. Er feilen koblet til en linje i et OTA-notat, og har minst 3 eiere svart på den versjonen med flere "fortsatt der" enn "rettet", kommer også linjen "Zeekr siger rettet i OS 3.0.3 - ejerne siger nej (7 af 9)" (rapporten finnes på dansk, svensk og engelsk).' },
        ],
      },
      {
        ikon: '📈',
        titel: 'Aktivitet',
        blokke: [
          {
            p: 'Vekst og engasjement: unike aktive brukere per dag (stemte, meldte inn, skrev i forumet eller sendte en melding) og nye brukere per dag, de siste 30 dagene. En merknad om deploy-tidspunkt peker på de roligste timene. Ren oversikt - ingen handlinger.',
          },
        ],
      },
      {
        ikon: '👥',
        titel: 'Tilganger - brukere og sanksjoner',
        blokke: [
          {
            p: 'Oversikt over alle registrerte brukere. Søk på navn eller e-post, filtrer på rolle og status (aktiv, suspendert, utestengt), og sorter. Hver handling gir brukeren en offisiell melding med grunnen og havner i loggen. Du kan ikke sanksjonere din egen konto, en admin eller superadmin.',
          },
          { afsnit: 'Handlinger per bruker' },
          {
            liste: [
              { navn: '🛡 Advar', tekst: 'En offisiell advarsel med grunn, uten å sperre noe.' },
              {
                navn: '⏸ Suspender',
                tekst:
                  'Midlertidig skrivesperre - velg varighet (1 til 90 dager) + grunn. Brukeren kan fortsatt lese.',
              },
            ],
          },
          { note: 'Står forfatteren som "Eier" uten navn, har personen slettet kontoen sin (Forlat garasjen) eller blitt anonymisert. Innholdet blir stående og kan modereres som alt annet, men kontoen kan ikke advares eller suspenderes.' },
          { note: 'Merket "Ikke bekreftet" betyr at kontoen aldri har bekreftet e-posten sin (f.eks. en skrivefeil). Bare en admin kan slette en slik konto, og den slettes av seg selv etter 7 dager.' },
        ],
      },
    ],
  },
};
