'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { hentValg, lytTema, type TemaValg } from '@/lib/tema';
import { useOrdbog, useSprog } from '@/lib/i18n/klient';
import { SPROG_EGET_NAVN, type UiSprog } from '@/lib/i18n/sprog';
import type { Model, VariantMap, GarageBil } from '@/lib/types';
import MinGarageForm from '@/components/MinGarageForm';
import VisningsnavnForm from '@/components/VisningsnavnForm';
import AvatarUpload from '@/components/AvatarUpload';
import SkiftMailForm from '@/components/SkiftMailForm';
import SprogFelt from '@/components/SprogFelt';
import TemaFelt from '@/components/TemaFelt';
import ForladGaragen from '@/components/ForladGaragen';
import LogUdOveralt from '@/components/LogUdOveralt';
import SvarMailFelt from '@/components/SvarMailFelt';
import PushFelt from '@/components/PushFelt';
import IndstillingsRaekke from '@/components/garage/IndstillingsRaekke';

// P96b (forslag D, Torben 6-12): Min garage som telefonens Indstillinger.
// Tre grupper - Profil / Beskeder / Konto - hvor hver linje viser det valgte nu
// og folder ud på stedet ved tryk (kun én åben ad gangen). Kontakterne for
// notifikationer på telefonen og mail ved svar står direkte i listen, og
// "Forlad garagen" er en stille linje nederst. Ingen funktion er ændret:
// felterne inde i linjerne er de samme komponenter med egne Gem-knapper.
// Værdierne på linjerne kommer fra serveren og opdateres, når et felt efter
// gem kalder router.refresh() (navn, biler, sprog; mailen først efter bekræftelse).

type Aaben = 'navn' | 'biler' | 'sprog' | 'tema' | 'email' | 'logud' | null;

export default function IndstillingsListe({
  navn,
  avatarPath,
  biler,
  models,
  varianter,
  email,
  profilSprog,
  svarMailTil,
  vapidNoegle,
  userId,
}: {
  navn: string;
  avatarPath: string | null;
  biler: GarageBil[];
  models: Model[];
  varianter: VariantMap;
  email: string;
  profilSprog: UiSprog | null;
  svarMailTil: boolean;
  vapidNoegle: string | null;
  userId: string;
}) {
  const t = useOrdbog();
  // 10-12: vis det aktuelle skærmvalg i rækken.
  const [temaValg, setTemaValg] = useState<TemaValg | null>(null);
  useEffect(() => {
    setTemaValg(hentValg());
    return lytTema(() => setTemaValg(hentValg()));
  }, []);
  const g = t.garage;
  const sprog = useSprog();
  // Ingen biler endnu -> "Dine biler" er åben fra start, så "mig med" -> /garage
  // stadig fører direkte til at tilføje en bil (ConfirmButton).
  const [aaben, setAaben] = useState<Aaben>(biler.length === 0 ? 'biler' : null);
  const skift = (k: Exclude<Aaben, null>) => setAaben((a) => (a === k ? null : k));

  const bilTekst = biler.length ? biler.map((b) => b.modelName).join(', ') : g.ingenBilerKort;

  return (
    <div className="mt-6 flex flex-col gap-6">
      <Gruppe titel={g.grpProfil}>
        <IndstillingsRaekke
          id="navn"
          titel={g.profilOgNavn}
          vaerdi={navn}
          aaben={aaben === 'navn'}
          onSkift={() => skift('navn')}
        >
          <div className="flex flex-col gap-5">
            <AvatarUpload initialPath={avatarPath} navn={navn} udenRamme />
            <VisningsnavnForm initial={navn} udenRamme />
          </div>
        </IndstillingsRaekke>
        <IndstillingsRaekke
          id="biler"
          titel={g.dineBiler}
          vaerdi={bilTekst}
          aaben={aaben === 'biler'}
          onSkift={() => skift('biler')}
          streg
        >
          <MinGarageForm models={models} varianter={varianter} initialCars={biler} udenRamme />
        </IndstillingsRaekke>
      </Gruppe>

      <Gruppe titel={g.grpBeskeder}>
        {vapidNoegle && (
          <div className="py-2.5 pl-4 pr-2">
            <PushFelt vapidNoegle={vapidNoegle} userId={userId} iListe />
          </div>
        )}
        <div className={`py-2.5 pl-4 pr-2 ${vapidNoegle ? 'border-t border-grafit-100' : ''}`}>
          <SvarMailFelt initialTil={svarMailTil} iListe />
        </div>
      </Gruppe>

      <Gruppe titel={g.grpKonto}>
        <IndstillingsRaekke
          id="sprog"
          titel={t.sprog.label}
          vaerdi={SPROG_EGET_NAVN[sprog]}
          aaben={aaben === 'sprog'}
          onSkift={() => skift('sprog')}
        >
          <SprogFelt gemtSprog={profilSprog} udenRamme />
        </IndstillingsRaekke>
        {/* 10-12: lys/mørk skærm (gemmes på enheden). */}
        <IndstillingsRaekke
          id="tema"
          titel={t.tema.titel}
          vaerdi={temaValg === 'lys' ? t.tema.lys : temaValg === 'moerk' ? t.tema.moerk : temaValg ? t.tema.foelg : ''}
          aaben={aaben === 'tema'}
          onSkift={() => skift('tema')}
        >
          <TemaFelt />
        </IndstillingsRaekke>
        <IndstillingsRaekke
          id="email"
          titel={g.email}
          vaerdi={email}
          aaben={aaben === 'email'}
          onSkift={() => skift('email')}
          streg
        >
          <SkiftMailForm nuvaerende={email} udenRamme />
        </IndstillingsRaekke>
        <IndstillingsRaekke
          id="logud"
          titel={g.logUdOveralt.titel}
          vaerdi={g.alleEnheder}
          aaben={aaben === 'logud'}
          onSkift={() => skift('logud')}
          streg
        >
          <LogUdOveralt udenRamme />
        </IndstillingsRaekke>
      </Gruppe>

      <ForladGaragen stille />
    </div>
  );
}

function Gruppe({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="ml-1 text-[17px] font-semibold text-grafit-700">{titel}</h2>
      <div className="overflow-hidden rounded-xl border border-grafit-200 bg-flade">{children}</div>
    </section>
  );
}
