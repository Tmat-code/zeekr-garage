import { supabaseServer } from '@/lib/supabase/server';
import {
  bygZeekrNej,
  sorterZeekrNej,
  type ZeekrNejKobling,
  type ZeekrNejPost,
  type ZeekrNejSvar,
} from '@/lib/zeekr-nej-kerne';

// P94c: hent koblingerne (P94b) + ejernes svar (P63) og byg "Zeekr siger
// rettet, ejerne siger nej". Kun læsning - intet skrives, ingen status ændres.
// Fejler et kald (fx migrationen fra P94b mangler), gives en tom liste, så
// rapporten og Værkstedet virker som før.

const OTA_EMBED = 'ota:software_updates ( id, version, version_noegle, software_update_models ( model_id ) )';

function tilKobling(r: any): ZeekrNejKobling | null {
  if (!r?.ota) return null;
  return {
    issueId: r.issue_id,
    updateId: r.ota.id,
    version: r.ota.version,
    noegle: r.ota.version_noegle ?? null,
    modelIds: ((r.ota.software_update_models ?? []) as any[]).map((s) => s.model_id),
    linjeNr: r.linje_nr,
    linjeTekst: r.linje_tekst,
  };
}

// Rapporten: koblinger for de givne meldinger. Svarene kommer fra rapportens
// eget kald (rapport_ota_svar), så der kun kaldes én gang.
export async function hentKoblingerTilRapport(issueIds: string[]): Promise<ZeekrNejKobling[]> {
  if (issueIds.length === 0) return [];
  const { data, error } = await supabaseServer()
    .from('issue_ota_naevnt')
    .select(`issue_id, linje_nr, linje_tekst, ${OTA_EMBED}`)
    .in('issue_id', issueIds);
  if (error || !data) return [];
  return (data as any[]).map(tilKobling).filter((k): k is ZeekrNejKobling => k !== null);
}

export type ZeekrNejListePost = ZeekrNejPost & { titel: string };

// Værkstedet -> Feedback: alle koblinger på åbne, ikke-sammenlagte fejl
// (samme udvalg som P63's lister), sorteret: nej / for få svar / ikke nej.
export async function hentZeekrNejListe(): Promise<ZeekrNejListePost[]> {
  const sb = supabaseServer();
  const [kob, ov] = await Promise.all([
    sb
      .from('issue_ota_naevnt')
      .select(`issue_id, linje_nr, linje_tekst, issue:issues ( title, type, status, sammenlagt_i ), ${OTA_EMBED}`),
    sb.rpc('ota_svar_oversigt'),
  ]);
  if (kob.error || !kob.data) return [];
  const titler = new Map<string, string>();
  const koblinger: ZeekrNejKobling[] = [];
  for (const r of kob.data as any[]) {
    const i = r.issue;
    if (!i || i.type !== 'fejl' || i.sammenlagt_i) continue;
    if (!['ny', 'bekraeftet', 'sendt_til_zeekr'].includes(String(i.status))) continue;
    const k = tilKobling(r);
    if (!k) continue;
    titler.set(k.issueId, i.title ?? '');
    koblinger.push(k);
  }
  const svar: ZeekrNejSvar[] = ov.error || !ov.data
    ? []
    : (ov.data as any[]).map((r) => ({
        issueId: r.issue_id,
        modelId: r.model_id,
        noegle: r.version_noegle,
        stadig: Number(r.stadig ?? 0),
        rettet: Number(r.rettet ?? 0),
      }));
  return sorterZeekrNej(bygZeekrNej(koblinger, svar)).map((p) => ({ ...p, titel: titler.get(p.issueId) ?? '' }));
}
