'use server';

import { revalidatePath } from 'next/cache';
import { revaliderForumCache } from '@/lib/forum-cache-tag';
import { supabaseServer } from '@/lib/supabase/server';
import { erAdmin, erModerator } from '@/lib/admin';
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

// P94b: opret returnerer det nye id, så Værkstedet kan åbne "Koble til fejl".
export async function opretOta(input: OtaInput): Promise<{ fejl: string } | { id: string }> {
  await kraevAdmin();
  const val = valider(input);
  if ('fejl' in val) return val;
  const { cl, version } = val;
  const sb = supabaseServer();
  const { data, error } = await sb.rpc('admin_opret_ota', {
    p_version: version,
    p_released_at: input.releasedAt,
    p_changelog: cl,
    p_note: input.note.trim(),
    p_model_ids: input.modelIds,
  });
  if (error) return dbFejl(error.message);
  revalider();
  forvarm();
  return { id: String(data) };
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

// ===========================================================================
// P94b: kobl en note-linje til de meldte fejl, den handler om.
// RPC'erne er selv er_moderator()-gatede; vi dobbelt-gater her. P94 ændrer
// ALDRIG status på en melding, sender ingen klokke og ingen mail.
// ===========================================================================

export type KoblingFund = {
  issueId: string;
  titel: string;
  status: string;
  migMed: number;
  modeller: string;
  kobletLinje: number | null; // allerede koblet til denne OTA på linje N
};

function koblingFejl(besked: string): { fejl: string } {
  const m = besked.toLowerCase();
  if (m.includes('p94: kun moderator')) return { fejl: 'Kun moderator/admin kan koble.' };
  if (m.includes('p94: ota findes ikke')) return { fejl: 'OTA-opslaget findes ikke længere.' };
  if (m.includes('p94: linjen findes ikke'))
    return { fejl: 'Linjen findes ikke længere i noten. Genindlæs siden og prøv igen.' };
  if (m.includes('p94: melding kan ikke kobles'))
    return { fejl: "Kun åbne fejl på OTA'ens modeller kan kobles." };
  if (m.includes('could not find the function') || m.includes('does not exist'))
    return { fejl: 'Koblingen er ikke slået til endnu (migrationen mangler).' };
  console.error('[ota-kobling] DB-fejl:', besked);
  return { fejl: 'Noget gik galt. Prøv igen.' };
}

function revaliderKobling(issueId?: string) {
  revalidatePath('/admin/ota');
  if (issueId) revalidatePath(`/melding/${issueId}`);
}

export async function soegFejlTilOta(
  updateId: string,
  soeg: string,
): Promise<{ fejl: string } | { fund: KoblingFund[] }> {
  if (!(await erModerator())) return { fejl: 'Kun moderator/admin kan koble.' };
  const sb = supabaseServer();
  const { data, error } = await sb.rpc('ota_kobling_soeg', { p_update_id: updateId, p_soeg: soeg.slice(0, 80) });
  if (error) return koblingFejl(error.message);
  return {
    fund: ((data ?? []) as any[]).map((r) => ({
      issueId: r.issue_id,
      titel: r.titel,
      status: r.status,
      migMed: r.mig_med ?? 0,
      modeller: r.modeller ?? '',
      kobletLinje: r.koblet_linje ?? null,
    })),
  };
}

export async function koblFejl(updateId: string, issueId: string, linjeNr: number): Promise<OtaSvar> {
  if (!(await erModerator())) return { fejl: 'Kun moderator/admin kan koble.' };
  const sb = supabaseServer();
  const { error } = await sb.rpc('ota_kobling_saet', {
    p_update_id: updateId,
    p_issue_id: issueId,
    p_linje_nr: linjeNr,
  });
  if (error) return koblingFejl(error.message);
  revaliderKobling(issueId);
}

export async function fjernKobling(id: string, issueId: string): Promise<OtaSvar> {
  if (!(await erModerator())) return { fejl: 'Kun moderator/admin kan koble.' };
  const sb = supabaseServer();
  const { error } = await sb.rpc('ota_kobling_fjern', { p_id: id });
  if (error) return koblingFejl(error.message);
  revaliderKobling(issueId);
}
