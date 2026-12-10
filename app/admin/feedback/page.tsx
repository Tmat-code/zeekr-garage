import { getIssues } from '@/lib/queries';
import { getFeedbackAktivitet, getSammenlaegninger } from '@/lib/queries-admin';
import { medTitelOversaettelser } from '@/lib/titel-oversaet';
import { erAdmin } from '@/lib/admin';
import ModereringsTabel from '@/components/admin/ModereringsTabel';
import SammenlagteListe from '@/components/admin/SammenlagteListe';
import OprydningPanel from '@/components/admin/OprydningPanel';
import StorageOprydningPanel from '@/components/admin/StorageOprydningPanel';
import VideoForbrugPanel from '@/components/admin/VideoForbrugPanel';
import { hentAutoOprydning } from '@/lib/auto-oprydning';
import AktivitetFeed from '@/components/admin/AktivitetFeed';
import { hentSprog } from '@/lib/i18n/server';
import { vordbog } from '@/lib/i18n/vaerksted';
import OtaSvarPanel from '@/components/admin/OtaSvarPanel';
import { hentOtaSvarLister } from '@/lib/ota-svar';
import ZeekrNejPanel from '@/components/admin/ZeekrNejPanel';
import { hentZeekrNejListe } from '@/lib/zeekr-nej';
import OtaSetMarkoer from '@/components/admin/OtaSetMarkoer';
import { hentOtaSet } from '@/lib/ota-set-server';
import { antalNyeIOtaLister, otaListeNoegler } from '@/lib/ota-svar-lister';
import { getCurrentUser } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const v = vordbog(await hentSprog());
  return { title: v.metaTitel(v.nav.feedback) };
}

export default async function AdminFeedbackSide() {
  const [raaIssues, aktivitet, kanAdmin, sprog, sammenlagte, otaLister, zeekrNej, bruger] = await Promise.all([
    getIssues(),
    getFeedbackAktivitet(12),
    erAdmin(),
    hentSprog(),
    getSammenlaegninger(50),
    hentOtaSvarLister(),
    hentZeekrNejListe(), // P94c
    getCurrentUser(),
  ]);
  // 8-12: hvor mange punkter er nye for mig? (Markøren gemmer dem som set.)
  const nyeOta = bruger ? antalNyeIOtaLister(otaLister, await hentOtaSet(bruger.id, otaLister)) : 0;
  // P43: titlernes oversættelser med, så "Læg sammen"-søgningen finder en
  // original på tværs af sprog (svensk dublet -> dansk original).
  const issues = await medTitelOversaettelser(raaIssues);
  const v = vordbog(sprog);
  // P61: status for den natlige automatiske billed-oprydning (kun admin ser panelet).
  const autoOprydning = kanAdmin ? await hentAutoOprydning() : undefined;

  return (
    <div className="space-y-6">
      {/* P63: ejernes svar efter en OTA */}
      <section className="scroll-mt-24 rounded-2xl border border-grafit-200 bg-grafit-50 p-5 sm:p-6" id="efter-ota">
        <h2 className="mb-1 text-lg font-semibold text-grafit-900">🔄 {v.otaSvar.titel}</h2>
        <p className="mb-4 text-sm text-grafit-500">{v.otaSvar.intro}</p>
        {/* P94c: "Zeekr siger rettet, ejerne siger nej" ved P63's tre lister */}
        <ZeekrNejPanel poster={zeekrNej} />
        <OtaSvarPanel lister={otaLister} />
        {bruger && <OtaSetMarkoer userId={bruger.id} noegler={otaListeNoegler(otaLister)} nye={nyeOta} />}
      </section>

      <section className="rounded-2xl border-2 border-kobber-200 bg-flade p-5 sm:p-6">
        <div className="mb-4 flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-grafit-900">{v.feedback.alleMeldinger}</h2>
          <span className="text-sm text-grafit-400">{v.faelles.iAlt(issues.length)}</span>
        </div>
        <ModereringsTabel issues={issues} />
      </section>

      <section className="rounded-2xl border border-grafit-200 bg-flade p-5 sm:p-6">
        <div className="mb-1 flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-grafit-900">{v.feedback.sammenlagtTitel}</h2>
          <span className="text-sm text-grafit-400">{v.faelles.iAlt(sammenlagte.length)}</span>
        </div>
        <p className="mb-4 text-sm text-grafit-500">{v.feedback.sammenlagtIntro}</p>
        <SammenlagteListe poster={sammenlagte} />
      </section>

      <section className="rounded-2xl border border-grafit-200 bg-grafit-50 p-5 sm:p-6">
        <h2 className="mb-1 text-lg font-semibold text-grafit-900">{v.feedback.senesteAktivitet}</h2>
        <p className="mb-4 text-sm text-grafit-500">{v.feedback.aktivitetIntro}</p>
        <AktivitetFeed poster={aktivitet} sprog={sprog} tom={v.feedback.ingenAktivitet} />
      </section>

      {/* Oprydnings-værktøjerne er admin-kun - skjult for moderatorer. */}
      {kanAdmin && <OprydningPanel />}

      {kanAdmin && <StorageOprydningPanel auto={autoOprydning} />}

      {kanAdmin && <VideoForbrugPanel />}
    </div>
  );
}
