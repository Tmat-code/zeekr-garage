'use server';

import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { tolkVersion } from '@/lib/ota-version';

// P63: svar / fjern svar på "Stadig der / Rettet for mig". Returnerer
// fejl-NØGLER (U5-mønstret), som klienten slår op i ordbogen.

export type OtaSvarFejl =
  | 'logInd'
  | 'spaerret'
  | 'ikkeAktivt'
  | 'ikkeEjer'
  | 'ugyldigVersion'
  | 'forMange'
  | 'ukendt';

export type OtaSvarResultat = { ok: true } | { ok: false; fejl: OtaSvarFejl };

function fejlFraDb(besked: string): OtaSvarFejl {
  const m = besked.toLowerCase();
  if (m.includes('p63: log ind')) return 'logInd';
  if (m.includes('p63: spaerret')) return 'spaerret';
  if (m.includes('p63: ikke aktivt')) return 'ikkeAktivt';
  if (m.includes('p63: ikke ejer')) return 'ikkeEjer';
  if (m.includes('p63: ugyldig version')) return 'ugyldigVersion';
  if (m.includes('p63: for mange')) return 'forMange';
  if (/row-level security|permission denied/.test(m)) return 'logInd';
  return 'ukendt';
}

function revalider(issueId: string) {
  revalidatePath(`/melding/${issueId}`);
  revalidatePath('/admin/feedback');
}

export async function svarOta(
  issueId: string,
  modelId: string,
  version: string,
  svar: 'stadig' | 'rettet',
): Promise<OtaSvarResultat> {
  if (svar !== 'stadig' && svar !== 'rettet') return { ok: false, fejl: 'ukendt' };
  if (!tolkVersion(version)) return { ok: false, fejl: 'ugyldigVersion' };
  const sb = supabaseServer();
  const { error } = await sb.rpc('ota_svar_saet', {
    p_issue_id: issueId,
    p_model_id: modelId,
    p_version: version,
    p_svar: svar,
  });
  if (error) {
    const fejl = fejlFraDb(error.message);
    if (fejl === 'ukendt') console.error('[p63] svar:', error.message);
    return { ok: false, fejl };
  }
  revalider(issueId);
  return { ok: true };
}

export async function fjernOtaSvar(
  issueId: string,
  modelId: string,
  noegle: string,
): Promise<OtaSvarResultat> {
  const sb = supabaseServer();
  const { error } = await sb.rpc('ota_svar_fjern', {
    p_issue_id: issueId,
    p_model_id: modelId,
    p_noegle: noegle,
  });
  if (error) {
    const fejl = fejlFraDb(error.message);
    if (fejl === 'ukendt') console.error('[p63] fjern:', error.message);
    return { ok: false, fejl };
  }
  revalider(issueId);
  return { ok: true };
}
