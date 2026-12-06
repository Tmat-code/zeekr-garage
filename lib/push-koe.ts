// P93c: push-afsenderen - klokke -> push for alle typer. KUN server.
//
// Startes én gang fra instrumentation.ts, når Next-serveren starter. Hvert par
// sekunder spørges databasen (push_hent_koe, service-nøglen) om nye rækker
// under klokken. Databasen markerer dem atomisk (skip locked), så en række
// aldrig sendes to gange - heller ikke hvis der en dag kører to app-instanser.
//
// Hvorfor her og ikke i en separat arbejder eller fra hver handling:
//  - ALLE klokke-beskeder laves af triggere i databasen (forum, meldinger,
//    beskeder, events, OTA, moderation ...). Én kø fanger dem alle, også
//    fremtidige typer, uden at røre hver enkelt handling.
//  - Appen har allerede ordbøgerne (samme tekst og sprog som klokken), VAPID-
//    nøglerne og service-nøglen - ingen ny container, ingen ekstra RAM på Pixa.
//  - Er databasen eller appen nede, venter rækkerne bare i køen og sendes, når
//    alt er oppe igen (rækker over 60 min springes over i databasen).
//
// Slå fra uden ny kode: sæt PUSH_KOE=fra i Coolify og redeploy.

import { supabaseService } from '@/lib/supabase/service';
import { sendPush, type PushAbonnement } from '@/lib/push-send';
import { bygPushBesked, type KoeRaekke } from '@/lib/push-besked';

const INTERVAL_MS = 4_000;
const MAKS_PAUSE_MS = 60_000;
const PR_RUNDE = 50;

type Raekke = KoeRaekke & { modtager_id: string; enheder: PushAbonnement[] | null };

const sov = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function runde(): Promise<number> {
  const sb = supabaseService();
  const { data, error } = await sb.rpc('push_hent_koe', { p_max: PR_RUNDE });
  if (error) throw new Error(error.message);
  const rows = (Array.isArray(data) ? data : []) as Raekke[];

  for (const r of rows) {
    const besked = bygPushBesked(r);
    const enheder = Array.isArray(r.enheder) ? r.enheder : [];
    const sendt: string[] = [];
    const doede: string[] = [];
    for (const e of enheder) {
      const res = await sendPush(e, besked);
      if (res === 'sendt') sendt.push(e.endpoint);
      else if (res === 'udloebet') doede.push(e.endpoint);
    }
    // 404/410: enheden findes ikke længere hos Apple/Google -> væk.
    if (doede.length) {
      await sb.from('push_abonnementer').delete().in('endpoint', doede);
      console.log('[P93c push] fjernede', doede.length, 'døde enhed(er)');
    }
    if (sendt.length) {
      await sb.from('push_abonnementer').update({ sidst_brugt: new Date().toISOString() }).in('endpoint', sendt);
    }
    const status = sendt.length ? 'sendt' : doede.length === enheder.length && enheder.length ? 'udloebet' : 'fejl';
    await sb.from('notifications').update({ push_status: status }).eq('id', r.id);
  }
  return rows.length;
}

async function loekke(): Promise<void> {
  let pause = INTERVAL_MS;
  let sidstLogget = 0;
  for (;;) {
    try {
      let n = await runde();
      // Kom der en fuld runde, er der måske flere - tag dem straks.
      while (n >= PR_RUNDE) n = await runde();
      if (pause !== INTERVAL_MS) console.log('[P93c push] forbindelsen til databasen er tilbage');
      pause = INTERVAL_MS;
    } catch (e) {
      // Databasen nede (fx opdatering) -> vent længere og længere, op til 1 min.
      // Ventende rækker bliver liggende og sendes, når den er tilbage.
      pause = Math.min(MAKS_PAUSE_MS, pause * 2);
      if (Date.now() - sidstLogget > 60_000) {
        console.error('[P93c push] kunne ikke hente køen:', String((e as Error)?.message ?? e).slice(0, 200));
        sidstLogget = Date.now();
      }
    }
    await sov(pause);
  }
}

export function startPushKoe(): void {
  const g = globalThis as typeof globalThis & { __zgPushKoe?: boolean };
  if (g.__zgPushKoe) return;
  if ((process.env.PUSH_KOE || '').trim().toLowerCase() === 'fra') {
    console.log('[P93c push] slået fra (PUSH_KOE=fra)');
    return;
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
    console.log('[P93c push] starter ikke: service-nøgle eller VAPID-nøgler mangler');
    return;
  }
  g.__zgPushKoe = true;
  console.log('[P93c push] afsender startet');
  void loekke();
}
