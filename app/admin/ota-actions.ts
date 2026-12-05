'use server';

import { revalidatePath } from 'next/cache';
import { revaliderForumCache } from '@/lib/forum-cache-tag';
import { supabaseServer } from '@/lib/supabase/server';
import { erAdmin } from '@/lib/admin';
import { planlaegOtaOversaettelse } from '@/lib/ota-oversaet';
import { tolkVersion } from '@/lib/ota-version';

// OTA-opslag er admin-only (som P17/P18/P19). RPC'erne er selv er_admin()-gatede;
// vi dobbelt-gater her, saa en ikke-admin faar en ren fejl uden et RPC-kald.
// revalider rammer baade den offentlige side og admin-siden.
async function kraevAdmin() {
  if (!(await erAdmin())) throw new Error('Kun admin.');
}
function revalider() {
  revaliderForumCache(); // P49: modelforummets "Nyeste OS"-note er cachet
  revalidatePath('/software');
  revalidatePath('/admin/ota');
  revalidatePath('/admin/feedback'); // P63: listerne efter OTA
}

// U1b: læg sv/en-oversættelserne af OTA-noterne i baggrunds-køen efter et gem,
// så læserne på /software får dem fra cachen. Gemmet venter ikke på LibreTranslate,
// og køen kører én oversættelse ad gangen (samme kø som /software bruger).
function forvarm() {
  planlaegOtaOversaettelse(['en', 'sv', 'nb']);
}

// Normalisér changelog: een linje pr. punkt, trimmet, tomme linjer fjernet.
// Gemmes kanonisk (join med \n), saa visning bare kan splitte paa \n.
function normChangelog(raw: string): string {
  return raw
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .join('\n');
}

export type OtaInput = {
  version: string;
  releasedAt: string; // 'YYYY-MM-DD'
  changelog: string;
  note: string;
  modelIds: string[];
};

// P63: fejl RETURNERES som tekst (dansk, OTA-fanen er dansk efter U6), så de
// også vises i produktion, hvor Next skjuler teksten i en kastet fejl.
export type OtaSvar = { fejl: string } | void;

const VERSION_FEJL = 'Skriv versionen som fx OS 3.0.5, OS 2.2a eller OTA 5 (tal med punktum).';

// P86: ved RET må ændringslisten være tom (ældre versioner står kun med navn +
// dato); en NY OTA skal stadig have en ændringsliste.
function valider(input: OtaInput, tomOk = false): { cl: string; version: string } | { fejl: string } {
  const v = tolkVersion(input.version);
  if (!v) return { fejl: VERSION_FEJL };
  const cl = normChangelog(input.changelog);
  if (!cl && !tomOk) return { fejl: 'Changeloggen må ikke være tom.' };
  if (!input.modelIds || input.modelIds.length === 0) return { fejl: 'Vælg mindst én model.' };
  if (!input.releasedAt) return { fejl: 'Vælg en dato.' };
  return { cl, version: v.visning };
}

function dbFejl(besked: string): { fejl: string } {
  if (besked.includes('findes allerede')) return { fejl: 'Versionen findes allerede for en af de valgte modeller.' };
  if (besked.includes('software_updates_version_regel')) return { fejl: VERSION_FEJL };
  console.error('[ota] DB-fejl:', besked);
  return { fejl: 'Noget gik galt. Prøv igen.' };
}

export async function opretOta(input: OtaInput): Promise<OtaSvar> {
  await kraevAdmin();
  const val = valider(input);
  if ('fejl' in val) return val;
  const { cl, version } = val;
  const sb = supabaseServer();
  const { error } = await sb.rpc('admin_opret_ota', {
    p_version: version,
    p_released_at: input.releasedAt,
    p_changelog: cl,
    p_note: input.note.trim(),
    p_model_ids: input.modelIds,
  });
  if (error) return dbFejl(error.message);
  revalider();
  forvarm();
}

export async function retOta(id: string, input: OtaInput): Promise<OtaSvar> {
  await kraevAdmin();
  const val = valider(input, true);
  if ('fejl' in val) return val;
  const { cl, version } = val;
  const sb = supabaseServer();
  const { error } = await sb.rpc('admin_ret_ota', {
    p_id: id,
    p_version: version,
    p_released_at: input.releasedAt,
    p_changelog: cl,
    p_note: input.note.trim(),
    p_model_ids: input.modelIds,
  });
  if (error) return dbFejl(error.message);
  revalider();
  forvarm();
}

export async function sletOta(id: string): Promise<void> {
  await kraevAdmin();
  const sb = supabaseServer();
  const { error } = await sb.rpc('admin_slet_ota', { p_id: id });
  if (error) throw new Error(error.message);
  revalider();
}
