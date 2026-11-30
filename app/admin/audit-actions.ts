'use server';

import { revalidatePath } from 'next/cache';
import { revaliderForumCache } from '@/lib/forum-cache-tag';
import { revaliderMeldingCache } from '@/lib/melding-cache-tag';
import { supabaseServer } from '@/lib/supabase/server';
import { erSuperadmin } from '@/lib/admin';
import {
  getAuditSpor,
  getAuditSeneste,
  type AuditSide,
} from '@/lib/queries-admin';
import {
  auditFejl,
  AUDIT_FEJL,
  AUDIT_UKENDT_HENT,
  type AuditSvar,
} from '@/lib/audit-fejl';

// Audit-fladen er superadmin-only. RPC'erne gater ogsaa selv i DB
// (where er_superadmin()), men vi stopper tidligt her.
//
// P48: ingen af funktionerne KASTER. Next skjuler kastede server-action-fejl i
// produktion ("An error occurred in the Server Components render..."), saa den
// rigtige besked naaede aldrig UI'et. Nu returneres { ok, data } / { ok:false, besked }.

const KUN_SUPER = { ok: false as const, besked: AUDIT_FEJL['Kun superadmin.'], endelig: true };

export async function hentAuditSpor(
  aktoer: string | null,
  limit = 50,
  offset = 0,
): Promise<AuditSvar<AuditSide>> {
  try {
    if (!(await erSuperadmin())) return KUN_SUPER;
    return { ok: true, data: await getAuditSpor(aktoer, limit, offset) };
  } catch (e) {
    console.error('[audit] hentAuditSpor', e);
    return { ok: false, besked: AUDIT_UKENDT_HENT, endelig: false };
  }
}

export async function hentAuditSeneste(limit = 50, offset = 0): Promise<AuditSvar<AuditSide>> {
  try {
    if (!(await erSuperadmin())) return KUN_SUPER;
    return { ok: true, data: await getAuditSeneste(limit, offset) };
  } catch (e) {
    console.error('[audit] hentAuditSeneste', e);
    return { ok: false, besked: AUDIT_UKENDT_HENT, endelig: false };
  }
}

// Revert: skriv OLD-snapshotten tilbage (kun sikker delmaengde + "uroert siden"-
// guard - alt haandhaeves i superadmin_revert). RPC'ens afvisning (fx "Raekken er
// aendret siden") returneres som dansk tekst; endelig=true betyder at knappen
// ikke skal klikkes igen.
export async function fortrydHaendelse(auditId: number): Promise<AuditSvar<string>> {
  try {
    if (!(await erSuperadmin())) return KUN_SUPER;
    const sb = supabaseServer();
    const { data, error } = await sb.rpc('superadmin_revert', { p_audit_id: auditId });
    if (error) {
      const f = auditFejl(error.message);
      if (!f.endelig) console.error('[audit] superadmin_revert', auditId, error.message);
      return { ok: false, ...f };
    }
    // P49: et fortryd kan ramme enhver tabel (også forum-tråde/-indlæg/kategorier).
    revaliderForumCache();
    revaliderMeldingCache(); // P53: ... og meldinger, stemmer, kommentarer
    revalidatePath('/admin/audit');
    revalidatePath('/admin');
    return { ok: true, data: (data as string) ?? 'Fortrudt.' };
  } catch (e) {
    console.error('[audit] fortrydHaendelse', auditId, e);
    return { ok: false, ...auditFejl(null) };
  }
}
