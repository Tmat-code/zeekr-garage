// P93c: ved log ud på en enhed fjernes DENNE enheds push, så en logget-ud
// telefon ikke længere får beskeder. Klient-kode. Best-effort med kort loft:
// log ud må aldrig hænge på push. Returnerer enhedens adresse (endpoint), så
// serveren kan slette rækken, mens man stadig er logget ind.
//
// P93e: browserens tilmelding bliver liggende (afmeldes IKKE her). Uden en
// række på serveren sendes der intet til enheden, og når samme konto logger
// ind igen, kobler lib/push-genoptag.ts den på igen uden spørgsmål. Kun
// "slå fra" i Min garage afmelder browseren og glemmer "push ønsket".

export async function afmeldDenneEnhed(maksMs = 1500): Promise<string | null> {
  const arbejde = (async () => {
    try {
      const nav = navigator as Navigator & { clearAppBadge?: () => Promise<void> };
      nav.clearAppBadge?.()?.catch(() => undefined);
      if (!('serviceWorker' in navigator)) return null;
      const reg = await navigator.serviceWorker.getRegistration('/');
      const sub = await reg?.pushManager?.getSubscription();
      if (!sub) return null;
      // Ryd garagens beskeder fra låseskærmen - en logget-ud enhed skal ikke
      // vise dem.
      const vist = await reg?.getNotifications?.().catch(() => []);
      vist?.forEach((n) => n.close());
      return sub.endpoint;
    } catch {
      return null;
    }
  })();
  const loft = new Promise<null>((r) => setTimeout(() => r(null), maksMs));
  return Promise.race([arbejde, loft]);
}
