import Link from 'next/link';
import { getModels, getCurrentUser, getForsideBesked, getMyCars } from '@/lib/queries';
import { getSoftwareHistorikPerModel } from '@/lib/ota';
import { vaelgForsideOta } from '@/lib/forside-ota';
import { datoKort } from '@/lib/i18n/format';
import { getMeldingerCachet } from '@/lib/melding-cache';
import { StatusTag } from '@/components/Tags';
import { hentOrdbog, hentSprog } from '@/lib/i18n/server';
import { titelPaaSprog } from '@/lib/titel-oversaet-kerne';
import { getNyesteTraadeForsideCachet } from '@/lib/forum-cache';
import { relativTid, datoTid, datoBrik } from '@/lib/i18n/format';
import { getNaesteEvent, getMinTilmelding } from '@/lib/events';
import { getVaekstCachet } from '@/lib/vaekst';
import { VaekstBoks } from '@/components/VaekstBoks';
import HjemmeskaermBoks from '@/components/HjemmeskaermBoks';
import { hentHjemBoksKonto } from '@/lib/hjem-boks-server';
import { SITE } from '@/lib/config';
import { SITE_ORIGIN } from '@/lib/seo';
import { otaSti } from '@/lib/ota-side';
import { headers } from 'next/headers';
import { SPROG_URL_HEADER, erUiSprog } from '@/lib/i18n/sprog';
import { da } from '@/lib/i18n/da';
import { jsonLdTekst, websiteJsonLd } from '@/lib/strukturdata';

// Altid frisk fra databasen (offentlig læsning, ingen statisk caching).
export const dynamic = 'force-dynamic';

// P46: canonical (titel/beskrivelse/OG kommer fra layoutet).
// 8-12: på forsiden taber Next ?sprog i <head> (resolve-url.js gør '/?x' til
// bare origin), så forsidens sprog-udgaver + deres canonical sendes som HTTP
// Link-header fra middleware.ts (og står i sitemap'en). Her får en
// sprog-udgave derfor ingen canonical, ellers ville den pege på den danske.
export function generateMetadata() {
  return erUiSprog(headers().get(SPROG_URL_HEADER)) ? {} : { alternates: { canonical: '/' } };
}

function kortModel(navn: string) {
  return navn.replace(/^Zeekr\s+/i, '');
}

