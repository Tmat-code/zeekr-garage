'use server';

import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { erAfmeldToken } from '@/lib/svar-mail';

// P73: "Slå mails fra"-knappen på siden fra mailens link. Kræver ikke login -
// tokenet i linket er nøglen (p73_afmeld er åben for anon + authenticated).
export async function afmeldSvarMail(formData: FormData): Promise<void> {
  const token = String(formData.get('t') ?? '');
  if (!erAfmeldToken(token)) redirect('/afmeld/svar-mail?ugyldig=1');
  const { data, error } = await supabaseServer().rpc('p73_afmeld', { p_token: token });
  if (error || data !== true) {
    if (error) console.error('[p73] afmeld-fejl:', error.message);
    redirect('/afmeld/svar-mail?ugyldig=1');
  }
  redirect('/afmeld/svar-mail?ok=1');
}
