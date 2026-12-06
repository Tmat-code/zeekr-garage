import { NextResponse, type NextRequest } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { publicOrigin } from '@/lib/url';

export async function POST(request: NextRequest) {
  const sb = supabaseServer();
  // P87: kun DENNE enhed. Uden scope er Supabase-standarden 'global', som
  // logger ud paa alle enheder (Safari, Chrome, mobil). "Log ud overalt"
  // ligger som separat knap i Min garage (logUdOveralt i app/garage/actions.ts).
  // P93c: denne enheds push fjernes, mens man stadig er logget ind (RPC'en
  // sletter kun egne rækker). Adressen kommer fra LogUdForm; mangler den (fx
  // uden JavaScript), sker der intet her - enheden er så stadig afmeldt i
  // browseren, og en død adresse ryddes ved næste push (404/410).
  try {
    const fd = await request.formData();
    const ep = fd.get('endpoint');
    if (typeof ep === 'string' && ep.startsWith('https://') && ep.length <= 1000) {
      await sb.rpc('push_slet_abonnement', { p_endpoint: ep });
    }
  } catch {
    /* log ud må aldrig fejle pga. push */
  }
  await sb.auth.signOut({ scope: 'local' });
  // Byg redirect paa den offentlige origin, ikke paa request.url (= 0.0.0.0:3000).
  return NextResponse.redirect(new URL('/', publicOrigin(request)), { status: 303 });
}
