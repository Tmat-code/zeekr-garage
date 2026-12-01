'use server';

// Admin-kun-handlinger i Værkstedet (rolle-styring, oprydning, forside-besked).
// Udskilt fra app/admin/actions.ts i U6: admin-kun-flader forbliver DANSKE
// (design valg 2), så de kaster stadig dansk tekst; moderator-handlingerne i
// actions.ts returnerer fejl-nøgler på moderatorens sprog.

import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { erAdmin, erSuperadmin } from '@/lib/admin';
import { rensOversaettelser, OVERSAETTELSE_MAKS_BESKED, type Oversaettelser } from '@/lib/i18n/indhold';
import type { AlleBruger } from '@/lib/queries-admin';
import { supabaseService } from '@/lib/supabase/service';
import { dkInputTilIso } from '@/lib/dk-tid';
import {
  BILLED_SPOR,
  BESKED_SPOR,
  findForaeldreloese,
  fjernFiler,
} from '@/lib/storage-oprydning';

function revalider() {
  revalidatePath('/admin');
  revalidatePath('/');
}

// --- Adgange (kun admin) ---
// --- Rolle-governance (P32): KUN superadmin giver/fjerner admin+moderator ---
export async function inviterBruger(email: string, rolle: string): Promise<'sat' | 'inviteret'> {
  if (!(await erSuperadmin())) throw new Error('Kun superadmin.');
  const e = email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw new Error('Ugyldig email.');
  if (rolle !== 'admin' && rolle !== 'moderator') throw new Error('Ugyldig rolle.');
  const sb = supabaseServer();
  const { data, error } = await sb.rpc('admin_inviter', { p_email: e, p_rolle: rolle });
  if (error) throw new Error(error.message);
  revalidatePath('/admin/adgange');
  return (data as 'sat' | 'inviteret') ?? 'inviteret';
}

// Søg blandt ALLE oprettede brugere (email eller visningsnavn). Admin-gated.
export async function soegBrugere(soeg: string): Promise<AlleBruger[]> {
  if (!(await erSuperadmin())) throw new Error('Kun superadmin.');
  const sb = supabaseServer();
  const { data, error } = await sb.rpc('admin_alle_brugere', { p_soeg: soeg.trim() });
  if (error) throw new Error(error.message);
  return (data ?? []) as AlleBruger[];
}

export async function saetRolle(brugerId: string, rolle: string | null): Promise<void> {
  if (!(await erSuperadmin())) throw new Error('Kun superadmin.');
  const sb = supabaseServer();
  const { error } = await sb.rpc('admin_saet_rolle', { p_bruger: brugerId, p_rolle: rolle });
  if (error) throw new Error(error.message);
  revalidatePath('/admin/adgange');
  revalidatePath('/admin');
}

export async function fjernInvitation(email: string): Promise<void> {
  if (!(await erSuperadmin())) throw new Error('Kun superadmin.');
  const sb = supabaseServer();
  const { error } = await sb.rpc('admin_fjern_invitation', { p_email: email.toLowerCase() });
  if (error) throw new Error(error.message);
  revalidatePath('/admin/adgange');
}

// --- Oprydning: fjern bekræftelser (stemmer) før en dato (kun admin) ---
function gyldigDato(dato: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dato);
}

