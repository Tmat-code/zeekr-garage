import { NextResponse, type NextRequest } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { publicOrigin } from '@/lib/url';

export async function POST(request: NextRequest) {
  const sb = supabaseServer();
  // P87: kun DENNE enhed. Uden scope er Supabase-standarden 'global', som
  // logger ud paa alle enheder (Safari, Chrome, mobil). "Log ud overalt"
  // ligger som separat knap i Min garage (logUdOveralt i app/garage/actions.ts).
  await sb.auth.signOut({ scope: 'local' });
  // Byg redirect paa den offentlige origin, ikke paa request.url (= 0.0.0.0:3000).
  return NextResponse.redirect(new URL('/', publicOrigin(request)), { status: 303 });
}
