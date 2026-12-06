import { supabaseServer } from '@/lib/supabase/server';

// P94b: alle koblinger (note-linje <-> meldt fejl) til Værkstedet -> OTA,
// grupperet pr. OTA-opslag. Tom ved fejl (fx migrationen ikke kørt), så
// OTA-fanen virker som før.

export type OtaKobling = {
  id: string;
  updateId: string;
  issueId: string;
  linjeNr: number;
  linjeTekst: string;
  titel: string;
  status: string;
  migMed: number;
};

export async function hentOtaKoblinger(): Promise<Record<string, OtaKobling[]>> {
  const sb = supabaseServer();
  const { data, error } = await sb
    .from('issue_ota_naevnt')
    .select(
      'id, update_id, issue_id, linje_nr, linje_tekst, created_at, ' +
        'issue:issues ( title, status, legacy_stemmer, confirmations ( count ) )',
    )
    .order('created_at', { ascending: true });
  if (error || !data) return {};
  const pr: Record<string, OtaKobling[]> = {};
  for (const r of data as any[]) {
    const antal = Array.isArray(r.issue?.confirmations) ? r.issue.confirmations[0]?.count ?? 0 : 0;
    (pr[r.update_id] ??= []).push({
      id: r.id,
      updateId: r.update_id,
      issueId: r.issue_id,
      linjeNr: r.linje_nr,
      linjeTekst: r.linje_tekst,
      titel: r.issue?.title ?? '',
      status: r.issue?.status ?? '',
      migMed: antal + (r.issue?.legacy_stemmer ?? 0),
    });
  }
  return pr;
}
