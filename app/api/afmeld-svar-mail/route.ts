import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { erAfmeldToken } from '@/lib/svar-mail';

// P73: ét-klik-afmeld fra selve mailprogrammet (List-Unsubscribe-Post, RFC 8058).
// Gmail/Outlook sender en POST hertil, når man trykker deres "Afmeld". Kun POST -
// et GET (fx en link-scanner) gør intet.
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get('t') ?? '';
  if (!erAfmeldToken(token)) return NextResponse.json({ ok: false }, { status: 400 });
  const { data, error } = await supabaseServer().rpc('p73_afmeld', { p_token: token });
  if (error) {
    console.error('[p73] afmeld-api-fejl:', error.message);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  return NextResponse.json({ ok: data === true }, { status: data === true ? 200 : 404 });
}
