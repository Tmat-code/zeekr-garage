import { NextResponse } from 'next/server';
import { supabaseOffentlig } from '@/lib/supabase/offentlig';
import { publicOrigin } from '@/lib/url';
import { bugherrerId, fraBugherrerMaal } from '@/lib/fra-bugherrer';

// P83: link fra bugherrer.dk (lukket fra 31-12-2026) til samme melding på garagen.
// /fra-bugherrer/<bugherrer-id> -> /melding/<uuid> (ukendt id eller fejl -> /feedback).
// 307 (ikke permanent), så en melding der senere slettes ikke hænger fast i browserens cache.
export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  const base = publicOrigin(request);
  const id = bugherrerId(params.id);
  let issueId: string | null = null;
  if (id !== null) {
    try {
      // issues har RLS select-for-alle (samme som /melding/<id>), så anon-klienten er nok.
      const { sb } = supabaseOffentlig();
      const { data } = await sb
        .from('issues')
        .select('id')
        .eq('legacy_bugherrer_id', id)
        .limit(1)
        .maybeSingle();
      issueId = (data?.id as string | undefined) ?? null;
    } catch {
      issueId = null;
    }
  }
  return NextResponse.redirect(`${base}${fraBugherrerMaal(issueId)}`, 307);
}
