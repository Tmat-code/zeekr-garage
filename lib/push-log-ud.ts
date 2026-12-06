// P93c: ved log ud på en enhed fjernes DENNE enheds push, så en logget-ud
// telefon ikke længere får beskeder. Klient-kode. Best-effort med kort loft:
// log ud må aldrig hænge på push. Returnerer enhedens adresse (endpoint), så
// serveren også kan slette rækken, mens man stadig er logget ind.

export async function afmeldDenneEnhed(maksMs = 1500): Promise<string | null> {
  const arbejde = (async () => {
    try {
      const nav = navigator as Navigator & { clearAppBadge?: () => Promise<void> };
      nav.clearAppBadge?.()?.catch(() => undefined);
      if (!('serviceWorker' in navigator)) return null;
      const reg = await navigator.serviceWorker.getRegistration('/');
      const sub = await reg?.pushManager?.getSubscription();
      if (!sub) return null;
      const endpoint = sub.endpoint;
      await sub.unsubscribe().catch(() => false);
      return endpoint;
    } catch {
      return null;
    }
  })();
  const loft = new Promise<null>((r) => setTimeout(() => r(null), maksMs));
  return Promise.race([arbejde, loft]);
}
