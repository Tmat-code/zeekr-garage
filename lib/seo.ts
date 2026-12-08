// P46: SEO-helpere - fælles metadata pr. side (titel, beskrivelse, canonical,
// Open Graph) + en anonym Supabase-klient til sitemap'en.
//
// Sprog/hreflang (afklaret med Torben 28-11): sproget styres af cookie/profil på
// SAMME URL (intet /sv- eller /en-præfiks), så der er ingen sprog-URL'er at pege
// på med hreflang. Canonical = den ene URL; Google (uden cookie og uden
// Accept-Language) ser den danske udgave. Derfor INGEN hreflang.
// ÆNDRET 8-12 (Torben): sider findes nu også som ?sprog=sv/nb/en med hreflang -
// se lib/seo-sprog.ts og sideAlternates() nederst.
import type { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';
import { headers } from 'next/headers';
import { SITE } from '@/lib/config';
import { SPROG_URL_HEADER, erUiSprog, type UiSprog } from '@/lib/i18n/sprog';
import { sprogAlternates } from '@/lib/seo-sprog';

export { metaBeskrivelse } from '@/lib/sitemap-kerne';

export const SITE_ORIGIN = `https://${SITE.domain}`;
const OG_BILLEDE = '/og-default.png';

// Fælles metadata for en indholds-side. Next fletter openGraph/twitter SHALLOW
// (sidens objekt erstatter layoutets helt), så billede + siteName gentages her.
export function sideMeta(o: {
  titel: string;
  beskrivelse?: string;
  sti: string; // fx /melding/<id> - metadataBase (layout) gør den absolut
  ogLocale: string;
  type?: 'website' | 'article';
}): Metadata {
  return {
    title: o.titel,
    ...(o.beskrivelse ? { description: o.beskrivelse } : {}),
    alternates: sideAlternates(o.sti),
    openGraph: {
      type: o.type ?? 'website',
      locale: o.ogLocale,
      siteName: SITE.name,
      url: o.sti,
      title: o.titel,
      ...(o.beskrivelse ? { description: o.beskrivelse } : {}),
      images: [{ url: OG_BILLEDE, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title: o.titel,
      ...(o.beskrivelse ? { description: o.beskrivelse } : {}),
      images: [OG_BILLEDE],
    },
  };
}

// Anonym klient UDEN cookies: sitemap'en skal vise præcis det, en anonym
// besøgende (og Google) må se via RLS - aldrig noget en indlogget moderator ser.
export function supabaseAnonym() {
  const url = process.env.SUPABASE_INTERNAL_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

// Stier der aldrig skal crawles (privat/konto/stab/formularer). Delt mellem
// robots.ts og testen, så de to ikke glider fra hinanden.
export const ROBOTS_DISALLOW = [
  '/admin',
  '/api/',
  '/auth/',
  '/beskeder',
  '/garage',
  '/notifikationer',
  '/login',
  '/logout',
  '/nulstil',
  // NB: IKKE bare '/meld' - robots matcher på præfiks og ville så også spærre
  // /melding/<id>. '$' = slut på stien (Google/Bing), '/meld?' = med query.
  '/meld$',
  '/meld?',
  '/forum/soeg',
  '/forum/*/ny',
  '/events/ny',
  '/events/*/rediger',
  '/events/*/ics',
];

// 8-12: canonical + hreflang for en side. Læser ?sprog fra middlewarens header
// (kun sat, når adressen har et gyldigt ?sprog=). Uden for en request (tests)
// opfører den sig som før: canonical = den bare adresse.
export function sideAlternates(sti: string) {
  let aktivt: UiSprog | null = null;
  try {
    const v = headers().get(SPROG_URL_HEADER);
    aktivt = erUiSprog(v) ? v : null;
  } catch {
    aktivt = null;
  }
  // Absolutte adresser: Next tabte ?sprog på forsiden ('/'), når den selv
  // gjorde '/?sprog=sv' absolut (set live 8-12).
  const r = sprogAlternates(sti, aktivt);
  const abs = (u: string) => (u === '/' ? SITE_ORIGIN : u.startsWith('/?') ? `${SITE_ORIGIN}${u}` : u);
  return {
    canonical: abs(r.canonical),
    languages: Object.fromEntries(Object.entries(r.languages).map(([k, v]) => [k, abs(v)])),
  };
}
