import { redirect } from 'next/navigation';
import {
  getCurrentUser,
  getModels,
  getVarianter,
  getMyCars,
  getMitNavn,
  getMitAvatar,
} from '@/lib/queries';
import IndstillingsListe from '@/components/garage/IndstillingsListe';
import HjemmeskaermBoks from '@/components/HjemmeskaermBoks';
import { hentHjemBoksKonto } from '@/lib/hjem-boks-server';
import Avatar from '@/components/forum/Avatar';
import { avatarUrl } from '@/lib/billeder';
import { vapidOffentlig } from '@/lib/push-send';
import { supabaseServer } from '@/lib/supabase/server';
import { hentOrdbog, hentProfilSprog } from '@/lib/i18n/server';

export const dynamic = 'force-dynamic';
export async function generateMetadata() {
  const t = await hentOrdbog();
  return { title: t.garage.metaTitel };
}

export default async function GarageSide() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?naeste=/garage');

  const [models, varianter, biler, mitNavn, mitAvatar, profilSprog, t, hjemBoksKonto] = await Promise.all([
    getModels(),
    getVarianter(),
    getMyCars(),
    getMitNavn(),
    getMitAvatar(),
    hentProfilSprog(),
    hentOrdbog(),
    hentHjemBoksKonto(), // 8-12
  ]);
  // P73: mail ved svar - ingen række = til (standard).
  const { data: svarMail } = await supabaseServer()
    .from('svar_mail_indstilling')
    .select('til')
    .eq('user_id', user.id)
    .maybeSingle();
  // P93b: push-linjen vises kun, når VAPID-nøglerne er sat i Coolify.
  const vapidNoegle = vapidOffentlig();

  const bilNavne = biler.map((b) => b.modelName).join(', ');

  // P96b (forslag D): ét felt i én kolonne (max ca. 680 px). Hoved med billede/
  // forbogstav + "Min garage" + navn og bil(er), intro, og derunder
  // indstillingslisten (Profil / Beskeder / Konto + Forlad garagen nederst).
  return (
    <div className="mx-auto max-w-[680px] px-4 py-10">
      <div className="flex items-center gap-3.5">
        <Avatar url={mitAvatar ? avatarUrl(mitAvatar) : null} navn={mitNavn || null} px={56} />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-grafit-900">{t.garage.metaTitel}</h1>
          <p className="mt-0.5 truncate text-[15px] text-grafit-600">
            {mitNavn}
            {bilNavne && <> &middot; {bilNavne}</>}
          </p>
        </div>
      </div>
      <p className="mt-4 text-grafit-600">{t.garage.intro}</p>
      {/* P101: kun Android i Min garage (iPhone-trinene står i notifikations-kortet). */}
      <HjemmeskaermBoks side="garage" konto={hjemBoksKonto} className="mt-5" />

      <IndstillingsListe
        navn={mitNavn}
        avatarPath={mitAvatar}
        biler={biler}
        models={models}
        varianter={varianter}
        email={user.email ?? ''}
        profilSprog={profilSprog}
        svarMailTil={svarMail?.til !== false}
        vapidNoegle={vapidNoegle}
        userId={user.id}
      />
    </div>
  );
}
