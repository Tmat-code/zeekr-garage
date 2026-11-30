import { revalidateTag } from 'next/cache';

// P53: ét fælles tag for de cachede meldinger (lib/melding-cache.ts): listen
// (forside, /feedback, /meld) og den enkelte melding (/melding/<id>).
// Hver skrivning der kan ændre en melding (ny melding, "mig med", kommentar,
// status/kategori/alvor/sprog/ret/slet i Værkstedet, sammenlæg/fortryd,
// rapport-markering, audit-fortryd, navn/avatar/bil, bruger-sanktioner,
// bugherrer-sync) kalder revaliderMeldingCache(), og næste visning henter
// frisk med det samme (Next blokerer på et revalideret tag).
export const MELDING_CACHE_TAG = 'p53-meldinger';

// Sikkerhedsnet for ændringer uden om appen (Studio, migrationer, en konto
// slettet i Studio). Højst så mange sekunder gammelt.
export const MELDING_CACHE_SEKUNDER = 60;

export function revaliderMeldingCache(): void {
  try {
    revalidateTag(MELDING_CACHE_TAG);
  } catch {
    // Uden for en request (fx tests) - intet at revalidere.
  }
}