export async function taelBekraeftelserFoer(dato: string): Promise<number> {
  if (!(await erAdmin())) throw new Error('Kun admin.');
  if (!gyldigDato(dato)) throw new Error('Ugyldig dato.');
  const sb = supabaseServer();
  const { count, error } = await sb
    .from('confirmations')
    .select('*', { count: 'exact', head: true })
    .lt('created_at', `${dato}T00:00:00.000Z`);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function fjernBekraeftelserFoer(dato: string): Promise<number> {
  if (!(await erAdmin())) throw new Error('Kun admin.');
  if (!gyldigDato(dato)) throw new Error('Ugyldig dato.');
  const sb = supabaseServer();
  const { data, error } = await sb
    .from('confirmations')
    .delete()
    .lt('created_at', `${dato}T00:00:00.000Z`)
    .select('id');
  if (error) throw new Error(error.message);
  revalider();
  return (data ?? []).length;
}

// --- Oprydning: forældreløse billed-filer i storage (P9/P10, kun admin) ---
// Finder/rydder objekter i 'forum'-, 'meld'- og 'besked'-bucketen uden en
// levende reference i forum_post_images / issue_images / message_images (fx
// compose-uploads der blev fortrudt). Soft-removed forum-indhold + skjulte
// samtaler beholder deres rækker og røres IKKE. Serveren rescanner selv ved
// sletning - klienten sender ingen paths.
//
// De to offentlige spor (forum/meld) køres med den almindelige klient; det
// private besked-spor køres med SERVICE-ROLLEN (bucketen har ingen læse-policy).
// Ét tal pr. offentligt spor (bucket-navn -> antal) + det private besked-spor.
type OprydTal = { forum: number; meld: number; avatar: number; besked: number };

export async function taelForaeldreloeseFiler(): Promise<OprydTal> {
  if (!(await erAdmin())) throw new Error('Kun admin.');
  const sb = supabaseServer();
  const svc = supabaseService();
  const [res, beskedRes] = await Promise.all([
    Promise.all(BILLED_SPOR.map((s) => findForaeldreloese(sb, s.bucket, s.tabel, s.kolonne))),
    findForaeldreloese(svc, BESKED_SPOR.bucket, BESKED_SPOR.tabel),
  ]);
  const pr = new Map(BILLED_SPOR.map((s, i) => [s.bucket, res[i].foraeldreloese.length]));
  return {
    forum: pr.get(BILLED_SPOR[0].bucket) ?? 0,
    meld: pr.get(BILLED_SPOR[1].bucket) ?? 0,
    avatar: pr.get(BILLED_SPOR[2].bucket) ?? 0,
    besked: beskedRes.foraeldreloese.length,
  };
}

export async function rydForaeldreloeseFiler(): Promise<OprydTal> {
  if (!(await erAdmin())) throw new Error('Kun admin.');
  const sb = supabaseServer();
  const svc = supabaseService();
  const [res, beskedRes] = await Promise.all([
    Promise.all(BILLED_SPOR.map((s) => findForaeldreloese(sb, s.bucket, s.tabel, s.kolonne))),
    findForaeldreloese(svc, BESKED_SPOR.bucket, BESKED_SPOR.tabel),
  ]);
  const fjernet = new Map<string, number>();
  for (let i = 0; i < BILLED_SPOR.length; i++) {
    fjernet.set(BILLED_SPOR[i].bucket, await fjernFiler(sb, BILLED_SPOR[i].bucket, res[i].foraeldreloese));
  }
  const besked = await fjernFiler(svc, BESKED_SPOR.bucket, beskedRes.foraeldreloese);
  revalider();
  return {
    forum: fjernet.get(BILLED_SPOR[0].bucket) ?? 0,
    meld: fjernet.get(BILLED_SPOR[1].bucket) ?? 0,
    avatar: fjernet.get(BILLED_SPOR[2].bucket) ?? 0,
    besked,
  };
}

// --- P62: planlagte forside-beskeder (kun admin) ---
// Start/slut kommer som "YYYY-MM-DDTHH:MM" i DANSK tid og gemmes som UTC.
// Returnerer { ok, fejl } (Next skjuler kastede fejl i produktion, jf. P48).
export type ForsideSvar = { ok: true } | { ok: false; fejl: string };

async function forsideAdmin() {
  if (!(await erAdmin())) return null;
  const sb = supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  return { sb, uid: user?.id ?? null };
}

function forsidePeriode(starter: string, slutter: string | null):
  | { ok: true; starter: string; slutter: string | null }
  | { ok: false; fejl: string } {
  const s = dkInputTilIso(starter);
  if (!s) return { ok: false, fejl: 'Vælg en gyldig start (dato og klokkeslæt).' };
  if (!slutter || !slutter.trim()) return { ok: true, starter: s, slutter: null };
  const e = dkInputTilIso(slutter);
  if (!e) return { ok: false, fejl: 'Slut er ikke en gyldig dato og klokkeslæt.' };
  if (new Date(e) <= new Date(s)) return { ok: false, fejl: 'Slut skal ligge efter start.' };
  return { ok: true, starter: s, slutter: e };
}

export async function gemPlanlagtBesked(input: {
  id?: string | null;
  message: string;
  oversaettelser: Oversaettelser<'message'>;
  starter: string;
  slutter: string | null;
}): Promise<ForsideSvar> {
  const a = await forsideAdmin();
  if (!a) return { ok: false, fejl: 'Kun admin kan ændre forside-beskeder.' };
  const message = (input.message ?? '').trim();
  if (!message) return { ok: false, fejl: 'Skriv en besked.' };
  if (message.length > OVERSAETTELSE_MAKS_BESKED)
    return { ok: false, fejl: `Beskeden må højst være ${OVERSAETTELSE_MAKS_BESKED} tegn.` };
  const p = forsidePeriode(input.starter, input.slutter);
  if (!p.ok) return p;
  const raekke = {
    message,
    oversaettelser: rensOversaettelser(input.oversaettelser, ['message'], OVERSAETTELSE_MAKS_BESKED),
    starter: p.starter,
    slutter: p.slutter,
    updated_at: new Date().toISOString(),
    updated_by: a.uid,
  };
  const { error } = input.id
    ? await a.sb.from('site_announcements').update(raekke).eq('id', input.id)
    : await a.sb.from('site_announcements').insert({ ...raekke, created_by: a.uid });
  if (error) return { ok: false, fejl: 'Kunne ikke gemme beskeden. Prøv igen.' };
  revalider();
  return { ok: true };
}

// "Stop nu": slut sættes til nu, så beskeden forsvinder med det samme.
export async function stopPlanlagtBesked(id: string): Promise<ForsideSvar> {
  const a = await forsideAdmin();
  if (!a) return { ok: false, fejl: 'Kun admin kan ændre forside-beskeder.' };
  const nu = new Date().toISOString();
  const { error } = await a.sb
    .from('site_announcements')
    .update({ slutter: nu, updated_at: nu, updated_by: a.uid })
    .eq('id', id)
    .lte('starter', nu);
  if (error) return { ok: false, fejl: 'Kunne ikke stoppe beskeden. Prøv igen.' };
  revalider();
  return { ok: true };
}

export async function sletPlanlagtBesked(id: string): Promise<ForsideSvar> {
  const a = await forsideAdmin();
  if (!a) return { ok: false, fejl: 'Kun admin kan ændre forside-beskeder.' };
  const { error } = await a.sb.from('site_announcements').delete().eq('id', id);
  if (error) return { ok: false, fejl: 'Kunne ikke slette beskeden. Prøv igen.' };
  revalider();
  return { ok: true };
}
