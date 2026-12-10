// UI-ordbog: DANSK = kilden. sv.ts og en.ts er typet ud fra denne (`Ordbog`),
// så `npx tsc --noEmit` fejler, hvis en nøgle mangler eller er i overskud.
// Parametre + flertal er små funktioner (da/sv/en har alle 1/flere-reglen).
//
// Navngivning: ét namespace pr. område. Skive U1 = ramme, forside, statiske
// sider, config-labels, tid. Senere skiver tilføjer deres egne namespaces.
// Værkstedets moderator-del (U6) får sit eget namespace i lib/i18n/vaerksted/.
//
// NB: ingen runtime-import af lib/config her (config importerer denne fil);
// kun typer.

import type { ForumEmneSlug, IssueCategorySlug, IssueType, Severity, Status } from '@/lib/config';
import type { Kildesprog } from '@/lib/kildesprog';
import type { ModGrund } from '@/lib/moderering';
import type { GotrueFejl } from '@/lib/gotrue-fejl';
import type { BeskedFejl } from '@/lib/beskeder-fejl';
import type { EventFejl } from '@/lib/events-fejl';
import type { VideoFejl } from '@/lib/video';

export const da = {
  meta: {
    ogLocale: 'da_DK',
    titelStandard: (navn: string) => `${navn} - Uofficielt community for Zeekr-ejere`,
    beskrivelse:
      'Uofficielt, uafhængigt community for Zeekr-ejere i Norden. Meld, bekræft og stem på softwarefejl på tværs af modeller - og saml dem i rapporter til Zeekr.',
    ogAlt: (navn: string) => `${navn} - uofficielt community for Zeekr-ejere i Norden`,
    manifestNavn: (navn: string) => `${navn} - uofficielt community for Zeekr-ejere`,
    manifestBeskrivelse:
      'Uofficielt, uafhængigt community for Zeekr-ejere i Norden - meld, bekræft og stem på softwarefejl.',
  },

  ramme: {
    tagline: 'uofficielt ejer-community',
    disclaimer: (domaene: string) =>
      `${domaene} er et uofficielt, uafhængigt ejer-community. Siden er ikke tilknyttet, sponsoreret eller godkendt af ZEEKR, Geely eller deres datterselskaber.`,
  },

  // 10-12: lys/mørk skærm.
  tema: {
    tilMoerk: 'Skift til mørk skærm',
    tilLys: 'Skift til lys skærm',
    titel: 'Skærm',
    foelg: 'Følg enheden',
    lys: 'Lys',
    moerk: 'Mørk',
    hjaelp: 'Gælder denne enhed. "Følg enheden" bruger telefonens eller computerens indstilling.',
  },
  nav: {
    forumNyt: 'Nyt i forummet',
    forum: 'Forum',
    feedback: 'Feedback',
    events: 'Events',
    ota: 'OTA',
    links: 'Links',
    om: 'Om',
    kontakt: 'Kontakt',
    privatliv: 'Privatliv & cookies',
    vaerkstedet: 'Værkstedet',
    aabneRapporter: (n: number) => `${n} åbne forum-rapporter`,
    beskeder: 'Beskeder',
    minGarage: 'Min garage',
    logUd: 'Log ud',
    logInd: 'Log ind',
    aabnMenu: 'Åbn menu',
    lukMenu: 'Luk menu',
    // P100b: bundmenu + tilbage-række på telefon.
    forside: 'Forside',
    tilbageTil: (navn: string) => `Tilbage til ${navn}`,
    bundmenuAria: 'Hovedmenu',
  },

  sprog: {
    label: 'Sprog',
    feltHjaelp:
      'Sproget på menuer, knapper og sidetekster. Indlæg, meldinger og andet brugerindhold vises på det sprog, det er skrevet på.',
    gem: 'Gem sprog',
    gemmer: 'Gemmer…',
    gemt: 'Gemt.',
    fejl: 'Kunne ikke gemme sproget. Prøv igen.',
  },

  faelles: {
    alle: 'Alle',
    filtrerModel: 'Filtrér efter model',
  },

  ikkeFundet: {
    metaTitel: 'Siden findes ikke',
    titel: 'Siden findes ikke',
    tekst: 'Linket kan være forkert, eller indholdet er flyttet eller fjernet.',
    forside: 'Til forsiden',
    forum: 'Åbn forummet',
  },

  // "Mig med"-knappen (bekræft en melding med sin bil).
  stem: {
    stemt: 'stemt',
    migMed: 'mig med',
    registrer: 'registrér',
    logIndForAtStemme: 'Log ind for at stemme',
    registrerForAtStemme: 'Registrér din bil i Min garage for at stemme',
    rammerIkkeDin: (model: string) => `Rammer ikke din ${model}`,
    rammerIngen: 'Rammer ingen af dine biler',
    fjernMine: (n: number) => `Fjern mine ${n} bekræftelser`,
    fjernMin: 'Fjern min bekræftelse',
    bekraeftMedDine: (n: number) => `Bekræft med dine ${n} biler (én stemme pr. bil)`,
    bekraeftMedDin: (bil: string) => `Bekræft med din ${bil}`,
  },

  // Labels der før lå som dansk tekst i lib/config.ts.
  config: {
    type: {
      fejl: { navn: 'Fejl', flertal: 'fejl', badge: 'Fejl' },
      oenske: { navn: 'Ønske', flertal: 'ønsker', badge: 'Ønske' },
    } satisfies Record<IssueType, { navn: string; flertal: string; badge: string }>,
    alvor: {
      lav: 'Lav',
      middel: 'Middel',
      hoej: 'Høj',
      kritisk: 'Kritisk',
    } satisfies Record<Severity, string>,
    status: {
      ny: 'Ny',
      bekraeftet: 'Bekræftet',
      sendt_til_zeekr: 'Sendt til Zeekr',
      afklaret: 'Afklaret',
      loest_i_ota: 'Løst i OTA',
    } satisfies Record<Status, string>,
    kategori: {
      'koerehjaelp-adas': 'Kørehjælp & ADAS',
      'koersel-bremser-understel': 'Kørsel, bremser & understel',
      'opladning-raekkevidde': 'Opladning & rækkevidde',
      'skaerm-infotainment': 'Skærm, stemme & infotainment',
      'app-laas-forbindelse': 'App, lås & forbindelse',
      'lys-ruder-udsyn': 'Lys, ruder & udsyn',
      'klima-saeder-kabine': 'Klima, sæder & kabine',
      'hjul-daek-tpms': 'Hjul, dæk & TPMS',
      andet: 'Andet',
    } satisfies Record<IssueCategorySlug, string>,
  },

  tid: {
    datoKommer: 'Dato kommer',
    ligeNu: 'lige nu',
    minutter: (n: number) => `${n}m siden`,
    timer: (n: number) => `${n}t siden`,
    iGaar: 'i går',
    dage: (n: number) => `${n} dage siden`,
    uger: (n: number) => `${n} ${n === 1 ? 'uge' : 'uger'} siden`,
    maaneder: (n: number) => `${n} ${n === 1 ? 'måned' : 'måneder'} siden`,
    aar: (n: number) => `${n} år siden`,
  },

  forside: {
    heroLinje1: 'Garagen for',
    heroLinje2: 'Zeekr-ejere i Norden',
    heroTekst:
      'Et uofficielt fællesskab, hvor ejere mødes, deler erfaringer og hjælper hinanden. Vi samler fejl og ønsker som konstruktiv feedback til Zeekr - fordi vi vil se gode biler blive endnu bedre.',
    vaerMed: 'Vær med',
    stemMed: 'Stem med', // P99: knappen øverst på forsiden for indloggede
    aabnForum: 'Åbn forummet',
    heroNote: 'Uofficielt ejer-community · ikke tilknyttet eller sponsoreret af Zeekr.',
    talMeldinger: 'Meldinger',
    talBekraeftelser: 'Bekræftelser',
    talModeller: 'Modeller',
    talSendt: 'Sendt til Zeekr',
    forumTitel: 'Forummet',
    liveNu: 'Live nu',
    forumTekst:
      'Fællesskabets hjerte: hverdagssnak, spørgsmål og guides - med et eget forum for hver model, plus opladning, software, tilbehør og livet som ejer. Samme login som resten af siden.',
    nyesteTraade: 'Nyeste i forummet', // P66e
    flereRum: '+ flere rum →',
    opretProfil: 'Opret profil for at skrive med →',
    feedbackTitel: 'Feedback',
    aabnFeedback: 'Åbn feedback',
    feedbackTekst:
      'Kører allerede: meld fejl og ønsker, bekræft dem sammen, og stem de vigtigste op. Vi samler dem i konstruktive rapporter til Zeekr.',
    ingenMeldinger: 'Ingen meldinger endnu - vær den første til at melde noget ind.',
    mestBekraeftede: 'Mest bekræftede',
    // P66d: seneste OTA-striben
    otaMaerke: 'Ny OTA',
    otaLinje: (version: string, modeller: string, dato: string) => `${version} til ${modeller} - ${dato}`,
    otaSpoerg: 'Er din fejl rettet?',
    otaAabne: (n: number, modeller: string) =>
      n === 1 ? `1 åben ${modeller}-fejl venter på svar.` : `${n} åbne ${modeller}-fejl venter på svar.`,
    otaSeNyt: 'Se hvad der er nyt',
    otaSvar: 'Stadig der / Rettet for mig',
    // P66f: næste event
    eventMaerke: 'Næste event',
    eventSeOgMeld: 'Se event og meld dig til',
    eventSe: 'Se event',
    // P76: vækst-tælleren i forum-kortet
    vaekstTitel: 'Garagen vokser',
    vaekstMedlemmer: (n: number): string => (n === 1 ? 'medlem' : 'medlemmer'),
    vaekstNye: 'nye de sidste 7 dage',
    vaekstNyeKort: 'på 7 dage',
    vaekstFor30: 'for 30 dage siden',
    vaekstSidenStart: 'siden start',
    vaekstIDag: 'i dag',
    vaekstKurveLabel: (fra: number, til: number) => `Antal medlemmer over tid: fra ${fra} til ${til}`,
    trinSoeg: 'Søg først',
    trinBekraeft: 'Bekræft sammen',
    trinSend: 'Send til Zeekr',
    garageTitel: 'Min garage',
    garageTekst:
      'Registrér din Zeekr, så dine indlæg i forummet viser den rigtige bil - og dine stemmer tæller for den rigtige model.',
    registrerBil: 'Registrér din bil',
    linksTitel: 'Nyttige links',
    linksTekst: 'Manualer, specs, test, tilbehør og lidt praktisk - samlet ét sted for Zeekr-ejere.',
    seLinks: 'Se nyttige links',
  },

  om: {
    metaTitel: 'Om',
    titel: (navn: string) => `Om ${navn}`,
    afsnit1: (navn: string) =>
      `${navn} er et uofficielt, ikke-kommercielt community af og for Zeekr-ejere i Norden. Ingen annoncer, ingen affiliate - bare ejere der hjælper hinanden.`,
    afsnit2Foer: 'Kernen er et ',
    afsnit2Fed: 'fejl-board',
    afsnit2Efter:
      ': meld softwarefejl, bekræft dem sammen, og stem de vigtigste op. Én fejl kan tagges til flere modeller, så vi kan se når noget rammer en hel platform. De bekræftede fejl samles i pæne, offentlige rapporter til Zeekr - som en konstruktiv medspiller, ikke en vred pressgruppe.',
    afsnit3Foer: 'Senere kommer et rigtigt ',
    afsnit3Fed: 'forum',
    afsnit3Efter:
      ' med underfora pr. model, tråde og guides - med ét fælles login, så det hele føles som ét site.',
    disclaimerTitel: 'Disclaimer',
  },

  links: {
    titel: 'Nyttige links',
    metaBeskrivelse:
      'Nyttige links for Zeekr-ejere: officielt fra Zeekr, test og specs, køb, tilbehør og praktisk. Filtrér efter din model.',
    intro:
      'Ting vi selv bruger som Zeekr-ejere: officielt fra Zeekr, test og specs, køb og tilbehør, og lidt praktisk. Filtrér på din model, så du ser det, der passer til netop din bil - links uden model gælder alle.',
    note: 'Vi tjener ikke på nogen af linkene. Eksterne sider åbner i et nyt faneblad.',
    antal: (n: number) => (n === 1 ? '1 link' : `${n} links`),
  },

  software: {
    titel: 'OTA-historik',
    metaBeskrivelse:
      'Software- og OTA-opdateringer til Zeekr-modellerne: version, dato og changelog pr. model. Vedligeholdt af ejere - nyeste version øverst.',
    intro:
      'Software- og OTA-opdateringer pr. model: version, dato og hvad der kom i den. Vælg din model og fold en version ud for at se changeloggen. Nyeste version står øverst.',
    noteFoer: 'Vedligeholdt af os ejere. Vil du diskutere en opdatering, så tag den i',
    noteLink: 'dit model-forum',
    noteEfter: '- hver version nedenfor linker direkte derhen.',
    aendringer: (n: number) => `${n} ${n === 1 ? 'ændring' : 'ændringer'}`,
    ingenPunkter: 'Ingen punkter angivet.',
    udenListe: 'Kun navn og dato - ingen ændringsliste',
    diskuter: (model: string) => `Diskutér i ${model}-forummet`,
    tomTitel: 'Der er endnu ikke logget nogen OTA-opdateringer.',
    tomTekst: 'Historikken fyldes efterhånden som der kommer opdateringer til modellerne.',
    nyeste: 'Nyeste:',
    // U1b: maskinoversatte OTA-noter (kun vist på sv/en; originalen er record).
    oversatFraDansk: 'Oversat fra dansk · maskinoversat',
    visOriginal: 'Vis original',
    visOversaettelse: 'Vis oversættelse',
    // 8-12: egen side pr. OTA-version.
    versionMetaTitel: (model: string, version: string) => `${model} ${version} - hvad er nyt`,
    versionMetaBeskrivelse: (model: string, version: string) =>
      `Hvad er nyt i ${version} til ${model}: ændringerne i opdateringen, samlet af ejere på Zeekr Garage.`,
    hvadErNyt: 'Hvad er nyt',
    nyesteMaerke: 'Nyeste version',
    alleVersioner: (model: string) => `Alle opdateringer til ${model}`,
    nyereVersion: 'Nyere version',
    aeldreVersion: 'Ældre version',
    gaelderOgsaa: 'Gælder også:',
    fejlRettetSpoerg: 'Har du fået opdateringen?',
    fejlRettetLink: 'Fortæl om dine fejl er rettet',
    egenSide: 'Åbn som egen side',
  },
  // ===== U3: Feedback + kontakt =====
  faellesFejl: {
    nogetGikGalt: 'Noget gik galt. Prøv igen.',
    annuller: 'Annullér',
    valgfri: '(valgfri)',
    valgfrit: '(valgfrit)',
    logInd: 'Log ind',
  },

  // U3b: maskinoversatte meldings-titler (board, detalje, forside).
  oversatTitel: {
    sprogNavn: { da: 'dansk', sv: 'svensk', en: 'engelsk' } satisfies Record<Kildesprog, string>,
    oversatFra: (sprog: string) => `Oversat fra ${sprog} · maskinoversat`,
    visOriginal: 'Vis original',
    visOversaettelse: 'Vis oversættelse',
  },

  feedback: {
    metaTitel: 'Feedback',
    titel: 'Feedback',
    intro:
      'Meld fejl og ønsker, bekræft dem sammen, og stem de vigtigste op. Vi samler dem i konstruktive rapporter til Zeekr - som en medspiller, der vil se gode biler blive endnu bedre.',
    meldFejl: 'Meld en fejl',
    foreslaaOenske: 'Foreslå et ønske',
    logIndForAtBidrage: 'Log ind for at bidrage',
    note: 'Alle kan læse. Login kræves kun for at melde, bekræfte eller kommentere.',
    // Boardet
    alleModeller: 'Alle modeller',
    status: 'Status',
    aktive: 'Aktive',
    afsluttet: 'Afsluttet',
    type: 'Type',
    fejlFane: 'Fejl',
    oenskerFane: 'Ønsker',
    soegPlaceholder: 'Søg i meldinger…',
    soegHjaelp: 'Søgningen finder også meldinger skrevet på andre sprog.',
    kategoriAria: 'Filtrér på kategori',
    alleKategorier: 'Alle kategorier',
    antal: (n: number, type: 'alle' | 'fejl' | 'oenske') =>
      type === 'oenske'
        ? `${n} ${n === 1 ? 'ønske' : 'ønsker'}`
        : type === 'fejl'
          ? `${n} fejl`
          : `${n} ${n === 1 ? 'melding' : 'meldinger'}`,
    flestStemmer: 'Flest stemmer',
    nyeste: 'Nyeste',
    tomTitel: 'Ingen meldinger her endnu',
    tomFoerste: 'Vær den første til at melde ind.',
    tomFilter: 'Intet matcher filteret endnu - prøv et andet.',
    meldInd: 'Meld ind',
    svar: (n: number) => `${n} svar`,
    seBilleder: 'Se billeder på meldingen',
    detaljer: 'Detaljer →',
    rammerHele: (platform: string) => `rammer hele ${platform}`,
  },

  meld: {
    metaTitel: 'Meld ind',
    titel: 'Meld ind',
    intro: 'Søg først - så undgår vi dubletter, og de rigtige fejl får flere stemmer.',
    // Trin 0
    hvadVilDuMelde: 'Hvad vil du melde?',
    vaelgFoer: 'Vælg om det er en ',
    vaelgFejl: 'fejl',
    vaelgMidt: ' (noget der ikke virker) eller et ',
    vaelgOenske: 'ønske',
    vaelgEfter: ' til ny funktionalitet.',
    enFejl: 'En fejl',
    enFejlTekst: 'Noget i bilen virker ikke, som det skal.',
    etOenske: 'Et ønske',
    etOenskeTekst: 'En funktion eller forbedring, du ønsker Zeekr tilføjer.',
    // Trin-indikator
    trinSoeg: '1. Søg',
    trinTjek: '2. Tjek',
    trinUdfyld: (n: number) => `${n}. Udfyld`,
    // Trin 1
    soegTitel: (oenske: boolean) => `Først: er ${oenske ? 'ønsket' : 'fejlen'} allerede meldt?`,
    soegTekst: (oenske: boolean) =>
      `Søg efter ${oenske ? 'dit ønske' : 'fejlen'}. Findes der noget, der ligner, så giv det et "mig med" i stedet - det vejer tungere end en ny dublet. Søgningen finder også meldinger på svensk og engelsk.`,
    phFejl: "Fx 'opladning stopper'…",
    phOenske: "Fx 'trådløst CarPlay'…",
    soeg: 'Søg',
    findesHerunder: 'Findes den herunder? Så giv den et "mig med" i stedet.',
    ingenErDin: (oenske: boolean) => `Er ingen af dem ${oenske ? 'dit ønske' : 'din fejl'}?`,
    nejNy: (oenske: boolean) => `Nej, ${oenske ? 'mit ønske' : 'min fejl'} er ny → fortsæt`,
    ingenMatch: (oenske: boolean) =>
      `Ingen match - ${oenske ? 'dit ønske' : 'din fejl'} ser ud til at være ny.`,
    fortsaet: 'Fortsæt →',
    tilbageBoard: '← Tilbage til boardet',
    vaelgTypeIgen: '← Vælg type igen',
    // Trin 2
    tjekTitel: 'Hurtig-tjek først',
    tjekFoer: 'Har du prøvet en ',
    tjekGenstart: 'genstart af skærmen',
    tjekMidt: ' og tjekket at du er på ',
    tjekOta: 'nyeste OTA',
    tjekEfter: '? En del software-bøvl forsvinder efter en genstart eller en opdatering - så slipper vi for dubletter.',
    jaLoeste: 'Ja - og det løste det',
    jaLoesteSub: 'Så behøver vi ikke melde den. Tak!',
    nejStadig: 'Nej - fejlen er der stadig',
    nejStadigSub: 'Så melder vi den rigtigt →',
    tilbageSoeg: '← Tilbage til søgning',
    // Formularen
    fejlTitel: (oenske: boolean) => `Giv ${oenske ? 'ønsket' : 'fejlen'} en kort, tydelig titel.`,
    fejlBeskriv: (oenske: boolean) => `Beskriv ${oenske ? 'ønsket' : 'fejlen'} lidt mere.`,
    fejlModel: (oenske: boolean) =>
      `Vælg mindst én model ${oenske ? 'ønsket gælder' : 'fejlen rammer'}.`,
    fejlKategori: 'Vælg en kategori - tag "Andet", hvis ingen passer.',
    fejlSoftware:
      'Vælg softwareversion for hver model - det er vigtigt for bevis på tværs.',
    fraForum: (oenske: boolean) =>
      `📌 Oprettet ud fra en forum-tråd - titel og tekst er forudfyldt. Tjek og tilføj model(ler)${oenske ? '' : ' + softwareversion'}, så fejlen bliver struktureret feedback.`,
    aabnTraaden: 'Åbn tråden',
    titelLabel: 'Titel',
    titelPhFejl: 'Kortmodul fryser ved opstart i koldt vejr',
    titelPhOenske: 'Trådløst CarPlay',
    beskrivelse: 'Beskrivelse',
    beskrPhFejl: 'Hvad sker der, hvornår, og hvordan genskaber man det?',
    beskrPhOenske: 'Hvad ønsker du, og hvorfor ville det gøre bilen bedre?',
    sprogNote:
      'Skriv gerne på dansk, svensk eller engelsk - vi oversætter til rapporten og boardet.',
    billeder: 'Billeder',
    billedHjaelpFejl:
      'Foto-bevis vejer tungt over for Zeekr - skærmbillede af fejlbesked/OTA-skærm, en fysisk defekt eller en log.',
    billedHjaelpOenske: 'Vedhæft fx en skitse eller et eksempel på funktionen.',
    software: 'Softwareversion (OTA)',
    softwareVaelgModelFoerst: 'Vælg en model først',
    softwareVaelg: '- vælg version -',
    softwareIngenListe: (model: string) => `Ingen versioner lagt ind for ${model} endnu - skriv din version.`,
    softwareListeNote: 'Listen viser versioner fra det seneste år, nyeste først.',
    softwareUdgivet: (dato: string) => `Udgivet ${dato}`,
    fejlSoftwareUgyldig: (model: string) =>
      `Versionen for ${model} kan ikke læses - skriv den som tal med punktum, fx OS 3.0.6.`,
    softwarePaakraevet: '(påkrævet)',
    softwareHjaelp:
      'Find den i bilen under Indstillinger > Softwareopdatering (menunavnene varierer lidt pr. model) eller i Zeekr-appen under Service > Softwareopdatering.',
    kategori: 'Kategori',
    vaelgKategori: '- vælg kategori -',
    alvor: 'Alvorlighed',
    telefon: 'Telefon',
    telefonValgfrit: '- valgfrit',
    telefonHjaelp:
      'Udfyld kun hvis fejlen handler om telefonen (CarPlay, Android Auto, Bluetooth, appen). Det hjælper med at finde mønstre på tværs af telefoner.',
    telefonModel: 'Telefonmodel',
    telefonModelPh: 'fx iPhone 15 Pro / Samsung S24',
    telefonOs: 'Telefonens OS',
    telefonOsPh: 'fx iOS 18.1 / Android 15',
    modeller: (oenske: boolean): string =>
      oenske ? 'Hvilke modeller gælder ønsket?' : 'Hvilke modeller rammer fejlen?',
    modellerHjaelp: 'Tag gerne flere - rammer den hele platformen, vægter det tungere.',
    sender: 'Sender…',
    submit: (oenske: boolean): string => (oenske ? 'Foreslå ønsket' : 'Meld fejlen'),
  },

  melding: {
    tilbage: '← Tilbage til listen',
    meldt: (dato: string, n: number) =>
      `Meldt ${dato} · 🚗 ${n} ${n === 1 ? 'bil bekræftet' : 'biler bekræftet'}`,
    saadanOpleves: 'Sådan opleves fejlen',
    oensket: 'Ønsket',
    fotoBevis: 'Foto-bevis',
    billeder: 'Billeder',
    billede: 'Billede',
    oplever: 'Oplever du også dette?',
    oplevTekst: 'Bekræft med din variant - jo flere ejere, jo tungere vejer fejlen over for Zeekr.',
    udenVariant: 'Uden variant',
    // P43: dublet lagt sammen med en anden melding
    sammenlagtTitel: 'Lagt sammen med en anden melding',
    sammenlagtTekst:
      'Den samme fejl eller det samme ønske var meldt to gange. Stemmer, kommentarer og billeder er samlet på:',
    sammenlagtOriginal: 'den samlede melding',
  },

  // P63: "Stadig der / Rettet for mig" efter en OTA (holdes adskilt fra "mig med")
  otaSvar: {
    titel: 'Er fejlen stadig der efter din seneste opdatering?',
    intro: 'Vælg din version og svar. Det tæller ikke som "mig med".',
    model: 'Model:',
    minVersion: 'Min version:',
    ikkeHer: 'Min version står ikke her',
    tilListen: 'Vælg fra listen',
    skrivVersion: 'Skriv din version:',
    versionPh: 'fx OS 3.0.6',
    gemmesSom: (v: string) => `Gemmes som: ${v}`,
    formatHjaelp: 'Skriv versionen som tal med punktum, fx OS 3.0.6 eller OTA 5.',
    stadig: 'Stadig der',
    rettet: 'Rettet for mig',
    ditSvar: (svar: string, v: string) => `Du har svaret "${svar}" for ${v}.`,
    fjern: 'Fjern mit svar',
    linje: (v: string, stadig: number, rettet: number) =>
      `${v}: stadig der hos ${stadig} · rettet hos ${rettet}`,
    ikkeLagtInd: '(meldt af ejere, ikke lagt ind endnu)',
    // P94b: mærket når Torben har koblet en note-linje i en OTA til meldingen
    zeekrSiger: (v: string) => `Zeekr siger, at ${v} retter denne fejl - er den rettet hos dig?`,
    noten: 'Noten:',
    kunEjere: (modeller: string) => `Kun ejere af ${modeller} kan svare.`,
    logInd: 'Log ind',
    forAtSvare: ' for at svare, hvis du ejer modellen.',
    fejl: {
      logInd: 'Log ind for at svare.',
      spaerret: 'Din konto kan ikke svare lige nu.',
      ikkeAktivt: 'Spørgsmålet er lukket for denne melding.',
      ikkeEjer: 'Kun ejere af modellen kan svare.',
      ugyldigVersion: 'Skriv versionen som tal med punktum, fx OS 3.0.6 eller OTA 5.',
      forMange: 'Du har svaret på for mange versioner på denne melding.',
      ukendt: 'Noget gik galt. Prøv igen.',
    },
  },

  kommentarer: {
    titel: (n: number) => `💬 Byggemøde (${n})`,
    intro:
      'Er det en betjeningsfejl, eller har du et fix? Hjælp de andre her - så fanges en fejl 40, før den ryger i rapporten til Zeekr.',
    ingen: 'Ingen kommentarer endnu. Vær den første.',
    ejer: 'Ejer',
    markeretLoesning: '✓ Markeret som løsning',
    gem: 'Gem',
    skrivPrivat: '✉️ Skriv privat',
    fjernLoesning: 'Fjern løsning',
    markerLoesning: '✓ Markér som løsning',
    ret: '✏️ Ret',
    slet: '🗑 Slet',
    bekraeftSlet: 'Slet denne kommentar?',
    jaSlet: 'Ja, slet',
    ph: "Fx: 'Dette er faktisk en indstilling - gå ind i menuen under…'",
    send: 'Send kommentar',
    kunneIkkeSende: 'Kunne ikke sende.',
    forAtKommentere: ' for at kommentere.',
    // Server-fejl
    logIndFoerst: 'Log ind for at kommentere.',
    skrivEn: 'Skriv en kommentar.',
    forLang: 'Kommentaren er for lang.',
    maaIkkeVaereTom: 'Kommentaren må ikke være tom.',
    kunModerator: 'Kun moderator/admin.',
  },

  kontakt: {
    metaTitel: 'Kontakt',
    titel: 'Kontakt staben',
    intro:
      'Noget der ikke hører hjemme offentligt? Skriv direkte og privat til os - fx en klage over en anden bruger, noget om sikkerhed eller persondata, eller noget personligt. Beskeden lander kun hos staben, ikke på forummet.',
    henvisFoer: 'Har du i stedet fundet en ',
    henvisFejl: 'fejl på bilen',
    henvisMidt: ' eller et ønske til et board, så brug ',
    henvisLink: 'Meld en fejl',
    henvisEfter: '. Ønsker eller fejl ved ',
    henvisSiden: 'selve siden',
    henvisSlut: ' hører til i forumgruppen "Om Zeekr Garage".',
    logIndTitel: 'Log ind for at skrive til staben',
    logIndTekst:
      'Vi holder kanalen for indloggede ejere, så vi ved hvem vi taler med og undgår spam.',
    // Formularen
    emne: 'Emne',
    emnePh: 'Kort overskrift',
    besked: 'Besked',
    beskedPh: 'Beskriv hvad det handler om. Jo mere konkret, jo bedre kan vi hjælpe.',
    svarMail: 'Svar-mail',
    svarMailPh: 'dig@eksempel.dk',
    svarMailHjaelp:
      'Udfyld hvis du vil have svar på en bestemt mail. Dit navn og din konto følger automatisk med.',
    sender: 'Sender...',
    send: 'Send henvendelse',
    takSendt: 'Tak - din henvendelse er sendt. 🙌',
    sendtTekst: (mail: string | null) =>
      `Staben får besked og vender tilbage${mail ? ` på ${mail}` : ', hvis der er brug for det'}. Beskeden er privat og ses kun af staben - ikke på forummet.`,
    skrivEnTil: 'Skriv en til',
    tilForsiden: 'Til forsiden',
    // Fejl (klient + kendte RPC-fejl)
    udfyldBegge: 'Udfyld både emne og besked.',
    logIndFoerst: 'Log ind for at sende en henvendelse.',
    emneForLangt: 'Emnet er for langt (maks 160 tegn).',
    beskedForLang: 'Beskeden er for lang (maks 4000 tegn).',
    mailForkert: 'Svar-mailen ser ikke rigtig ud.',
  },

  bil: {
    vaelgModel: 'Vælg model…',
    vaelgVariant: 'Vælg variant…',
    ejerIkke: 'Ejer ikke en Zeekr endnu',
  },

  // U2: forum-UI (oversigt, kategori, tråd, ny tråd, søgning, regler-rammen,
  // moderering af tråde). Kategorinavne/-beskrivelser + forum-regler er DB-
  // indhold og forbliver dansk til U7.
  forum: {
    linkHenter: 'Henter link-kort ...',
    linkKortVises: 'Sådan vises linket i dit indlæg:',
    // Forsidens "Nyeste i forummet": tiden siger, hvad den gælder.
    senesteSvarTid: (tid: string) => `seneste svar ${tid}`,
    oprettetTid: (tid: string) => `oprettet ${tid}`,
    // P80: hjælpe-linje under tekstfelterne (punkter + fed).
    formatHjaelp: 'Start en linje med "- " for punktliste. Skriv **tekst** for fed.',
    // Oversigt (/forum)
    metaTitel: 'Forum',
    metaBeskrivelse:
      'Fællesskabet for Zeekr-ejere i Norden - ét forum pr. model plus snak om opladning, software, tilbehør og livet som ejer.',
    titel: 'Forum',
    introFoer:
      'Snak, spørgsmål og erfaringer - med et eget forum for hver model. Stødt på en rigtig fejl? Den hører hjemme på',
    introLink: 'Feedback',
    introEfter: ', hvor vi samler den struktureret til Zeekr.',
    alleKanLaese: 'Alle kan læse. Login kræves kun for at oprette tråde og svare.',
    nyHerLaes: 'Ny her? Læs',
    reglerLink: 'forum-reglerne',
    reglerEfter: '- sådan er tonen i Garagen.',
    // Undertekst pr. gruppe - nøglen er gruppens (danske) navn fra DB'en.
    gruppeTekst: {
      Velkommen: 'Start her - sig hej og læs husreglerne.',
      Modellerne: 'Ét forum pr. model - rygraden i fællesskabet.',
      'Ejer-lounge': 'Livet som ejer: køb, test, billeder.',
      Teknik: 'Software, opladning, tilbehør og app.',
    } as Record<string, string>,
    kunModeratorerOpretter: 'Kun moderatorer opretter tråde her',
    ejere: (n: number) => `${n} ${n === 1 ? 'ejer' : 'ejere'}`,
    traadeLabel: (n: number): string => (n === 1 ? 'tråd' : 'tråde'),
    visningerLabel: 'visninger',
    svarLabel: (_n: number): string => 'svar',
    ny: 'ny',
    // P102: nyt siden sidst (kun logget ind)
    nyeAntal: (n: number) => (n === 1 ? '1 ny' : `${n > 99 ? '99+' : n} nye`),
    nyMaerke: 'Ny',
    nyeSvar: (n: number) => (n === 1 ? '1 nyt svar' : `${n} nye svar`),
    nytSidenSidst: 'Nyt siden sidst:',
    nytTraade: (n: number) => `${n} ${n === 1 ? 'tråd' : 'tråde'}`,
    // 9-12: ulæste tråde øverst på /forum.
    nyTraadMaerke: 'Ny tråd',
    nyeSvarMaerke: (n: number) => (n === 1 ? '1 nyt svar' : `${n} nye svar`),
    nyFlere: (n: number) => `+ ${n} flere - se markeringerne i rummene nedenfor`,
    markerAlt: 'Markér alt som læst',
    markerRum: 'Markér som læst',
    markeretKvittering: 'Alt er markeret som læst',
    nytIRummet: (n: number) => `${n} ${n === 1 ? 'tråd' : 'tråde'} med nyt`,

    // Kategori-side
    tilbageForum: '← Forum',
    nyTraad: 'Ny tråd',
    kunModeratorer: '🔒 Kun moderatorer',
    logIndForAtSkrive: 'Log ind for at skrive',
    ejereIGaragen: (n: number) => `${n} ${n === 1 ? 'ejer' : 'ejere'} i Garagen`,
    biler: (n: number) => `${n} ${n === 1 ? 'bil' : 'biler'}`,
    nyesteOs: 'Nyeste OS:',
    seHistorik: 'se hvad der er nyt →',
    manual: 'Brugermanual',
    manualOfficiel: '- Zeekrs officielle',
    manualAabn: 'åbn på zeekr.eu ↗',
    ingenTraade: 'Ingen tråde endnu.',
    vaerFoersteTraad: 'Vær den første til at starte en →',
    fastgjort: 'Fastgjort',
    laast: 'Låst',
    ejer: 'Ejer',

    // Tråd-side
    traadMetaFallback: 'Tråd',
    fastgjortChip: '📌 Fastgjort',
    laastChip: '🔒 Låst',
    traadMeta: (dato: string, svar: number, visninger: number) =>
      `Oprettet ${dato} · ${svar} svar · ${visninger} ${visninger === 1 ? 'visning' : 'visninger'}`,

    // Ny tråd
    nyTraadMeta: (kategori: string) => `Ny tråd - ${kategori}`,
    nyTraadTitel: (kategori: string) => `Ny tråd i ${kategori}`,
    nyTraadIntro: 'Hold en god, konstruktiv tone - vi er her for at hjælpe hinanden.',
    titelLabel: 'Titel',
    titelPh: (kategori: string) => `Hvad vil du tage op i ${kategori}?`,
    ditIndlaeg: 'Dit indlæg',
    indlaegPh: 'Skriv løs - spørgsmål, erfaring eller en god historie.',
    billederValgfrit: 'Billeder (valgfrit)',
    opretter: 'Opretter…',
    opretTraad: 'Opret tråd',
    kunneIkkeOprette: 'Kunne ikke oprette tråden.',

    // Regler-siden (rammen - selve reglerne er DB-indhold)
    reglerMetaTitel: 'Forum-regler',
    reglerMetaBeskrivelse:
      'Spilleregler og tone i Zeekr Garages forum - sådan holder vi en god stemning.',
    reglerBroedkrumme: 'Regler',
    reglerTitel: 'Forum-regler',
    opdateret: (tid: string) => `Opdateret ${tid}`,
    reglerTomme:
      'Reglerne er ved at blive sat op. Kig forbi igen om lidt - i mellemtiden gælder god, almindelig fornuft: tal pænt, hold dig til emnet, og del ikke andres personlige oplysninger.',
    reglerFejlFoer: 'Stødt på en rigtig fejl i stedet for et spørgsmål?',
    reglerFejlLink: 'Opret den på Feedback',
    reglerFejlEfter: ', så samler vi den struktureret til Zeekr.',

    // Søgning
    soegMeta: (q: string) => `Søg: ${q}`,
    soegTitel: 'Søg i forummet',
    soegIntro: 'Søger i både trådtitler og indlæg. Vælg et forum i feltet for at afgrænse søgningen.',
    soegTom: 'Skriv et søgeord ovenfor for at finde tråde.',
    ingenMatch: 'Ingen tråde matcher',
    iScope: 'i',
    proevAndetScope: 'Prøv et andet søgeord - eller',
    soegAlleFora: 'søg i alle fora',
    proevAndet: 'Prøv et andet eller kortere søgeord - eller',
    gennemse: 'gennemse kategorierne',
    antalMatcher: (n: number) => `${n} ${n === 1 ? 'tråd' : 'tråde'} matcher`,
    soegIPh: (navn: string) => `Søg i ${navn}…`,
    soegAllePh: 'Søg i alle tråde…',
    soegIAria: (navn: string) => `Søg i ${navn}`,
    soegAlleAria: 'Søg i alle forum-tråde',
    afgraensAria: 'Afgræns søgningen til et forum',
    alleFora: 'Alle fora',
    soeg: 'Søg',

    // Indlæg + svar (ForumTraad)
    redigeret: 'redigeret',
    svarer: 'svarer',
    traadTekstPh: 'Trådens tekst…',
    svarPh: 'Skriv et svar…',
    svarTilPh: (navn: string) => `Svar til ${navn}…`,
    maksBilleder: (n: number) => `Maks ${n} billeder pr. indlæg.`,
    gem: 'Gem',
    oversaetter: 'Oversætter…',
    oversaet: '🌐 Oversæt',
    visOriginal: 'Vis original',
    oversatFra: (sprog: string) => `Oversat fra ${sprog} · maskinoversat`,
    kunneIkkeOversaette: 'Kunne ikke oversætte lige nu',
    // Kildesprog fra LibreTranslate kan være andet end da/sv/en (fx norsk).
    sprogNavne: {
      da: 'dansk',
      sv: 'svensk',
      en: 'engelsk',
      no: 'norsk',
      nb: 'norsk',
      nn: 'norsk',
      de: 'tysk',
      fi: 'finsk',
    } as Record<string, string>,
    billedeIIndlaeg: 'Billede i indlæg',
    svarKnap: '↩ Svar',
    ret: '✏️ Ret',
    bekraeftFjern: 'Fjern dette indlæg?',
    jaFjern: 'Ja, fjern',
    fjern: '🗑 Fjern',
    fjernAvatar: '🧑 Fjern avatar',
    skriv: '✉️ Skriv',
    fjernIndlaegBesked: 'Fjern indlæg + giv besked',
    fjernAvatarBesked: 'Fjern avatar + giv besked',
    kunneIkkeStarteSamtale: 'Kunne ikke starte samtalen.',
    skjulSvar: '▾ Skjul svar',
    visSvar: (n: number) => `▸ Vis ${n} svar`,
    svarFjernet: '🚫 Svar fjernet',
    vaerFoersteSvar: 'Vær den første der svarer',
    svarAntal: (n: number) => `Svar (${n})`,
    traadLaast: '🔒 Tråden er låst - der kan ikke skrives flere svar.',
    svarerTil: 'Svarer',
    annullerSvarMaal: 'Annullér svar-mål',
    svarHeleTraaden: '× Svar til hele tråden',
    sendSvar: 'Send svar',
    forAtSvare: 'for at svare.',

    // Moderering af tråd (TraadModeration)
    moderering: '🔧 Moderering:',
    opretSomFeedbackTitel: 'Er det en rigtig fejl? Opret den som struktureret feedback til Zeekr.',
    opretSomFeedback: '→ Opret som feedback',
    fjernFastgoerelse: 'Fjern fastgørelse',
    fastgoer: '📌 Fastgør',
    laasOp: 'Lås op',
    laas: '🔒 Lås',
    fjernTraad: '🗑 Fjern tråd',
    fjernTraadBesked: 'Fjern tråd + giv besked',

    // Grund-vælger + rapportér
    bekraeft: 'Bekræft',
    dubletPh: 'Link til original (valgfrit)',
    uddybPh: 'Uddyb (valgfrit)',
    fortryd: 'Fortryd',
    rapporteret: '⚑ Rapporteret - tak',
    rapporter: '⚑ Rapportér',
    sendRapport: 'Send rapport',
    kunneIkkeSendeRapport: 'Kunne ikke sende rapporten.',

    // Server-fejl (app/forum/actions.ts)
    logIndOpret: 'Log ind for at oprette en tråd.',
    sigendeTitel: 'Giv tråden en sigende titel.',
    titelForLang: 'Titlen er for lang (maks. 160 tegn).',
    skrivAabning: 'Skriv et åbnings-indlæg.',
    indlaegForLangt: 'Indlægget er for langt.',
    kategoriFindesIkke: 'Kategorien findes ikke.',
    logIndSvar: 'Log ind for at svare.',
    skrivSvarEllerBillede: 'Skriv et svar eller vedhæft et billede eller en video.',
    svarForLangt: 'Svaret er for langt.',
    svarMaalFindesIkke: 'Svar-målet findes ikke i tråden.',
    logIndRet: 'Log ind for at rette.',
    indlaegFindesIkke: 'Indlægget findes ikke.',
    aabningSkalHaveTekst: 'Åbnings-indlægget skal have tekst.',
    skrivNogetEllerBehold: 'Skriv noget eller behold mindst ét billede eller videoen.',
    kunModerator: 'Kun moderator/admin.',
    logIndRapporter: 'Log ind for at rapportere.',
    ingenReference: 'Ingen reference at rapportere.',
    ugyldigGrund: 'Ugyldig grund.',
    // P71: DB-afvisninger (lib/forum-fejl.ts)
    ikkeTilladt: 'Det kan du ikke lige nu. Tråden kan være låst, eller din konto kan være spærret.',
    traadFindesIkke: 'Tråden findes ikke længere.',
    brugerFindesIkke: 'Brugeren findes ikke længere.',
    intetProfilbillede: 'Brugeren har intet profilbillede.',
    // P98: meddelelser fra admin
    meddelelseOverlap: 'Perioden overlapper en anden meddelelse.',
    meddelelseDatoer: 'Vælg en gyldig periode - "til og med" kan ikke ligge før "vises fra".',
    meddelelseKunNytFraAdmin: 'Meddelelser kan kun sættes på tråde i Nyt fra admin.',
    // P50: emner i modelfora (samme 10 for alle modeller; FORUM_EMNE_SLUGS)
    emne: {
      'opladning-raekkevidde': 'Opladning & rækkevidde',
      'skaerm-infotainment': 'Skærm, stemme & infotainment',
      'koerehjaelp-adas': 'Kørehjælp & ADAS',
      'levering-udstyr-ejerskab': 'Levering, udstyr & ejerskab',
      'app-laas-forbindelse': 'App, lås & forbindelse',
      'klima-saeder-kabine': 'Klima, sæder & kabine',
      'koersel-bremser-understel': 'Kørsel, bremser & understel',
      'hjul-daek-tpms': 'Hjul, dæk & TPMS',
      'lys-ruder-udsyn': 'Lys, ruder & udsyn',
      andet: 'Andet',
    } as Record<ForumEmneSlug, string>,
    antalEmner: (n: number) => `${n} emner`,
    emnerOverskrift: 'Emner',
    emneTraade: (n: number) => `${n} ${n === 1 ? 'tråd' : 'tråde'}`,
    emneSeneste: (tid: string) => `Seneste: ${tid}`,
    tommeEmner: 'Endnu ingen tråde:',
    emneMetaTitel: (emne: string, model: string) => `${emne} - ${model}`,
    emneMetaBeskrivelse: (emne: string, model: string) =>
      `${model}: ${emne} - spørgsmål, erfaringer og tips fra ejerne i Zeekr Garages forum.`,
    emneIngenTraade: 'Ingen tråde i dette emne endnu.',
    emneFejlFoer: 'Har du fundet en fejl ved bilen? Meld den på',
    emneFejlLink: 'fejl-boardet',
    emneFejlEfter: ', så tæller den med i rapporten til Zeekr.',
    emneLabel: 'Emne',
    emnePaakraevet: 'Emne (påkrævet)',
    vaelgEmne: 'Vælg et emne…',
    emneHjaelp: 'Vælg det emne, tråden passer bedst under.',
    flytEmne: 'Flyt',
    flytterEmne: 'Flytter…',
    // Server-fejl (P50)
    emneMangler: 'Vælg et emne til tråden.',
    emneUgyldigt: 'Ugyldigt emne.',
    emneKunModelfora: 'Emner findes kun i modelforaene.',
    emneKunForfatterEllerMod: 'Kun trådens forfatter eller en moderator kan skifte emne.',
  },

  // U2: moderings-grunde (lib/moderering.ts - bruges af rapportér-knappen og
  // moderator-handlingerne). Nøglerne = enum-værdierne i DB'en.
  modGrund: {
    dublet: 'Dublet',
    tone: 'Tone / personangreb',
    'off-topic': 'Off-topic',
    spam: 'Spam',
    andet: 'Andet',
  } satisfies Record<ModGrund, string>,
  modGrundUkendt: 'ukendt',

  // U2: billed-upload + galleri (forum, /meld, beskeder).
  billeder: {
    logIndUpload: 'Log ind for at uploade billeder.',
    kunBilleder: 'Kun billeder (JPG, PNG, WebP, GIF).',
    forStort: 'Billedet er for stort (maks 5 MB).',
    kunneIkkeBehandle: 'Billedet kunne ikke læses. Prøv et andet billede.',
    uploadFejlede: (fejl: string) => `Upload fejlede: ${fejl}`,
    uploader: 'Uploader…',
    tilfoej: 'Tilføj billede',
    taeller: (n: number, maks: number) => `${n}/${maks} · maks 5 MB`,
    vedhaeftet: 'Vedhæftet billede',
    fjern: 'Fjern billede',
    fortrydFjern: 'Fortryd fjern billede',
    standardAlt: 'Billede',
    aabn: (nr: number, alt: string) => `Åbn ${alt.toLowerCase()} ${nr}`,
    luk: 'Luk billede',
    // P60: mosaik + fuldskærm med bladring
    forrige: 'Forrige',
    naeste: 'Næste',
    nrAf: (nr: number, iAlt: number) => `${nr} af ${iAlt}`,
    visFlere: (n: number) => `Vis ${n} mere`,
    afspilVideo: 'Afspil video',
    profilbillede: (navn: string | null) => (navn ? `${navn}s profilbillede` : 'Profilbillede'),
  },
  // P59: små videoer i forummet (VideoUpload, VideoVisning, fejl fra video_opret/video_koble).
  video: {
    label: 'Video (valgfrit)',
    tilfoej: 'Tilføj video',
    hjaelp: 'Max 60 sek. og 300 MB. Én video pr. indlæg.',
    uploader: (pct: number) => `Uploader video ... ${pct} %`,
    venterNet: (pct: number) => `Forbindelsen er væk - fortsætter selv, når nettet er tilbage (${pct} %)`,
    lagtOp: 'Videoen er lagt op og kommer med, når du sender.',
    fjern: 'Fjern video',
    beholdVideo: 'Behold video',
    fjernesVedGem: 'Videoen fjernes, når du gemmer.',
    forLang: 'Videoen er for lang (max 60 sek.).',
    behandles: 'Videoen behandles ... Det tager normalt 1-2 minutter.',
    fejlet: 'Videoen kunne ikke behandles. Ret indlægget for at fjerne den og prøve igen.',
    videoIIndlaeg: 'Video i indlægget',
    // P59b: indlægget kom ind, men videoen blev ikke koblet på.
    manglerTraad: 'Tråden er oprettet, men videoen kom ikke med. Prøv Ret - Tilføj video.',
    manglerSvar: 'Svaret er sendt, men videoen kom ikke med. Prøv Ret - Tilføj video.',
    lukBesked: 'Luk besked',
    fejl: {
      'log-ind': 'Log ind for at lægge en video op.',
      spaerret: 'Din konto kan ikke lægge videoer op lige nu.',
      ugyldig: 'Filen kunne ikke læses.',
      'for-stor': 'Videoen er for stor (max 300 MB).',
      'ikke-video': 'Det er ikke en video.',
      'for-mange': 'Du har lagt 5 videoer op det seneste døgn. Prøv igen i morgen.',
      'plads-fuld': 'Der er ikke plads til flere videoer lige nu.',
      'ikke-dit-indlaeg': 'Du kan kun lægge en video på dine egne indlæg.',
      'har-allerede': 'Indlægget har allerede en video.',
      'findes-ikke': 'Videoen blev ikke lagt op. Vælg den igen.',
      'slaaet-fra': 'Video er ikke slået til endnu.',
      upload: 'Upload fejlede. Prøv igen.',
    } satisfies Record<VideoFejl, string>,
  },
  // U4: konto - log ind + opret bruger (LoginForm), nulstil password, GoTrue-
  // fejl mappet via lib/gotrue-fejl.ts, beskeder efter klik på mail-links.
  konto: {
    loginMetaTitel: 'Log ind',
    loginTitel: 'Log ind',
    loginIntro: 'For at melde, bekræfte og kommentere.',
    fanLogInd: 'Log ind',
    fanOpret: 'Opret konto',
    tilbageTilLogin: '← Tilbage til login',
    visningsnavn: 'Visningsnavn',
    visningsnavnPh: "Sådan vises du i community'et",
    visningsnavnHjaelp: 'Påkrævet. Dit navn eller kaldenavn - ikke din mail, den vises aldrig offentligt.',
    navnMangler: 'Skriv et visningsnavn.',
    navnForKort: (min: number) => `Navnet skal være mindst ${min} tegn.`,
    navnForLangt: (maks: number) => `Navnet må højst være ${maks} tegn.`,
    navnMedSnabel: 'Navnet må ikke indeholde @ - din mail vises aldrig offentligt.',
    dinBil: 'Din bil',
    hvorforBil:
      'Hvorfor spørger vi? Din bil knytter dine "mig med"-stemmer til en rigtig model og variant, så fejl-rapporterne til Zeekr bliver præcise. Ejer du ikke en Zeekr endnu, kan du stadig læse og følge med - du kan bare ikke stemme, før din bil er registreret. Du kan altid rette den under Min garage.',
    email: 'E-mail',
    emailPh: 'dig@eksempel.dk',
    // P75: stavehint ved Opret konto
    menteDu: (mail: string) => `Mente du ${mail}?`,
    // P79: under e-mail-feltet ved Opret konto.
    bekraeftSpam: 'Du får en mail med et link, som bekræfter kontoen. Kan du ikke finde den, så kig i spam.',
    adgangskode: 'Adgangskode',
    adgangskodePh: 'Mindst 6 tegn',
    glemt: 'Glemt password?',
    vent: 'Vent…',
    opretKonto: 'Opret konto',
    sendNulstil: 'Send nulstillingslink',
    logInd: 'Log ind',
    kunForAtBidrage: 'Du behøver kun en konto for at bidrage. Læsning er altid fri.',
    // P55: link ved opret konto
    privatlivFoer: 'Sådan passer vi på dine data: ',
    privatlivLink: 'Privatliv & cookies',
    // Kvitteringer
    nulstilSendt:
      'Hvis der findes en konto på den mail, har vi sendt et nulstillingslink. Tjek din indbakke.',
    kontoOprettet:
      'Konto oprettet. Vi har sendt en bekræftelsesmail - klik linket i den for at aktivere din konto. Tjek også din spam-mappe.',
    // Validering (klient)
    ugyldigMail: 'Skriv en gyldig e-mail.',
    kodeForKort: 'Adgangskode skal være mindst 6 tegn.',
    vaelgModelEllerEjerIkke: 'Vælg din model - eller markér "Ejer ikke en Zeekr endnu".',
    vaelgVariant: 'Vælg din variant.',
    // Fallbacks når GoTrue-fejlen er ukendt
    kunneIkkeLogge: 'Kunne ikke logge ind. Prøv igen.',
    robotVent: 'Vent et øjeblik - robot-tjekket over knappen er ikke færdigt endnu.',
    kunneIkkeOprette: 'Kunne ikke oprette kontoen. Prøv igen.',
    kunneIkkeSendeNulstil: 'Kunne ikke sende nulstillingslink. Prøv igen.',
    // /login?fejl=... efter et udløbet/brugt mail-link (/auth/confirm, /auth/callback)
    linkFejl: {
      bekraeft:
        'Bekræftelseslinket er udløbet eller allerede brugt. Log ind, eller opret kontoen igen.',
      reset: 'Nulstillingslinket er udløbet eller allerede brugt. Bed om et nyt via "Glemt password".',
      mail: 'Linket til at skifte e-mail er udløbet eller allerede brugt. Log ind og prøv igen fra Min garage.',
      link: 'Linket er udløbet eller ugyldigt. Prøv igen.',
    },
    // GoTrue-fejl (nøgler = GotrueFejl i lib/gotrue-fejl.ts)
    gotrue: {
      forkertLogin: 'Forkert e-mail eller adgangskode.',
      ikkeBekraeftet:
        'Din e-mail er ikke bekræftet endnu. Klik linket i bekræftelsesmailen (tjek også spam-mappen).',
      findesAllerede: 'Der findes allerede en konto med den e-mail. Log ind i stedet.',
      svagKode: 'Adgangskoden er for svag. Vælg en længere og mindre almindelig adgangskode.',
      mailUgyldig: 'E-mailadressen er ugyldig.',
      forMange: 'Der er sendt for mange forsøg - prøv igen om lidt.',
      opretLukket: 'Det er ikke muligt at oprette nye konti lige nu.',
      sammeKode: 'Det nye password skal være forskelligt fra det gamle.',
      sammeMail: 'Det er din nuværende mail.',
      linkUdloebet: 'Linket er udløbet eller allerede brugt.',
      robotTjek: 'Robot-tjekket gik ikke igennem. Prøv igen - kan du se en boks over knappen, så sæt flueben i den.',
    } satisfies Record<GotrueFejl, string>,
    // /nulstil
    nulstilMetaTitel: 'Vælg nyt password',
    nulstilTitel: 'Vælg nyt password',
    nulstilIntro: 'Skriv et nyt password til din konto.',
    etOejeblik: 'Et øjeblik…',
    nulstilLinkUdloebet: 'Linket er udløbet eller ugyldigt.',
    nytPassword: 'Nyt password',
    gentagPassword: 'Gentag password',
    gentagPh: 'Skriv det igen',
    gemNytPassword: 'Gem nyt password',
    passwordForKort: 'Password skal være mindst 6 tegn.',
    ikkeEns: 'De to felter er ikke ens.',
    passwordOpdateret: 'Dit password er opdateret. Sender dig videre…',
    kunneIkkeOpdatere:
      'Kunne ikke opdatere password. Linket kan være udløbet - bed om et nyt fra login-siden.',
  },

  // U4: Min garage (siden + profilbillede, navn, biler, skift e-mail).
  garage: {
    metaTitel: 'Min garage',
    // P96b: Min garage som indstillingsliste (forslag D)
    grpProfil: 'Profil',
    grpBeskeder: 'Beskeder',
    grpKonto: 'Konto',
    profilOgNavn: 'Profilbillede og navn',
    ingenBilerKort: 'Ingen biler endnu',
    alleEnheder: 'Alle enheder',
    titel: '🚗 Min garage',
    intro:
      'Dit navn og dine Zeekr - navnet vises som forfatter, bilerne bruges til "mig med". Ejer du flere, kan du tilføje dem alle.',
    gemmer: 'Gemmer…',
    gemt: 'Gemt.',
    fjern: 'Fjern',
    // Profilbillede
    profilbillede: 'Profilbillede',
    arbejder: 'Arbejder…',
    skiftBillede: 'Skift billede',
    tilfoejBillede: 'Tilføj billede',
    avatarHjaelp:
      'Vises som dit ansigt på tråde, svar, kommentarer og beskeder. Billedet beskæres kvadratisk og gøres mindre automatisk. Har du intet billede, vises dit forbogstav.',
    kunneIkkeBehandle: 'Kunne ikke behandle billedet.',
    kunneIkkeGemmeBillede: 'Kunne ikke gemme billedet.',
    kunneIkkeFjerneBillede: 'Kunne ikke fjerne billedet.',
    logIndForBillede: 'Log ind for at skifte profilbillede.',
    // Visningsnavn
    ditNavn: 'Dit navn',
    navnPh: 'Fx Venø',
    navnHjaelp:
      'Sådan vises du overalt - på tråde, svar og meldinger. Din mail vises aldrig offentligt. Ændrer du navnet, slår det igennem alle steder med det samme.',
    gemNavn: 'Gem navn',
    navnForKort: (min: number) => `Navnet skal være mindst ${min} tegn.`,
    navnForLangt: (maks: number) => `Navnet må højst være ${maks} tegn.`,
    kunneIkkeGemme: 'Kunne ikke gemme.',
    navnMedSnabel: 'Navnet må ikke indeholde @ - din mail vises aldrig offentligt.',
    // Biler
    dineBiler: 'Dine biler',
    ingenBiler:
      'Du har ingen biler registreret endnu. Tilføj din Zeekr nedenfor for at kunne bekræfte fejl og ønsker - ellers kan du læse og kommentere.',
    tilfoejEnBil: 'Tilføj en bil',
    flereBilerHjaelp:
      'Ejer du flere Zeekr, så tilføj dem alle - en melding der rammer flere af dine modeller tæller så som én bekræftet bil pr. ramt bil, så rapporterne til Zeekr bliver præcise.',
    tilfoejBil: 'Tilføj bil',
    vaelgModel: 'Vælg din model.',
    vaelgVariant: 'Vælg din variant.',
    kunneIkkeTilfoeje: 'Kunne ikke tilføje bilen.',
    kunneIkkeFjerne: 'Kunne ikke fjerne bilen.',
    // Skift e-mail
    email: 'E-mail',
    nuvaerende: 'Nuværende:',
    nyMailPh: 'ny@mail.dk',
    mailSendtFoer: 'Vi har sendt et bekræftelses-link til din ',
    mailSendtNye: 'nye',
    mailSendtEfter: ' adresse. Mailen skifter først når du har klikket linket. Tjek evt. spam.',
    mailHjaelp:
      'Af sikkerhed skifter mailen ikke med det samme: du får et bekræftelses-link på din nye adresse, og mailen skifter først når du har klikket det. Du er stadig logget ind imens.',
    sender: 'Sender…',
    skiftMail: 'Skift e-mail',
    ugyldigMail: 'Skriv en gyldig e-mailadresse.',
    mailIBrug: 'Den e-mailadresse er allerede i brug.',
    kunneIkkeSendeBekraeftelse: 'Kunne ikke sende bekræftelse. Prøv igen.',
    // P54: Forlad garagen (slet egen konto)
    // P87: Log ud overalt (alle enheder)
    logUdOveralt: {
      titel: 'Log ud overalt',
      intro:
        'Har du mistet din telefon, eller er du logget ind på en computer, der ikke er din? Så kan du logge ud på alle dine enheder på én gang - også den her.',
      knap: 'Log ud overalt',
      arbejder: 'Logger ud…',
      fejl: 'Noget gik galt - prøv igen.',
    },
    forlad: {
      titel: 'Forlad garagen',
      intro: 'Vil du ikke være med længere, kan du slette din konto her.',
      knap: 'Forlad garagen',
      spoergsmaal: 'Er du sikker? Det kan ikke fortrydes.',
      sletOverskrift: 'Det bliver slettet:',
      slettes: [
        'Dit navn og dit profilbillede',
        'Stelnummer (VIN) og noter på dine biler',
        'Din mail og dit login - du kan ikke logge ind igen, men mailen kan bruges til en ny konto',
        'Dine notifikationer, dit sprog og de tråde du følger',
      ],
      bliverOverskrift: 'Det bliver liggende - uden navn, vist som "Ejer":',
      bliver: [
        'Dine tråde, svar og kommentarer',
        'Dine meldinger og "mig med"-stemmer - de tæller stadig i rapporterne til Zeekr',
        'Private beskeder du har sendt - modtageren kan stadig læse dem',
        'Dine biler (kun model og variant)',
      ],
      ord: 'SLET',
      skrivOrd: (ord: string) => `Skriv ${ord} for at bekræfte`,
      ja: 'Ja, forlad garagen',
      annuller: 'Annullér',
      arbejder: 'Sletter…',
      fejl: {
        stab: 'Du har en rolle i staben. Bed en admin om at fjerne rollen først.',
        alleredeSlettet: 'Kontoen er allerede slettet.',
        ikkeLoggetInd: 'Du er ikke logget ind længere. Log ind og prøv igen.',
        ukendt: 'Noget gik galt - prøv igen.',
      },
    },
  },

  // P54: kvitteringssiden efter "Forlad garagen".
  farvel: {
    metaTitel: 'Farvel',
    titel: 'Du har forladt garagen',
    tekst:
      'Din konto er slettet, og du er logget ud på alle enheder. Dine indlæg, meldinger og stemmer står tilbage uden navn.',
    nyKonto: 'Vil du være med igen en dag, kan du oprette en ny konto med samme mail.',
    tilForsiden: 'Til forsiden',
  },

  // U4: notifikations-siden + klokkens ramme. Selve notifikations-teksterne
  // (notifications.tekst) bygges på dansk i DB-triggerne og oversættes i U8.
  notif: {
    metaTitel: 'Notifikationer',
    titel: '🔔 Notifikationer',
    intro:
      'Alt du er blevet prajet om - nyeste først. Klik for at gå til indlægget; slet dem du er færdig med.',
    notifikationer: 'Notifikationer',
    klokkeAria: (n: number) => (n > 0 ? `Notifikationer (${n} ulæste)` : 'Notifikationer'),
    markerAlle: 'Markér alle læst',
    rydLaeste: 'Ryd læste',
    henter: 'Henter …',
    ingenEndnuKlokke: 'Ingen notifikationer endnu.',
    ingenEndnuSide: 'Du har ingen notifikationer endnu.',
    ingen: 'Ingen notifikationer',
    viser: (vist: number, total: number) => `viser ${vist} af ${total}`,
    ulaest: (n: number) => `${n} ulæst`,
    seAlle: 'Se alle',
    visFlere: 'Vis flere',
    slet: 'Slet',
    sletAria: 'Slet notifikation',
    kunneIkkeHente: 'Kunne ikke hente notifikationer.',
    kunneIkkeSlette: 'Kunne ikke slette - prøv igen.',
    kunneIkkeRydde: 'Kunne ikke rydde de læste - prøv igen.',
    // P85: "Slå fra"-linjen på en melding og i en forumtråd (kun for følgere).
    slaaFra: {
      meldingTil: 'Du får besked om denne melding - under klokken',
      meldingTilTelefon: 'Du får besked om denne melding - under klokken og på telefonen',
      meldingFra: 'Du får ikke besked om denne melding - hverken under klokken eller på telefonen',
      traadTil: 'Du får besked om nye svar i tråden - under klokken',
      traadTilTelefon: 'Du får besked om nye svar i tråden - under klokken og på telefonen',
      traadFra: 'Du får ikke besked om nye svar i tråden. Svar direkte til dig kommer stadig.',
      knapFra: 'Slå fra',
      knapTil: 'Slå til',
      fejl: 'Det lykkedes ikke - prøv igen.',
    },
    // U8: selve notifikations-teksterne, renderet pr. læser ud fra type + params
    // (lib/notif-tekst.ts). DANSK = ordret som triggerne skriver `tekst` (testet
    // mod den lokale Postgres). Navne/titler/emner/fritekst er indhold og står
    // som brugeren skrev dem.
    tekster: {
      enEjer: 'En ejer',
      holdet: 'Holdet',
      enGruppe: 'en gruppe',
      // Grunden i løbende tekst (små bogstaver, som triggernes mod_grund_tekst).
      grund: {
        dublet: 'dublet',
        tone: 'tone',
        'off-topic': 'off-topic',
        spam: 'spam',
        andet: 'andet',
      } satisfies Record<ModGrund, string>,
      grundMedFritekst: (grund: string, fritekst: string | null) => (fritekst ? `${grund} (${fritekst})` : grund),
      // Dato for en suspension (dansk tid): 05-12-2026 kl. 14:30
      dato: (p: { d: string; m: string; y: string; t: string; min: string }) => `${p.d}-${p.m}-${p.y} kl. ${p.t}:${p.min}`,
      forumSvar: (navn: string, titel: string) => `${navn} svarede i "${titel}"`,
      forumSvarDirekte: (navn: string, titel: string) => `${navn} svarede på dit indlæg i "${titel}"`,
      omtale: (navn: string, titel: string) => `${navn} nævnte dig i "${titel}"`,
      besked: (navn: string) => `${navn} sendte dig en besked`,
      gruppeBesked: (navn: string, gruppe: string) => `${navn} skrev i ${gruppe}`,
      nytEvent: (navn: string, titel: string) => `${navn} oprettede et nyt event: "${titel}"`,
      fjernTraad: (titel: string, grund: string) => `Din tråd "${titel}" blev fjernet - grund: ${grund}`,
      fjernIndlaeg: (titel: string, grund: string) => `Dit indlæg i "${titel}" blev fjernet - grund: ${grund}`,
      fjernAvatar: (grund: string) => `Dit profilbillede blev fjernet - grund: ${grund}`,
      suspender: (til: string, grund: string) =>
        `Din konto er suspenderet til ${til} - grund: ${grund}. Du kan stadig læse, men ikke bidrage, indtil da.`,
      ban: (grund: string) => `Din konto er permanent spærret - grund: ${grund}. Du kan stadig læse, men ikke længere bidrage.`,
      ophaev: 'Din spærring er ophævet. Du kan bidrage igen.',
      advarsel: (grund: string) => `Du har fået en advarsel fra moderationen - grund: ${grund}`,
      rapport: (navn: string, hvad: 'indlaeg' | 'traad', titel: string | null, grund: string) =>
        `${navn} rapporterede ${hvad === 'indlaeg' ? 'et indlæg' : 'en tråd'}${titel !== null ? ` i "${titel}"` : ''} - grund: ${grund}`,
      kontakt: (emne: string) => `Ny henvendelse via Kontakt: "${emne}"`,
      ota: (version: string) => `Ny software til din Zeekr: ${version}`,
      // P85: meldinger (feedback). Titlen er indhold (som meldingen blev skrevet).
      meldingKommentar: (navn: string, titel: string) => `${navn} kommenterede "${titel}"`,
      meldingKommentarDin: (navn: string, titel: string) => `${navn} kommenterede din melding "${titel}"`,
      meldingStatus: (titel: string, status: string) => `"${titel}" har fået ny status: ${status}`,
      meldingLoesning: (titel: string) => `Der er markeret en løsning på "${titel}"`,
      status: {
        ny: 'Ny',
        bekraeftet: 'Bekræftet',
        sendt_til_zeekr: 'Sendt til Zeekr',
        afklaret: 'Afklaret',
        loest_i_ota: 'Løst i OTA',
      } satisfies Record<Status, string>,
    },
  },

  // U4 (rykket frem fra U8): GoTrue-mailene for bekræft konto + nulstil password.
  // Skabelonen (app/auth/*-email) indeholder alle tre sprog og vælger via
  // {{ .Data.sprog }} (user_metadata, sat ved signup/sprogvalg); emnet sættes i
  // Coolify (MAILER_SUBJECTS_*) - se HANDOVER "## UI-i18n U4". Ren tekst/HTML-
  // fri; skabelonen escaper ikke selv, så ingen < > & i teksterne.
  mail: {
    kopierLink: 'Virker knappen ikke, så kopiér dette link ind i din browser:',
    bekraeft: {
      emne: 'Bekræft din konto - Zeekr Garage',
      titel: 'Bekræft din konto',
      intro: 'Velkommen til Zeekr Garage. Klik på knappen for at bekræfte din e-mail og aktivere din konto:',
      knap: 'Bekræft min konto',
      ignorer:
        'Har du ikke selv oprettet en konto hos Zeekr Garage, kan du roligt ignorere mailen - der sker ikke noget.',
      // P79: kun i påmindelsen (video-arbejderen, ca. 2 døgn efter oprettelsen).
      paamindelse:
        'Dette er en påmindelse: din konto er endnu ikke bekræftet. Bliver den ikke bekræftet, slettes den automatisk 7 dage efter oprettelsen.',
    },
    nulstil: {
      emne: 'Nulstil dit password - Zeekr Garage',
      titel: 'Nulstil dit password',
      intro: 'Du har bedt om at nulstille passwordet til din Zeekr Garage-konto. Klik på knappen for at vælge et nyt:',
      knap: 'Vælg nyt password',
      ignorer: 'Har du ikke selv bedt om dette, kan du roligt ignorere mailen - dit password bliver ikke ændret.',
    },
    // U8: mail-skift (GoTrue email_change). Dansk = ordret den gamle skabelon.
    mailskift: {
      emne: 'Bekræft din nye e-mail - Zeekr Garage',
      titel: 'Bekræft din nye e-mail',
      intro: 'Der er bedt om at skifte e-mailadressen på din Zeekr Garage-konto. Klik for at bekræfte:',
      knap: 'Bekræft e-mail',
      // P47i: kun den nye adresse får mail (GOTRUE_MAILER_SECURE_EMAIL_CHANGE_ENABLED=false) - ét klik skifter.
      note: 'Denne mail er kun sendt til din nye adresse. Din e-mail skifter, så snart du har klikket på knappen.',
      ignorer: 'Har du ikke selv bedt om dette, så ignorér mailen - din adresse bliver ikke ændret.',
    },
  },
  // U5: beskeder (indbakke, samtale, ny besked, grupper). Fejl er nøgler fra
  // lib/beskeder-fejl.ts (server-actions returnerer nøglen, aldrig DB-teksten).
  beskeder: {
    titel: 'Beskeder',
    intro: 'Private samtaler med andre ejere.',
    nyBesked: 'Ny besked',
    logIndIndbakke: 'for at se dine beskeder.',
    logIndNy: 'for at skrive til en anden ejer.',
    logIndSamtale: 'for at se samtalen.',
    tomIndbakke: (knap: string) =>
      `Du har ingen samtaler endnu. Klik "${knap}" for at skrive direkte til en ejer - eller start en fra en andens forum-indlæg.`,
    ingenBeskederEndnu: 'Ingen beskeder endnu',
    ejer: 'Ejer',
    gruppe: 'Gruppe',
    billedeMarkoer: '📷 Billede',
    tilbageAlle: '← Alle beskeder',
    tilbage: '← Beskeder',
    nyIntro: 'Skriv til en anden ejer - eller vælg flere for at lave en gruppe.',
    metaBesked: 'Besked',
    metaBeskedMed: (navn: string) => `Besked med ${navn}`,
    // Samtale
    deltagere: (n: number) => (n === 1 ? '1 deltager' : `${n} deltagere`),
    anmeld: 'Anmeld',
    anmeldPrompt: 'Hvorfor anmelder du denne samtale? (valgfrit)',
    anmeldt: 'Tak - samtalen er anmeldt til moderatorerne.',
    forlad: 'Forlad',
    forladSpm: 'Forlad gruppe?',
    fortryd: 'Fortryd',
    bloker: 'Blokér',
    fjernBlokering: 'Fjern blokering',
    slet: 'Slet',
    sletSpm: 'Slet samtale?',
    sletKortSpm: 'Slet?',
    sletAria: 'Slet samtale',
    ingenBeskederSkriv: 'Ingen beskeder endnu. Skriv den første.',
    billedeAlt: 'Besked-billede',
    blokeretInfo: 'Du har blokeret denne bruger. Fjern blokeringen for at skrive igen.',
    skrivPladsholder: 'Skriv en besked…',
    send: 'Send',
    sendGenvej: '⌘/Ctrl + Enter sender',
    // Ny besked
    tilHvem: 'Til hvem?',
    vaelgEnEllerFlere: '(vælg en eller flere)',
    soegPladsholder: 'Søg på visningsnavn…',
    soegHjaelp: 'Skriv mindst 2 tegn. Vælg én ejer for en privat samtale, eller flere for en gruppe.',
    fjernValgtAria: (navn: string) => `Fjern ${navn}`,
    seneste: 'Ejere du har skrevet med',
    valgt: '✓ Valgt',
    vaelg: 'Vælg',
    soeger: 'Søger…',
    ingenMatch: (term: string) => `Ingen ejere matcher "${term}". Prøv et andet navn.`,
    gruppenavn: 'Gruppenavn',
    gruppenavnEks: 'Fx 7GT-ejere Sjælland',
    udenNavnHjaelp: 'Uden navn opkaldes gruppen efter deltagerne.',
    starter: 'Starter…',
    opretGruppe: (n: number) => `Opret gruppe (${n})`,
    skrivTil: (navn: string) => `Skriv til ${navn}`,
    // Gruppe-panel
    omdoebPladsholder: 'Uden navn: opkaldt efter deltagerne',
    gem: 'Gem',
    deltagereOverskrift: (n: number) => `Deltagere (${n})`,
    dig: '(dig)',
    fjern: 'Fjern',
    tilfoejEjer: 'Tilføj en ejer',
    tilfoej: 'Tilføj →',
    fejl: {
      logInd: 'Log ind for at skrive beskeder.',
      soegning: 'Søgningen fejlede. Prøv igen.',
      kunneIkkeStarte: 'Kunne ikke starte samtalen.',
      kunneIkkeOpretteGruppe: 'Kunne ikke oprette gruppen.',
      kunneIkkeSende: 'Kunne ikke sende beskeden.',
      kunneIkkeSlette: 'Kunne ikke slette samtalen.',
      kunneIkkeForlade: 'Kunne ikke forlade gruppen.',
      kunneIkkeAnmelde: 'Kunne ikke anmelde samtalen.',
      kunneIkkeGemme: 'Kunne ikke gemme ændringen.',
      tomBesked: 'Skriv en besked eller vedhæft et billede.',
      forLang: 'Beskeden er for lang (maks 5000 tegn).',
      blokeret: 'Det går ikke - en af jer har blokeret den anden.',
      forMange: 'For mange deltagere i gruppen (maks 50).',
      mindstTo: 'En gruppe kræver mindst to andre deltagere.',
      brugerFindesIkke: 'Brugeren findes ikke længere.',
      kunOpretter: 'Kun gruppens opretter kan gøre det.',
      digSelv: 'Du kan ikke skrive til dig selv.',
      brugForlad: 'Brug "Forlad" for at fjerne dig selv fra gruppen.',
      nogetGikGalt: 'Noget gik galt. Prøv igen.',
    } satisfies Record<BeskedFejl, string>,
  },

  // U5: events (liste, side, formular, tilmeld, event-styring). Event-MAILEN
  // til de tilmeldte er stadig dansk (U8 - kræver sprog pr. modtager i RPC'en).
  events: {
    titel: 'Events',
    metaBeskrivelse: 'Træf, køreture og meetups for Zeekr-ejere i Norden.',
    metaEvent: 'Event',
    intro:
      'Træf, køreture og meetups for ejere. Meld dig til, så ved vi hvem der kommer - og du får besked, hvis der er nyt.',
    holdetInfo:
      'Events oprettes af holdet bag Garagen. Har du en god idé til et træf, så skriv i forummet under “Træf, køreture & events”.',
    opret: 'Opret event',
    kommende: 'Kommende',
    ingenKommende: 'Ingen kommende events endnu.',
    afholdte: 'Afholdte',
    aflyst: 'Aflyst',
    tilmeldte: (n: number) => (n === 1 ? '1 tilmeldt' : `${n} tilmeldte`),
    tilbage: '← Events',
    oprettetAf: (navn: string) => `Oprettet af ${navn}`,
    foejTilKalender: '📅 Føj til kalender',
    opdateringer: 'Opdateringer',
    holdet: 'Holdet',
    ejer: 'Ejer',
    ny: {
      titel: 'Opret event',
      intro: 'Brugere kan melde sig til, og du kan sende dem en opdatering bagefter.',
    },
    rediger: { titel: 'Rediger event' },
    form: {
      titel: 'Titel',
      titelEks: 'Fx: Køretur til Møns Klint',
      beskrivelse: 'Beskrivelse',
      beskrivelseEks: 'Hvad sker der, program, hvad skal man vide?',
      sted: 'Sted',
      stedEks: 'Fx: P-plads ved Netto, Roskilde',
      start: 'Start',
      slut: 'Slut',
      gemmer: 'Gemmer…',
      gemAendringer: 'Gem ændringer',
      opret: 'Opret event',
    },
    tilmeld: {
      aflyst: 'Eventet er aflyst.',
      varTilmeldt: (n: number) => (n === 1 ? '1 var tilmeldt.' : `${n} var tilmeldt.`),
      logInd: 'Log ind for at melde dig til',
      afmeld: 'Du er tilmeldt - afmeld',
      meldTil: 'Meld dig til',
      duErMed: 'Du er med 👍',
    },
    admin: {
      overskrift: '🔧 Event-styring',
      rediger: '✏️ Rediger',
      genaabn: 'Genåbn event',
      aflys: 'Aflys event',
      bekraeftSlet: 'Bekræft slet',
      fortryd: 'Fortryd',
      slet: '🗑 Slet',
      sendLabel: 'Send opdatering til de tilmeldte',
      sendPladsholder: 'Fx: Vi mødes 15 min før - husk ladebrik. Vejret ser fint ud!',
      sendKnap: 'Send til tilmeldte',
      mailet: (n: number) =>
        n === 1
          ? 'Opdateringen er slået op og mailet til 1 tilmeldt.'
          : `Opdateringen er slået op og mailet til ${n} tilmeldte.`,
      ingenTilmeldte: 'Opdateringen er slået op. Ingen mails sendt (ingen tilmeldte med e-mail).',
      mailFejl: 'Opdateringen er slået op, men mailen kunne ikke sendes.',
    },
    // U8: mailen til de tilmeldte ved en opdatering (Resend BCC, én mail pr.
    // sprog-gruppe). Ren tekst - HTML-rammen + escaping ligger i lib/event-mail.ts.
    mail: {
      emne: (titel: string, site: string) => `Opdatering: ${titel} - ${site}`,
      opdateringTil: 'Der er en ny opdatering til',
      seEventet: (domaene: string) => `Se eventet på ${domaene}`,
      fod: (site: string) => `Du får denne mail, fordi du er tilmeldt eventet på ${site}.`,
    },
    fejl: {
      kunModerator: 'Kun moderatorer og admins kan det.',
      titelForKort: 'Giv eventet en sigende titel (mindst 3 tegn).',
      slutFoerStart: 'Slut kan ikke ligge før start.',
      kunneIkkeOprette: 'Kunne ikke oprette eventet.',
      kunneIkkeGemme: 'Kunne ikke gemme eventet.',
      kunneIkkeAflyse: 'Kunne ikke ændre eventets status.',
      kunneIkkeSlette: 'Kunne ikke slette eventet.',
      logIndTilmeld: 'Log ind for at melde dig til.',
      kunneIkkeTilmelde: 'Kunne ikke melde dig til. Prøv igen.',
      kunneIkkeAfmelde: 'Kunne ikke melde dig fra. Prøv igen.',
      skrivBesked: 'Skriv en besked.',
      kunneIkkeSende: 'Kunne ikke sende opdateringen.',
      nogetGikGalt: 'Noget gik galt. Prøv igen.',
    } satisfies Record<EventFejl, string>,
  },
  // P73: mail ved svar i din tråd + feltet i Min garage + "Slå fra"-siden.
  svarMail: {
    emne: (titel: string) => `Nyt svar i din tråd "${titel}"`,
    titel: 'Nyt svar i din tråd',
    harSvaretI: (navn: string) => `${navn} har svaret i`,
    enEjer: 'En ejer',
    knap: 'Se svaret',
    note: 'Kommer der flere svar, får du ikke flere mails om denne tråd, før du har været inde og læse den.',
    hvorfor: 'Du får denne mail, fordi du har startet tråden på Zeekr Garage.',
    slaaFra: 'Slå disse mails fra',
    indstillinger: 'Indstillinger i Min garage',
    billede: '[Billede]',
    video: '[Video]',
    // Min garage
    feltTitel: 'Mail ved svar',
    feltLabel: 'Send mig en mail, når nogen svarer i en tråd, jeg har startet',
    feltHjaelp: 'Højst én mail pr. tråd, indtil du har været inde og læse den. Klokken på siden virker uanset hvad.',
    gemt: 'Gemt.',
    fejl: 'Kunne ikke gemme. Prøv igen.',
    // "Slå fra"-siden (linket i mailen)
    afmeldMetaTitel: 'Slå mails ved svar fra',
    afmeldTitel: 'Slå mails ved svar fra',
    afmeldTekst: 'Klik på knappen, så får du ikke flere mails, når nogen svarer i dine tråde. Klokken på siden virker stadig.',
    afmeldKnap: 'Slå mails fra',
    afmeldtTitel: 'Mails ved svar er slået fra',
    afmeldtTekst: 'Du kan altid slå dem til igen i Min garage.',
    tilGarage: 'Gå til Min garage',
    ugyldigt: 'Linket virker ikke. Log ind og slå mails ved svar fra i Min garage.',
  },
  // P93b: push-notifikationer i Min garage (design A, Torben 6-12) + test-beskeden.
  push: {
    titel: 'Notifikationer på telefonen',
    intro: 'Få besked på telefonen, når nogen svarer dig - også når garagen ikke er åben.',
    enhed: 'Denne enhed',
    kontaktAria: 'Notifikationer på denne enhed',
    typer: { computer: 'Computer', android: 'Android-telefon', iphone: 'iPhone', ipad: 'iPad' },
    fraHjem: 'åbnet fra hjemmeskærmen',
    ikkeFraHjem: 'ikke fra hjemmeskærmen',
    browser: 'browser',
    slaaetTil: 'Slået til',
    slaaetFra: 'Slået fra',
    knapTest: 'Send test-besked',
    sender: 'Sender...',
    testSendt: 'Test-besked sendt. Den dukker op om lidt.',
    spoerger: 'Første gang spørger telefonen, om garagen må sende notifikationer. Tryk Tillad.',
    iphoneTitel: 'På iPhone virker det kun fra hjemmeskærmen',
    iphoneTrin: [
      'Tryk på ikonet til venstre for adressen (de små streger) og vælg Del',
      'Vælg Føj til hjemmeskærm og tryk Tilføj',
      'Åbn garagen fra det nye ikon og kom tilbage hertil',
    ],
    iphoneNote: 'Kræver iOS 16.4 eller nyere.',
    blokTitel: 'Notifikationer er blokeret',
    blokTekst:
      'Du har sagt nej til notifikationer fra garagen på denne enhed. Tillad dem i browserens indstillinger for zeekr-garage.dk, og prøv igen.',
    ikkeUnderstoettetTitel: 'Ikke muligt i denne browser',
    ikkeUnderstoettetTekst: 'Denne browser kan ikke vise notifikationer fra garagen. Prøv en anden browser.',
    fod: 'Du får de samme beskeder som under klokken. På hver tråd og melding kan du slå dem fra eller til. Logger du ud, holder beskederne pause og starter selv igen, når du logger ind her.',
    // P93e
    ikonNote: 'På iPhone er ikonet og Safari hver sit login. Brug altid ikonet - det er dér, beskederne kommer.',
    iphoneLogin: 'Ikonet har sit eget login - du skal logge ind én gang dér.',
    bjaelkeTekst:
      'Du får beskeder fra garagen et andet sted - fra ikonet på hjemmeskærmen eller i en anden browser. Her er du logget ind som {navn}. Brug helst det samme sted hver gang.',
    bjaelkeLogUd: 'Log ud her',
    bjaelkeIkkeNu: 'Ikke nu',
    bjaelkeAria: 'Notifikationer på telefonen',
    ikkeTilladt: 'Du trykkede ikke Tillad. Prøv igen, når du er klar.',
    fejlTil: 'Kunne ikke slå notifikationer til. Prøv igen.',
    fejlFra: 'Kunne ikke slå notifikationer fra. Prøv igen.',
    fejlTest: 'Kunne ikke sende test-beskeden. Prøv igen om lidt.',
    udloebet: 'Enheden er ikke længere tilmeldt. Slå notifikationer til igen.',
    testTitel: 'Test-besked',
    testTekst: 'Notifikationer virker på denne enhed. Tryk for at åbne Min garage.',
    // P93c: titlen på en rigtig push-besked (teksten er klokkens tekst).
    titler: {
      forum_svar: 'Nyt svar',
      mention: 'Du er nævnt',
      pb_besked: 'Ny besked',
      nyt_event: 'Nyt event',
      melding_kommentar: 'Ny kommentar',
      melding_status: 'Ny status',
      melding_loesning: 'Løsning markeret',
      ota: 'Ny software',
      moderation: 'Fra moderatorerne',
      advarsel: 'Fra moderatorerne',
      forum_rapport: 'Ny rapport',
      kontakt: 'Ny henvendelse',
      anden: 'Ny notifikation',
    },
  },
  // P98: meddelelseslinjen øverst + boksen ved Ny tråd / på tråden.
  meddelelse: {
    linjeAria: 'Meddelelse fra admin',
    etiket: 'Nyt fra admin:',
    laes: 'Læs',
    luk: 'Luk meddelelsen',
    boksTitel: 'Vis som meddelelse øverst på siden',
    boksTekst: 'Indloggede medlemmer ser en linje øverst på alle sider i perioden - til de har åbnet opslaget eller lukket linjen. Ingen klokke, ingen mail, intet på telefonen.',
    fra: 'Vises fra',
    til: 'Til og med',
    alle: 'Alle medlemmer',
    proeve: 'Prøve - kun Testbruger ser linjen',
    kunSuperadmin: '(kun superadmin)',
    kunStaben: 'Kun staben',
    gem: 'Gem',
    gemmer: 'Gemmer ...',
    gemt: 'Gemt.',
    fjernInfo: 'Gemmer du nu, forsvinder linjen for alle med det samme. Tråden bliver stående i forummet.',
    overlap: (fra: string, til: string, titel: string) =>
      `Der ligger allerede en meddelelse ${fra} - ${til} ("${titel}"). To meddelelser kan ikke vises i samme periode - vælg datoer uden for den, eller fjern fluebenet på den anden tråd først.`,
  },
  // P101: del-knap + boksen "Få garagen på hjemmeskærmen".
  del: {
    knap: 'Del',
    aria: 'Del siden',
    kopieret: 'Link kopieret',
    kopiFejl: 'Kunne ikke kopiere - kopiér adressen i browseren',
  },
  hjemBoks: {
    titel: 'Få garagen på hjemmeskærmen',
    tekst: 'Åbner i fuld skærm som en app - og kan give dig besked på telefonen.',
    knap: 'Føj til hjemmeskærm',
    androidTrin: 'Tryk på ⋮ øverst til højre og vælg Føj til startskærm eller Installer app.',
    iphoneTrin3: 'Åbn garagen fra det nye ikon',
    iphoneLogin: 'Ikonet har sit eget login - du logger ind igen én gang dér.',
    iphoneIntro: 'Nemmest i Safari - sådan gør du:',
    luk: 'Ikke nu',
    visIkkeIgen: 'Vis ikke igen',
  },
};

export type Ordbog = typeof da;
