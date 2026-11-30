import { cache } from 'react';
import { hentBruger, hentMinProfil } from '@/lib/supabase/server';

// Rolle-model: superadmin (Torben alene, DB-only) > admin (formand) = alt >
// moderator = moderere board'et. null = almindelig.
// superadmin er et AEGTE superset: den har alle admin- OG moderator-rettigheder.
export type Rolle = 'superadmin' | 'admin' | 'moderator' | null;

// Rene praedikater (til inline-tjek i pages/komponenter, saa superadmin altid
// taeller som admin/moderator - praecis som er_admin()/er_moderator() i DB).
export function rolleErAdmin(r: Rolle): boolean {
  return r === 'admin' || r === 'superadmin';
}
export function rolleErModerator(r: Rolle): boolean {
  return r === 'admin' || r === 'moderator' || r === 'superadmin';
}
export function rolleErSuperadmin(r: Rolle): boolean {
  return r === 'superadmin';
}

export type AdminKontekst = {
  user: Awaited<ReturnType<typeof hentUser>>;
  rolle: Rolle;
  displayName: string | null;
};

async function hentUser() {
  return hentBruger();
}

// Hent bruger + rolle + visningsnavn i ét kald (bruges af /admin-gaten og headeren).
// P49: cache() pr. request - headeren og siden deler nu ét opslag (før kaldte
// de hver for sig getUser() + profiles). Brugeren valideres stadig mod GoTrue
// (hentBruger), og rollen læses fra profiles som før.
export const adminKontekst = cache(async (): Promise<AdminKontekst> => {
  // P52: bruger og profil samtidig (profilen starter sit opslag parallelt med
  // getUser() og bruges kun, når brugeren er bekræftet).
  const [user, p] = await Promise.all([hentBruger(), hentMinProfil()]);
  if (!user) return { user: null, rolle: null, displayName: null };
  return {
    user,
    rolle: ((p?.role as Rolle) ?? null),
    displayName: p?.display_name ?? null,
  };
});

export async function minRolle(): Promise<Rolle> {
  return (await adminKontekst()).rolle;
}

export async function erAdmin(): Promise<boolean> {
  return rolleErAdmin(await minRolle());
}

export async function erModerator(): Promise<boolean> {
  return rolleErModerator(await minRolle());
}

export async function erSuperadmin(): Promise<boolean> {
  return rolleErSuperadmin(await minRolle());
}
