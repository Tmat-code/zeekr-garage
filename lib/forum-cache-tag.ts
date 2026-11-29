import { revalidateTag } from 'next/cache';

// P49: ét fælles tag for alle cachede forum-opslag (lib/forum-cache.ts).
// Hver skrivning der kan ændre noget på forumsiderne (tråd, svar, ret, flyt
// emne, moderering, kategori/regler, model, OTA, profil/bil, audit-fortryd)
// kalder revaliderForumCache(), og næste visning henter frisk fra databasen
// med det samme (Next blokerer på et revalideret tag - ingen gammel side).
// Skrivninger er sjældne i forhold til visninger, så ét tag er nok og kan ikke
// glemme en afhængighed (fx forfatternavne i trådlisten).
export const FORUM_CACHE_TAG = 'p49-forum';

// Sikkerhedsnet for ændringer der ikke går gennem appen (Studio, migrationer)
// og for visningstal (bump_thread_view revaliderer bevidst IKKE - så ville
// hver visning tømme cachen). Højst så mange sekunder gammelt.
export const FORUM_CACHE_SEKUNDER = 60;

export function revaliderForumCache(): void {
  try {
    revalidateTag(FORUM_CACHE_TAG);
  } catch {
    // Uden for en request (fx tests) - intet at revalidere.
  }
}
