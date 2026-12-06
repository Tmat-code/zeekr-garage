'use server';

import { supabaseServer } from '@/lib/supabase/server';
import { supabaseService } from '@/lib/supabase/service';
import { AVATAR_BUCKET } from '@/lib/billeder';
import { revaliderForumCache } from '@/lib/forum-cache-tag';
import { revaliderMeldingCache } from '@/lib/melding-cache-tag';

// P54: Forlad garagen - brugeren sletter selv sin konto (GDPR).
// Selve arbejdet sker atomisk i RPC'en forlad_garagen() (kun auth.uid()):
// navn, profilbillede, sprog, VIN/noter, mail, password og alle sessioner
// væk; indhold og stemmer bliver stående uden navn. Her: profilbilledets fil
// slettes med det samme (best-effort - ellers tager P9-sweepet den), cachen
// tømmes (navn/avatar på forum + meldinger), og cookien fjernes lokalt
// (sessionen findes ikke længere hos GoTrue).
//
// Fejl returneres som nøgler (U5-mønstret) og slås op i ordbogen hos klienten.
export type ForladFejl = 'stab' | 'alleredeSlettet' | 'ikkeLoggetInd' | 'ukendt';

export async function forladGaragen(): Promise<{ ok: true } | { ok: false; fejl: ForladFejl }> {
  const sb = supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { ok: false, fejl: 'ikkeLoggetInd' };

  const { data, error } = await sb.rpc('forlad_garagen');
  if (error) {
    const besked = String(error.message ?? '');
    if (besked.includes('Stab kan ikke')) return { ok: false, fejl: 'stab' };
    if (besked.includes('allerede slettet')) return { ok: false, fejl: 'alleredeSlettet' };
    if (besked.includes('Ikke logget ind')) return { ok: false, fejl: 'ikkeLoggetInd' };
    return { ok: false, fejl: 'ukendt' };
  }

  const avatarSti = typeof data === 'string' && data ? data : null;
  if (avatarSti) {
    try {
      await supabaseService().storage.from(AVATAR_BUCKET).remove([avatarSti]);
    } catch {
      /* ignoreres - en tilbageblevet fil fanges af storage-sweepet (P9) */
    }
  }

  revaliderForumCache();
  revaliderMeldingCache();

  try {
    await sb.auth.signOut({ scope: 'local' });
  } catch {
    /* cookien ryddes under alle omstændigheder ved næste refresh-forsøg */
  }
  return { ok: true };
}

// P87: "Log ud overalt" i Min garage - fx hvis man har mistet sin telefon.
// scope 'global' tilbagekalder ALLE brugerens sessioner hos GoTrue (også
// denne enheds); "Log ud" i menuen er kun denne enhed (scope 'local').
// Klienten sender bagefter til forsiden med en fuld genindlæsning.
export async function logUdOveralt(): Promise<{ ok: boolean }> {
  const sb = supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { ok: true }; // allerede logget ud her
  // P93c: logget ud overalt = ingen push på nogen af brugerens enheder.
  try {
    await supabaseService().from('push_abonnementer').delete().eq('user_id', user.id);
  } catch {
    /* log ud må aldrig fejle pga. push */
  }
  const { error } = await sb.auth.signOut({ scope: 'global' });
  return { ok: !error };
}
