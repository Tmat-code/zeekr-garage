// P68: link til Zeekrs officielle brugermanual øverst i hvert modelforum.
// Kun et link - intet hentes, gemmes eller vises fra Zeekr.
//
// Koderne er Zeekrs egne (fra deres manual-vælger på zeekr.eu/da-dk/contact,
// fundet i P67 2-12-2026). Altid NYESTE årgang pr. model. `ven` (version) er
// bevidst udeladt: uden den viser Zeekr hele manualen for alle versioner
// (fx 7GT: 205 afsnit mod 186 for Privilege alene).
//
// 9X og 001 Sport Edition har ingen manual i Zeekrs katalog (2-12) -> ingen
// knap (Torben 2-12). Kommer der en, tilføjes den her.
//
// FÆLDE: en ukendt sprogkode viser stille den ENGELSKE manual. Tjek altid i
// Chrome at kapitlerne står på det rigtige sprog, når en kode ændres.
//
// Ny årgang: ret `aarKode` + `aar` (årskoden alene er ikke unik - MZ17 er
// både 7X 2025 og X 2026, så model + år hører altid sammen).
import type { UiSprog } from '@/lib/i18n/sprog';

type ManualModel = { modelKode: string; navn: string; aarKode: string; aar: string };

export const ZEEKR_MANUALER: Record<string, ManualModel> = {
  'zeekr-7x': { modelKode: 'AA69', navn: '7X', aarKode: 'MZ19', aar: '2026' },
  'zeekr-x': { modelKode: 'AAD2', navn: 'X', aarKode: 'MZ17', aar: '2026' },
  'zeekr-7gt': { modelKode: 'AAF9', navn: '7GT', aarKode: 'MZ18', aar: '2026' },
  'zeekr-001': { modelKode: 'AAB9', navn: '001', aarKode: 'MZ14', aar: '2025' },
};

// Zeekr-site + sprog pr. garage-sprog. Engelsk: Zeekr har intet "Norden"-
// engelsk site; en-se (Sverige, engelsk) er det nordiske valg.
const SPROG: Record<UiSprog, { site: string; kode: string; navn: string }> = {
  da: { site: 'da-dk', kode: 'da_DK', navn: 'Dansk' },
  sv: { site: 'sv-se', kode: 'sv_SE', navn: 'Svenska' },
  en: { site: 'en-se', kode: 'en_US', navn: 'English' },
  // P77: Zeekrs norske site er nb-no med sprogkoden nb (IKKE nb_NO), fundet
  // 4-12. N4: alle 4 links åbnet i Chrome 4-12 - "7X | 2026 | Norsk |" osv. og
  // norske kapitler ("Farlige situasjoner", "Lading"/"Lader").
  nb: { site: 'nb-no', kode: 'nb', navn: 'Norsk' },
};

export function zeekrManual(
  modelSlug: string,
  sprog: UiSprog,
): { url: string; navn: string; aar: string } | null {
  const m = ZEEKR_MANUALER[modelSlug];
  if (!m) return null;
  const s = SPROG[sprog] ?? SPROG.da;
  const q = new URLSearchParams({
    vk: m.modelKode,
    vn: m.navn,
    yk: m.aarKode,
    yn: m.aar,
    lk: s.kode,
    ln: s.navn,
  });
  return { url: `https://www.zeekr.eu/${s.site}/manual-result?${q.toString()}`, navn: m.navn, aar: m.aar };
}
