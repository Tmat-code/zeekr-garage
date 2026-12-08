import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { SPROG_PARAM, SPROG_URL_HEADER, erUiSprog } from '@/lib/i18n/sprog';
import { forsideSprogLink } from '@/lib/seo-sprog';
import { SITE } from '@/lib/config';

// Holder Supabase-login-sessionen frisk ved hver navigation (anbefalet af @supabase/ssr).
export async function middleware(request: NextRequest) {
  // 8-12: sprog-adresser (?sprog=sv osv.) til Google. Kun gyldige sprog sendes
  // videre som header; alt andet ignoreres. Headeren fra klienten stoles aldrig på.
  request.headers.delete(SPROG_URL_HEADER);
  const sprogParam = request.nextUrl.searchParams.get(SPROG_PARAM);
  if (erUiSprog(sprogParam)) request.headers.set(SPROG_URL_HEADER, sprogParam);

  let response = NextResponse.next({ request });

  const url =
    process.env.SUPABASE_INTERNAL_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    // Samme storageKey som client.ts/server.ts - ellers matcher cookien ikke.
    auth: { storageKey: 'sb-zeekr-garage-auth' },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options?: any }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // Udloeser en evt. token-refresh (kun naar access-tokenet er udloebet - ellers
  // ingen netvaerkskald). P49: getSession() i stedet for getUser(): getUser()
  // kaldte GoTrue (+ et opslag i auth-tabellerne) paa HVER request fra en
  // indlogget bruger - ogsaa prefetch, API-kald og billeder - selvom svaret
  // aldrig blev brugt her. Middlewaren traeffer ingen adgangsbeslutninger: dem
  // traeffer server-siderne/-actions med getUser() (hentBruger) og databasen
  // med RLS, som begge validerer tokenet. Middlewarens eneste job er at holde
  // cookien frisk, og det goer getSession() lige saa vel.
  await supabase.auth.getSession();

  // 8-12: forsidens sprog-udgaver til Google. Next taber ?sprog i <head> på '/'
  // (resolve-url.js, også i Next 15), så de sendes som HTTP Link-header i
  // stedet - den læser Google på lige fod med <link> i siden.
  if (request.nextUrl.pathname === '/') {
    const link = forsideSprogLink(`https://${SITE.domain}`, erUiSprog(sprogParam) ? sprogParam : null);
    response.headers.set('Link', link);
  }
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
