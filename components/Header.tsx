import Link from 'next/link';
import { SITE } from '@/lib/config';
import { adminKontekst, rolleErModerator } from '@/lib/admin';
import { getUlaestAntal } from '@/lib/notifikationer';
import { getAabneRapporterAntal } from '@/lib/queries-admin';
import { hentOrdbog } from '@/lib/i18n/server';
import Nav from './Nav';
import NotifBell from './NotifBell';
import PushVedLogin from './PushVedLogin';
import { vapidOffentlig } from '@/lib/push-send';
import MeddelelsesLinje from './MeddelelsesLinje';
import WebappMarkoer from './WebappMarkoer';
import { hentUlaest } from '@/lib/forum-ulaest-server';
import BundMenu from './BundMenu';
import HovedHoejde from './HovedHoejde';
import { hentMinMeddelelse } from '@/lib/meddelelse-server';

export default async function Header() {
  // P52: klokke-tallet hentes samtidig med bruger/profil (før: bagefter).
  // getUlaestAntal giver 0 for en ikke-indlogget.
  const [{ user, rolle }, t, ulaest] = await Promise.all([
    adminKontekst(),
    hentOrdbog(),
    getUlaestAntal(),
  ]);
  const erModerator = rolleErModerator(rolle);
  // Åbne forum-rapporter -> badge på Værkstedet (kun moderatorer).
  // P98: meddelelseslinjen hentes kun for indloggede (samtidig med rapporterne).
  // 8-12: prikken på "Forum" (noget ulæst i forummet, P102-reglerne).
  const [aabneRapporter, meddelelse, forumUlaest] = await Promise.all([
    erModerator ? getAabneRapporterAntal() : Promise.resolve(0),
    user ? hentMinMeddelelse() : Promise.resolve(null),
    user ? hentUlaest() : Promise.resolve(null),
  ]);
  const forumNyt = !!forumUlaest && forumUlaest.length > 0;

  return (
    <>
    <header id="hoved" className="hoved sticky top-0 z-40 border-b border-grafit-200 bg-white/90 backdrop-blur">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="whitespace-nowrap font-display text-lg font-extrabold tracking-tight text-grafit-900">
            {SITE.name}
          </span>
          <span className="hidden whitespace-nowrap text-xs text-grafit-400 2xl:inline">
            {t.ramme.tagline}
          </span>
        </Link>

        <div className="flex items-center gap-1">
          {/* P100b: på telefon står klokken i bundmenuen. Klokken monteres
              stadig (skjult), så den ejer realtime og melder tallet videre. */}
          {user && (
            <div className="hidden sm:block">
              <NotifBell userId={user.id} initialUnread={ulaest} />
            </div>
          )}
          <Nav erModerator={erModerator} indlogget={!!user} aabneRapporter={aabneRapporter} forumNyt={forumNyt} />
        </div>
      </div>
    </header>
    <HovedHoejde id="hoved" />
    {/* 8-12: noterer på kontoen, når garagen åbnes fra hjemmeskærms-ikonet. */}
    {user && <WebappMarkoer userId={user.id} />}
    {/* P98: meddelelse fra admin - smal linje øverst for indloggede. */}
    {user && meddelelse && (
      <MeddelelsesLinje
        key={meddelelse.threadId}
        threadId={meddelelse.threadId}
        userId={user.id}
        titel={meddelelse.titel}
        href={meddelelse.href}
      />
    )}
    {/* P93e: push starter igen efter log ind + bjælken "et andet sted" (ikke sticky). */}
    {user && <PushVedLogin userId={user.id} vapidNoegle={vapidOffentlig()} />}
    {/* P100b: fast bundmenu på telefon (forslag C). Computer: skjult. */}
    <BundMenu indlogget={!!user} startUlaest={ulaest} forumNyt={forumNyt} />
    </>
  );
}
