import { redirect } from 'next/navigation';
import {
  getCurrentUser,
  getModels,
  getVarianter,
  getMyCars,
  getMitNavn,
  getMitAvatar,
} from '@/lib/queries';
import MinGarageForm from '@/components/MinGarageForm';
import VisningsnavnForm from '@/components/VisningsnavnForm';
import AvatarUpload from '@/components/AvatarUpload';
import SkiftMailForm from '@/components/SkiftMailForm';
import SprogFelt from '@/components/SprogFelt';
import ForladGaragen from '@/components/ForladGaragen';
import LogUdOveralt from '@/components/LogUdOveralt';
import SvarMailFelt from '@/components/SvarMailFelt';
import PushFelt from '@/components/PushFelt';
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

  const [models, varianter, biler, mitNavn, mitAvatar, profilSprog, t] = await Promise.all([
    getModels(),
    getVarianter(),
    getMyCars(),
    getMitNavn(),
    getMitAvatar(),
    hentProfilSprog(),
    hentOrdbog(),
  ]);
  // P73: mail ved svar - ingen række = til (standard).
  const { data: svarMail } = await supabaseServer()
    .from('svar_mail_indstilling')
    .select('til')
    .eq('user_id', user.id)
    .maybeSingle();
  // P93b: push-kortet vises kun, når VAPID-nøglerne er sat i Coolify.
  const vapidNoegle = vapidOffentlig();

  // Layout: på mobil én kolonne (kortene stakker i rækkefølgen avatar -> navn
  // -> biler -> mail, som før). På md+ et 2-kolonne-gitter inden for en
  // fornuftig max-bredde - venstre = profil, højre = garage + konto - så siden
  // ikke står som en smal strimmel i tomt rum. Den lodrette afstand mellem
  // kortene kommer fra kortenes egne mt-6, så gitteret kun styrer den vandrette
  // gap (ingen dobbelt-margin); items-start holder kolonnerne top-justeret.
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight text-grafit-900">{t.garage.titel}</h1>
      <p className="mt-1 max-w-2xl text-grafit-600">{t.garage.intro}</p>

      <div className="grid gap-x-6 md:grid-cols-2 md:items-start">
        <div>
          <AvatarUpload initialPath={mitAvatar} navn={mitNavn} />
          <VisningsnavnForm initial={mitNavn} />
          <SprogFelt gemtSprog={profilSprog} />
        </div>
        <div>
          <MinGarageForm models={models} varianter={varianter} initialCars={biler} />
          <SkiftMailForm nuvaerende={user.email ?? ''} />
          <SvarMailFelt initialTil={svarMail?.til !== false} />
          {vapidNoegle && <PushFelt vapidNoegle={vapidNoegle} userId={user.id} />}
        </div>
      </div>

      {/* P87: Log ud overalt + P54: Forlad garagen - nederst, i fuld bredde,
          adskilt fra de daglige indstillinger. */}
      <LogUdOveralt />
      <ForladGaragen />
    </div>
  );
}