export default async function Forside() {
  const [models, issues, user, besked, t, otaGrupper, mineBiler, naesteEvent, vaekst, hjemBoksKonto] = await Promise.all([
    getModels(),
    getMeldingerCachet(), // P53: cachet (inkl. titel-oversættelser)
    getCurrentUser(),
    hentSprog().then((s) => getForsideBesked(s)),
    hentOrdbog(),
    getSoftwareHistorikPerModel(), // P66d
    getMyCars(), // P66d: [] når man er logget ud
    getNaesteEvent(), // P66f
    getVaekstCachet(), // P76: null = boksen vises ikke
    hentHjemBoksKonto(), // 8-12: hjemmeskærms-boksen skjult for kontoen?
  ]);
  const f = t.forside;

  const tal = {
    meldinger: issues.length,
    bekraeftelser: issues.reduce((s, i) => s + i.confirmations, 0),
    modeller: models.length,
    sendt: issues.filter((i) => i.status === 'sendt_til_zeekr').length,
  };
  // P66a: de 3 FEJL med flest bekræftelser (alle statusser, også afsluttede),
  // i stedet for de 3 nyeste. Ved lige mange vinder den nyeste.
  // U3b: titlerne på læserens sprog (cachet oversættelse; ellers originalen).
  // Ingen "vis original" her - et klik åbner meldingen.
  // P53: titlerne følger allerede med fra meldinger-cachen.
  const sprog = await hentSprog();
  const mestBekraeftede = issues
    .filter((i) => i.type === 'fejl')
    .sort((a, b) => b.confirmations - a.confirmations || b.created_at.localeCompare(a.created_at))
    .slice(0, 3);
  const forumModeller = models.length ? models : [];
  // P66e: op til 5 tråde med seneste aktivitet (3 på mobil); 0 = ingen liste.
  const nyesteTraade = await getNyesteTraadeForsideCachet(sprog);

  // P66f: er man logget ind og allerede tilmeldt, står "Du er med" i stedet for "meld dig til".
  const eventTilmeldt = naesteEvent && user ? (await getMinTilmelding(naesteEvent.id)).tilmeldt : false;
  const eventBrik = naesteEvent?.startsAt ? datoBrik(naesteEvent.startsAt, sprog) : null;

  // P66d: seneste OTA (egne modeller hvis man har bil, ellers nyeste for alle;
  // kun de første 60 dage). Regler + test: lib/forside-ota.ts, scripts/p66d-test.mjs.
  const egneSlugs = mineBiler.length
    ? Array.from(new Set(mineBiler.map((b) => models.find((m) => m.id === b.modelId)?.slug).filter(Boolean) as string[]))
    : null;
  // Torben 2-12: har man flere modeller med en frisk OTA, får hver sin linje.
  const otaLinjer = vaelgForsideOta(otaGrupper, issues, egneSlugs).map((o) => ({
    ...o,
    modelTekst: o.modeller.map((m) => kortModel(m.name)).join(', '),
    slug: o.modeller[0].slug,
  }));

  return (
    <div>
      {/* Struktureret data: sitets navn til Google (altid dansk - det er den udgave Google ser). */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdTekst(websiteJsonLd(SITE_ORIGIN, SITE.name, SITE.domain, da.meta.beskrivelse)),
        }}
      />
      {/* HERO */}
      <section className="relative overflow-hidden bg-grafit-950 text-white fast-palet">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div
            className="absolute -right-32 -top-40 h-[32rem] w-[32rem] rounded-full"
            style={{ background: 'radial-gradient(closest-side, rgba(194,104,63,.38), rgba(194,104,63,0) 70%)' }}
          />
          <svg
            className="hero-streaks absolute inset-0 h-full w-full"
            viewBox="0 0 1200 560"
            preserveAspectRatio="xMidYMid slice"
            fill="none"
          >
            <defs>
              <linearGradient id="streak1" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#c2683f" stopOpacity="0" />
                <stop offset=".55" stopColor="#d67c4f" stopOpacity=".55" />
                <stop offset="1" stopColor="#e3a37e" stopOpacity=".95" />
              </linearGradient>
              <linearGradient id="streak2" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#8a4028" stopOpacity="0" />
                <stop offset="1" stopColor="#c2683f" stopOpacity=".7" />
              </linearGradient>
            </defs>
            <path d="M-50 150 L1250 60" stroke="url(#streak2)" strokeWidth="1.5" />
            <path d="M-50 250 L1250 150" stroke="url(#streak1)" strokeWidth="2.5" />
            <path d="M-50 330 L1250 250" stroke="url(#streak1)" strokeWidth="4" />
            <path d="M-50 430 L1250 360" stroke="url(#streak2)" strokeWidth="2" />
            <path d="M-50 520 L1250 470" stroke="url(#streak1)" strokeWidth="1.5" />
          </svg>
          <svg
            className="absolute bottom-0 right-0 h-40 w-[42rem] max-w-full text-grafit-900"
            viewBox="0 0 680 160"
            fill="currentColor"
            preserveAspectRatio="xMaxYMax meet"
          >
            <path d="M680 160 H0 V150 h40 v-28 h26 v28 h22 v-54 h30 v54 h18 v-82 h34 v82 h20 v-40 h24 v40 h22 v-96 h30 v96 h16 v-62 h28 v62 h22 v-34 h22 v34 h20 v-120 h34 v120 h18 v-70 h26 v70 h22 v-46 h24 v46 h20 v-150 h30 v150 h18 v-84 h28 v84 h20 v-52 h24 v52 Z" />
          </svg>
          <div
            className="absolute inset-x-0 bottom-0 h-24"
            style={{ background: 'linear-gradient(to bottom, rgba(14,15,18,0), #0e0f12)' }}
          />
        </div>

        <div className="relative mx-auto max-w-5xl px-4 pt-16 pb-0 sm:pt-24">
          <div className="max-w-2xl">
            <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
              {f.heroLinje1}
              <br />
              {f.heroLinje2}
            </h1>
            <p className="mt-5 max-w-xl text-lg text-grafit-300">
              {f.heroTekst}
            </p>
            {/* P99: "Åbn forummet" står først (samme rækkefølge som resten af forsiden).
                Logget ind: "Stem med" -> /feedback. Logget ud: "Vær med" -> /login. */}
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/forum"
                className="inline-flex items-center justify-center rounded-lg bg-kobber-500 px-5 py-2.5 font-semibold text-white transition-colors hover:bg-kobber-600"
              >
                {f.aabnForum}
              </Link>
              <Link
                href={user ? '/feedback' : '/login'}
                className="inline-flex items-center justify-center rounded-lg border border-grafit-600 px-5 py-2.5 font-semibold text-grafit-100 transition-colors hover:border-kobber-500 hover:text-white"
              >
                {user ? f.stemMed : f.vaerMed}
              </Link>
            </div>
            {/* P66c: velkomsten (forside-beskeden) står nu under knapperne som en
                lille boks, så man først ser hvad garagen er. Teksten rettes i Værkstedet. */}
            {besked && (
              <div className="mt-6 max-w-xl rounded-lg border border-kobber-500/30 bg-kobber-500/10 px-4 py-2.5 text-sm text-grafit-100">
                <p className="whitespace-pre-line">{besked}</p>
              </div>
            )}
            <p className="mt-5 text-sm text-grafit-500">
              {f.heroNote}
            </p>
          </div>

          {/* INSTRUMENT-STRIBE */}
          <div className="relative mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-t-xl border border-b-0 border-grafit-800 bg-grafit-800 sm:grid-cols-4 fast-palet">
            {[
              { v: tal.meldinger, l: f.talMeldinger },
              { v: tal.bekraeftelser, l: f.talBekraeftelser },
              { v: tal.modeller, l: f.talModeller },
              { v: tal.sendt, l: f.talSendt },
            ].map((x) => (
              <div key={x.l} className="bg-grafit-950 px-5 py-5 fast-palet">
                <div className="font-mono text-3xl font-bold tabular-nums text-kobber-400">{x.v}</div>
                <div className="mt-1 text-xs font-semibold uppercase tracking-wider text-grafit-400">
                  {x.l}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* P101: "Få garagen på hjemmeskærmen" - kun telefon i browseren (ikke fra ikonet). */}
      <HjemmeskaermBoks side="forside" konto={hjemBoksKonto} className="mx-auto max-w-5xl px-4 pt-6" />

      {/* P66d + P66f: én boks med kobber-ramme - OTA-linje(r) øverst, næste event nederst
          (Torben 2-12: to forskellige bokse så underlige ud sammen). Ingen af delene = ingen boks. */}
      {(otaLinjer.length > 0 || (naesteEvent && eventBrik)) && (
        <section className="mx-auto max-w-5xl px-4 pt-8">
          <div className="divide-y divide-grafit-300 overflow-hidden rounded-xl border-2 border-kobber-500 bg-flade">
            {otaLinjer.map((ota) => (
              <div
                key={`${ota.version}-${ota.slug}`}
                className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4"
              >
                <span className="chip w-fit shrink-0 bg-kobber-50 text-kobber-800 ring-1 ring-inset ring-kobber-700/25">
                  {f.otaMaerke}
                </span>
                <span className="text-sm text-grafit-900">
                  {f.otaLinje(ota.version, ota.modelTekst, datoKort(ota.releasedAt, sprog))}
                </span>
                {ota.aabne > 0 && (
                  <span className="text-sm text-grafit-500">
                    {f.otaSpoerg} {f.otaAabne(ota.aabne, ota.modelTekst)}
                  </span>
                )}
                <span className="flex flex-col gap-1 text-sm font-semibold sm:ml-auto sm:flex-row sm:gap-4">
                  <Link href={otaSti(ota.slug, ota.version)} className="text-kobber-700 hover:text-kobber-600">
                    {f.otaSeNyt} →
                  </Link>
                  {ota.aabne > 0 && (
                    <Link href={`/feedback?model=${ota.slug}&type=fejl`} className="text-kobber-700 hover:text-kobber-600">
                      {f.otaSvar} →
                    </Link>
                  )}
                </span>
              </div>
            ))}
            {naesteEvent && eventBrik && (
            <Link
              href={`/events/${naesteEvent.slug}`}
              className="group flex flex-col gap-3 px-4 py-3 transition-colors hover:bg-grafit-50 sm:flex-row sm:items-center sm:gap-4"
            >
              <span className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                <span
                  className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-grafit-900 text-white fast-palet"
                  aria-hidden="true"
                >
                  <span className="text-[10px] font-semibold uppercase leading-tight text-kobber-300">{eventBrik.ugedag}</span>
                  <span className="font-display text-lg font-extrabold leading-none">{eventBrik.dag}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-grafit-500">{f.eventMaerke}</span>
                  <span className="block truncate text-sm font-semibold text-grafit-900">{naesteEvent.title}</span>
                  <span className="mt-0.5 block text-sm text-grafit-600">
                    {datoTid(naesteEvent.startsAt, sprog)}
                    {naesteEvent.location ? ` · ${naesteEvent.location}` : ''}
                    {` · ${t.events.tilmeldte(naesteEvent.signupCount)}`}
                  </span>
                </span>
              </span>
              <span className="flex shrink-0 flex-wrap items-center gap-3 text-sm font-semibold">
                {eventTilmeldt && (
                  <span className="chip bg-kobber-50 text-kobber-800 ring-1 ring-inset ring-kobber-700/25">
                    {t.events.tilmeld.duErMed}
                  </span>
                )}
                <span className="text-kobber-700 group-hover:text-kobber-600">
                  {eventTilmeldt ? f.eventSe : f.eventSeOgMeld} →
                </span>
              </span>
            </Link>
            )}
          </div>
        </section>
      )}

      {/* FORUM - det bærende rum (live) */}
      <section className={`mx-auto max-w-5xl px-4 ${otaLinjer.length > 0 || naesteEvent ? 'pt-6' : 'pt-14'}`}>
        <div className="relative overflow-hidden rounded-2xl bg-grafit-900 p-6 text-white ring-1 ring-grafit-800 sm:p-9 fast-palet">
          <div
            className="absolute right-0 top-0 h-48 w-48"
            style={{ background: 'radial-gradient(closest-side, rgba(194,104,63,.22), rgba(194,104,63,0) 70%)' }}
            aria-hidden="true"
          />
          {/* P76: "Garagen vokser" - til højre på desktop, under teksten på mobil */}
          <div className="relative lg:flex lg:items-start lg:gap-8">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-2xl font-bold tracking-tight">{f.forumTitel}</h2>
              <span className="chip bg-kobber-700/25 text-grafit-50 ring-1 ring-inset ring-kobber-500/50">
                <span className="live-prik" aria-hidden="true" /> {f.liveNu}
              </span>
            </div>
            <p className="mt-3 max-w-xl text-grafit-300">
              {f.forumTekst}
            </p>
            {vaekst && vaekst.ialt > 0 && (
              <div className="mt-5 max-w-sm lg:hidden">
                <VaekstBoks v={vaekst} f={f} stor={false} />
              </div>
            )}

            {nyesteTraade.length > 0 && (
              <div className="mt-6 max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-grafit-400">{f.nyesteTraade}</p>
                <div className="mt-1 divide-y divide-grafit-800 border-t border-grafit-800">
                  {nyesteTraade.map((tr) => (
                    <Link
                      key={tr.id}
                      href={`/forum/${tr.kategoriSlug}/${tr.slug}`}
                      className={`${tr.paaMobil ? 'flex' : 'hidden sm:flex'} items-center gap-3 py-2.5 transition-colors hover:bg-grafit-800/60`}
                    >
                      {/* P98: fastgjort Nyt fra admin-tråd øverst med en lille nål. */}
                      {tr.fastgjort && (
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-kobber-300" aria-hidden="true">
                          <path d="M12 17v5" />
                          <path d="M9 10.8V4h6v6.8l3 3.2H6z" />
                        </svg>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-sm text-grafit-50 ${tr.fastgjort ? 'font-semibold' : 'font-medium'}`}>{tr.title}</span>
                        <span className={`mt-0.5 block truncate text-xs ${tr.fastgjort ? 'text-grafit-300' : 'text-grafit-400'}`}>
                          {tr.fastgjort && `${t.forum.fastgjort} · `}
                          {/* Modeltråde: modellen som lille chip (kobberkant, som
                              modelchipsene nedenfor); andre rum som tekst. */}
                          {tr.erModel ? (
                            <span className="mr-1.5 inline-block rounded border border-kobber-400/50 px-1.5 py-px font-medium text-kobber-200">
                              {tr.kategoriNavn}
                            </span>
                          ) : (
                            `${tr.kategoriNavn} · `
                          )}
                          {tr.replyCount > 0
                            ? t.forum.senesteSvarTid(relativTid(tr.lastPostAt, sprog))
                            : t.forum.oprettetTid(relativTid(tr.createdAt ?? tr.lastPostAt, sprog))}
                        </span>
                      </span>
                      <span className="shrink-0 whitespace-nowrap text-xs tabular-nums text-kobber-300">
                        {tr.replyCount} {t.forum.svarLabel(tr.replyCount)}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-2">
              {forumModeller.map((m) => (
                <Link
                  key={m.id}
                  href={`/forum/${m.slug}`}
                  className="rounded-lg bg-grafit-800 px-3 py-1.5 text-sm text-grafit-200 transition-colors hover:bg-grafit-700 hover:text-white fast-palet"
                >
                  {m.name}
                </Link>
              ))}
              <Link
                href="/forum"
                className="rounded-lg bg-grafit-800 px-3 py-1.5 text-sm text-kobber-300 transition-colors hover:bg-grafit-700 hover:text-kobber-200 fast-palet"
              >
                {f.flereRum}
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link
                href="/forum"
                className="inline-flex items-center justify-center rounded-lg bg-kobber-500 px-5 py-2.5 font-semibold text-white transition-colors hover:bg-kobber-600"
              >
                {f.aabnForum}
              </Link>
              {!user && (
                <Link href="/login" className="text-sm font-semibold text-grafit-200 hover:text-white">
                  {f.opretProfil}
                </Link>
              )}
            </div>
          </div>
          {vaekst && vaekst.ialt > 0 && (
            <div className="hidden shrink-0 lg:block">
              <VaekstBoks v={vaekst} f={f} stor />
            </div>
          )}
          </div>
        </div>
      </section>

      {/* FEEDBACK (sekundært, men live) + MIN GARAGE / OM */}
      <section className="mx-auto max-w-5xl px-4 py-14">
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="min-w-0 rounded-2xl border border-grafit-200 bg-flade p-6 sm:p-7 lg:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <h2 className="font-display text-xl font-bold tracking-tight text-grafit-900">{f.feedbackTitel}</h2>
                <span className="chip shrink-0 bg-kobber-50 text-kobber-700 ring-1 ring-inset ring-kobber-700/25">
                  <span className="live-prik live-prik-lys" aria-hidden="true" /> {f.liveNu}
                </span>
              </div>
              <Link href="/feedback" className="shrink-0 whitespace-nowrap text-sm font-semibold text-kobber-700 hover:text-kobber-600">
                {f.aabnFeedback}
              </Link>
            </div>
            <p className="mt-2 text-grafit-600">
              {f.feedbackTekst}
            </p>

            {mestBekraeftede.length > 0 ? (
              <div className="mt-5 border-t border-grafit-100 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-grafit-500">{f.mestBekraeftede}</p>
                <div className="mt-1 divide-y divide-grafit-100">
                  {mestBekraeftede.map((i) => {
                    const m = i.models[0];
                    return (
                      <Link
                        key={i.id}
                        href={`/melding/${i.id}`}
                        className="flex items-center gap-3 py-3 hover:bg-grafit-50"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-grafit-800">
                            {titelPaaSprog(i, sprog) ?? i.title}
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-2">
                            {m && (
                              <span className="font-mono text-xs text-grafit-400">
                                {kortModel(m.name)}
                                {i.models.length > 1 ? ` +${i.models.length - 1}` : ''}
                              </span>
                            )}
                            {i.status !== 'ny' && <StatusTag status={i.status} />}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-grafit-700">
                          ▲ {i.confirmations}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="mt-5 border-t border-grafit-100 pt-4 text-sm text-grafit-400">
                {f.ingenMeldinger}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1 border-t border-grafit-100 pt-4 text-xs text-grafit-500">
              <span>
                <span className="font-mono font-bold text-kobber-600">01</span> {f.trinSoeg}
              </span>
              <span>
                <span className="font-mono font-bold text-kobber-600">02</span> {f.trinBekraeft}
              </span>
              <span>
                <span className="font-mono font-bold text-kobber-600">03</span> {f.trinSend}
              </span>
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
            <div className="flex-1 rounded-2xl border border-grafit-200 bg-flade p-6">
              <h3 className="font-display text-lg font-bold tracking-tight text-grafit-900">{f.garageTitel}</h3>
              <p className="mt-2 text-sm text-grafit-600">
                {f.garageTekst}
              </p>
              <Link
                href={user ? '/garage' : '/login'}
                className="mt-4 inline-flex text-sm font-semibold text-kobber-700 hover:text-kobber-600"
              >
                {f.registrerBil}
              </Link>
            </div>
            <div className="flex-1 rounded-2xl border border-grafit-200 bg-flade p-6">
              <h3 className="font-display text-lg font-bold tracking-tight text-grafit-900">{f.linksTitel}</h3>
              <p className="mt-2 text-sm text-grafit-600">
                {f.linksTekst}
              </p>
              <Link href="/links" className="mt-4 inline-flex text-sm font-semibold text-kobber-700 hover:text-kobber-600">
                {f.seLinks}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
