'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { relativTid } from '@/lib/i18n/format';
import type { ForumIndlaeg } from '@/lib/types';
import GarageBadge from '@/components/forum/GarageBadge';
import Avatar from '@/components/forum/Avatar';
import BilledeUpload from '@/components/forum/BilledeUpload';
import MedieMosaik from '@/components/MedieMosaik';
import VideoUpload from '@/components/forum/VideoUpload';
import { MAKS_ANTAL, forumBilledeUrl } from '@/lib/billeder';
import {
  svar,
  retIndlaeg,
  retTitel,
  fjernIndlaeg,
  modFjernIndlaeg,
  modFjernAvatar,
  oversaetForumIndlaeg,
} from '@/app/forum/actions';
import { startSamtale } from '@/app/beskeder/actions';
import { forumFejlTekst, type ForumFejl, type ForumSvar } from '@/lib/forum-fejl';
import type { BeskedFejl } from '@/lib/beskeder-fejl';

// P71: forum-handlingerne giver en fejl-NØGLE tilbage (kaster ikke). Koer-typen
// tager handlingen + hvad der skal ske, når den lykkes.
type Koer = (fn: () => Promise<ForumSvar<unknown>>, efter?: () => void) => void;
// Fejlen gemmes som nøgle (skifter med sproget) + hvilket indlæg den hører til.
type TraadFejl =
  | { slags: 'forum'; noegle: ForumFejl; postId: string | null }
  | { slags: 'besked'; noegle: BeskedFejl; postId: string | null };
import GrundVaelger from '@/components/forum/GrundVaelger';
import RapporterKnap from '@/components/forum/RapporterKnap';
import ForumTekst from '@/components/forum/ForumTekst';
import LinkPreviewKort from '@/components/forum/LinkPreviewKort';
import { udenKortUrl } from '@/lib/forum-links';
import LinkForhaandsvisning from '@/components/forum/LinkForhaandsvisning';
import { gaetSprog, type ForumSprog } from '@/lib/forum-sprog';
import { useOrdbog, useSprog } from '@/lib/i18n/klient';

function IndlaegKort({
  p,
  threadId,
  traadTitel,
  kategoriSlug,
  traadSlug,
  megId,
  erModerator,
  isLoggedIn,
  kanSvare,
  koer,
  skrivTil,
  onSvar,
  pending,
  fremhaevet,
  minSprog,
  videoTilladt,
  fejlTekst,
}: {
  p: ForumIndlaeg;
  threadId: string;
  traadTitel: string; // P81: titlen kan rettes sammen med åbningsindlægget
  kategoriSlug: string;
  traadSlug: string;
  megId: string | null;
  erModerator: boolean;
  isLoggedIn: boolean;
  kanSvare: boolean;
  koer: Koer;
  skrivTil: (authorId: string) => void;
  onSvar: () => void;
  pending: boolean;
  fremhaevet: boolean;
  minSprog: ForumSprog;
  videoTilladt: boolean;
  fejlTekst: string | null; // P71: fejl fra en handling på netop dette indlæg
}) {
  const t = useOrdbog();
  const f = t.forum;
  const uiSprog = useSprog();
  const [redigerer, setRedigerer] = useState(false);
  const [modFjerner, setModFjerner] = useState(false);
  // P47b: inline to-trins i stedet for native confirm().
  const [bekraefterFjern, setBekraefterFjern] = useState(false);
  const [modFjernerAvatar, setModFjernerAvatar] = useState(false);
  const [tekst, setTekst] = useState(p.body);
  const [titel, setTitel] = useState(traadTitel);
  // Trin 3 (nordisk i18n): on-demand oversaettelse til laeserens sprog.
  const [oversat, setOversat] = useState<string | null>(null);
  const [oversatKilde, setOversatKilde] = useState<string | null>(null);
  const [visOversat, setVisOversat] = useState(false);
  const [oversaetter, setOversaetter] = useState(false);
  const [oversaetFejl, setOversaetFejl] = useState(false);
  // U2-fix: skifter læserens sprog midt i tråden (sprogvælgeren -> router.refresh),
  // genbruges komponenten med sin state, så den forrige oversættelse (på det gamle
  // sprog) hang ved med "Vis original". Nulstil ved minSprog-skift, så knappen
  // står frisk på det nye sprog.
  // `sprogRef` lader et svar der var i luften FØR skiftet blive ignoreret.
  const sprogRef = useRef(minSprog);
  useEffect(() => {
    if (sprogRef.current === minSprog) return;
    sprogRef.current = minSprog;
    setOversat(null);
    setOversatKilde(null);
    setVisOversat(false);
    setOversaetFejl(false);
    setOversaetter(false);
  }, [minSprog]);
  // Billed-redigering: paths markeret til fjernelse + netop uploadede nye paths.
  const [fjernede, setFjernede] = useState<string[]>([]);
  const [nyeBilleder, setNyeBilleder] = useState<string[]>([]);
  const [uploadNulstil, setUploadNulstil] = useState(0);
  // P59: video-redigering: fjern den eksisterende og/eller læg en ny på.
  const [fjernVideo, setFjernVideo] = useState(false);
  const [nyVideo, setNyVideo] = useState<string | null>(null);
  const [videoTravl, setVideoTravl] = useState(false);
  const minEgen = !!megId && p.authorId === megId;
  const kanRette = minEgen || erModerator;
  // Svar på et hvilket som helst indlæg (også åbningen) lander indrykket under det.
  const kanSvarePaa = kanSvare;
  // Åbnings-indlægget fjernes ikke her (brug "Fjern tråd" i moderering).
  // Egen sletning = plain (ingen grund/notif). Moderator-fjern af ANDRES indlæg
  // kræver grund + giver forfatteren en officiel notifikation (P21).
  const kanEgenFjern = minEgen && !p.isOpening;
  const kanModFjern = erModerator && !minEgen && !p.isOpening;
  // Skriv privat til forfatteren (ikke dig selv, kun indlogget).
  const kanSkrive = isLoggedIn && !!p.authorId && !minEgen;
  // Rapportér: almindelig indlogget bruger, ikke eget indhold, ikke moderator
  // (moderatorer handler direkte). Åbnings-indlæg rapporterer hele tråden.
  const kanRapportere = isLoggedIn && !!p.authorId && !minEgen && !erModerator;
  // Moderator: fjern en upassende avatar (handling-med-grund, notif til bruger).
  const kanFjernAvatar = erModerator && !minEgen && !!p.authorId && !!p.avatar;

  // Kun forfatteren kan tilføje NYE billeder (RLS: insert kræver eget indlæg).
  // Moderator kan stadig fjerne eksisterende (RLS: slet eget/moderator).
  const kanTilfoeje = minEgen;
  const beholdtePaths = p.billederPaths.filter((path) => !fjernede.includes(path));
  const restPlads = Math.max(0, MAKS_ANTAL - beholdtePaths.length);
  const harVideoEfter = (!!p.video && !fjernVideo) || !!nyVideo;
  const harIndhold =
    tekst.trim().length > 0 || beholdtePaths.length + nyeBilleder.length > 0 || harVideoEfter;
  const kanGemme = p.isOpening ? tekst.trim().length > 0 : harIndhold;
  // P38 (FB-stil): er indlægget KUN linket (intet andet), skjul URL-teksten og
  // vis bare kortet. Er der også tekst, beholdes den (med linket klikbart) + kort.
  // 8-12: står linket for sig selv / sidst på en linje, vises det kun som kort.
  const kunLink = !!p.linkPreview && udenKortUrl(p.body, p.linkPreview.url) === '';

  // Trin 3 (FB-stil "Oversæt"): vis knappen når indlægget har tekst der IKKE ser
  // ud til at være på læserens sprog (billigt gæt - LT afgør det autoritativt ved
  // klik). Ikke på fjernede/kun-link-indlæg (intet prosa at oversætte).
  const harProsa = !!p.body && p.body.trim().length > 0 && !kunLink;
  const kanOversaette =
    harProsa && !p.isRemoved && gaetSprog(p.body) !== minSprog;
  // Hvilken krop renderes: den oversatte (når slået til) ellers originalen.
  const raaBody = visOversat && oversat != null ? oversat : p.body;
  const visBody = p.linkPreview ? udenKortUrl(raaBody, p.linkPreview.url) : raaBody;

  function haandterOversaet() {
    // Toggle tilbage til original uden nyt kald, hvis vi allerede har oversat.
    if (visOversat) {
      setVisOversat(false);
      return;
    }
    if (oversat != null) {
      setVisOversat(true);
      return;
    }
    setOversaetFejl(false);
    setOversaetter(true);
    // Eget kald (ikke `koer`): oversættelse er læse-only og må ikke blokere/forstyrre
    // trådens skrive-pending. Virker også for en anonym læser.
    const bestiltPaa = minSprog;
    oversaetForumIndlaeg(p.id, minSprog)
      .then((r) => {
        if (sprogRef.current !== bestiltPaa) return; // sproget er skiftet imens
        if (!r.oversat) {
          // P45: fejl (fx LT-timeout) - vis "kunne ikke oversætte" og husk INTET,
          // så næste klik prøver igen (før blev originalen gemt som "oversat", og
          // knappen viste "Vis original" over den uoversatte tekst).
          setOversaetFejl(true);
          setVisOversat(false);
          return;
        }
        if (r.uaendret) {
          // Intet reelt at oversætte (allerede på læserens sprog) - vis original.
          setVisOversat(false);
          setOversat(r.oversat);
          setOversatKilde(r.kildesprog);
          return;
        }
        setOversat(r.oversat);
        setOversatKilde(r.kildesprog);
        setVisOversat(true);
      })
      .catch(() => {
        if (sprogRef.current === bestiltPaa) setOversaetFejl(true);
      })
      .finally(() => {
        if (sprogRef.current === bestiltPaa) setOversaetter(false);
      });
  }

  function nulstilRedigering() {
    setTekst(p.body);
    setTitel(traadTitel);
    setFjernede([]);
    setNyeBilleder([]);
    setFjernVideo(false);
    setNyVideo(null);
    setVideoTravl(false);
    setUploadNulstil((n) => n + 1);
    setRedigerer(false);
  }

  return (
    <div
      id={`post-${p.id}`}
      className={`scroll-mt-24 rounded-xl border p-4 transition-colors duration-700 ${
        fremhaevet ? 'border-kobber-400 bg-kobber-50 ring-2 ring-kobber-300' : 'border-grafit-200 bg-flade'
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Avatar url={p.avatar} navn={p.forfatter} px={32} className="mr-0.5" />
        <span className="font-medium text-grafit-900">{p.forfatter || f.ejer}</span>
        <GarageBadge bil={p.bil} />
        <span className="text-xs text-grafit-400">
          {relativTid(p.createdAt, uiSprog)}
          {p.edited && ` · ${f.redigeret}`}
        </span>
      </div>

      {/* "@Navn" når dette undersvar svarer et andet undersvar */}
      {p.svarTilNavn && !redigerer && (
        <p className="mt-1 text-xs text-grafit-400">
          {f.svarer} <span className="font-medium text-grafit-500">@{p.svarTilNavn}</span>
        </p>
      )}

      {redigerer ? (
        <div className="mt-2 space-y-2">
          {/* P81: åbningsindlægget - titlen rettes samme sted (adressen er uændret) */}
          {p.isOpening && (
            <div>
              <label className="label" htmlFor={`titel-${p.id}`}>
                {f.titelLabel}
              </label>
              <input
                id={`titel-${p.id}`}
                className="input"
                value={titel}
                maxLength={160}
                onChange={(e) => setTitel(e.target.value)}
              />
            </div>
          )}
          <textarea
            className="input min-h-[100px]"
            value={tekst}
            onChange={(e) => setTekst(e.target.value)}
            placeholder={p.isOpening ? f.traadTekstPh : f.svarPh}
          />
          <p className="-mt-1 text-xs text-grafit-400">{f.formatHjaelp}</p>
          <LinkForhaandsvisning tekst={tekst} />

          {/* Eksisterende billeder - klik × for at markere til fjernelse */}
          {p.billederPaths.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {p.billederPaths.map((path) => {
                const markeret = fjernede.includes(path);
                return (
                  <div key={path} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={forumBilledeUrl(path)}
                      alt={t.billeder.vedhaeftet}
                      className={`h-16 w-16 rounded-lg border border-grafit-200 object-cover transition ${
                        markeret ? 'opacity-30 grayscale' : ''
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFjernede((f) =>
                          markeret ? f.filter((x) => x !== path) : [...f, path],
                        )
                      }
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-grafit-900 text-xs leading-none text-white fast-palet"
                      aria-label={markeret ? t.billeder.fortrydFjern : t.billeder.fjern}
                    >
                      {markeret ? '↺' : '×'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Tilføj nye billeder (kun forfatteren; op til resterende plads) */}
          {kanTilfoeje &&
            (restPlads > 0 ? (
              <BilledeUpload
                key={uploadNulstil}
                onChange={setNyeBilleder}
                disabled={pending}
                maksAntal={restPlads}
              />
            ) : (
              <p className="text-xs text-grafit-400">{f.maksBilleder(MAKS_ANTAL)}</p>
            ))}

          {/* P59: eksisterende video - × markerer den til fjernelse (forfatter + moderator) */}
          {p.video && (
            <div className="flex max-w-md items-center gap-3 rounded-lg border border-grafit-200 bg-grafit-50 px-3 py-2 text-sm">
              <span aria-hidden>🎬</span>
              <span className={`flex-1 ${fjernVideo ? 'text-grafit-400 line-through' : 'text-grafit-700'}`}>
                {fjernVideo ? t.video.fjernesVedGem : t.video.videoIIndlaeg}
              </span>
              <button
                type="button"
                className="text-sm font-medium text-kobber-700 hover:text-kobber-800"
                onClick={() => setFjernVideo((v) => !v)}
              >
                {fjernVideo ? t.video.beholdVideo : t.video.fjern}
              </button>
            </div>
          )}
          {/* Ny video: kun forfatteren, og kun når der ikke (længere) er en */}
          {videoTilladt && kanTilfoeje && (!p.video || fjernVideo) && (
            <VideoUpload
              key={`v${uploadNulstil}`}
              onChange={setNyVideo}
              onTravl={setVideoTravl}
              disabled={pending}
            />
          )}

          <div className="flex items-center gap-2">
            <button
              className="btn-primary !py-1.5 text-sm"
              disabled={pending || videoTravl || !kanGemme || (p.isOpening && titel.trim().length < 3)}
              onClick={() =>
                koer(
                  async () => {
                    // P81: titlen først (hvis den er ændret), så indlægget.
                    if (p.isOpening && titel.trim() !== traadTitel) {
                      const r = await retTitel(threadId, kategoriSlug, traadSlug, titel);
                      if (!r.ok) return r;
                    }
                    return retIndlaeg(
                      p.id,
                      kategoriSlug,
                      traadSlug,
                      tekst,
                      fjernede,
                      nyeBilleder,
                      fjernVideo,
                      nyVideo,
                    );
                  },
                  () => {
                    setFjernede([]);
                    setNyeBilleder([]);
                    setFjernVideo(false);
                    setNyVideo(null);
                    setUploadNulstil((n) => n + 1);
                    setRedigerer(false);
                  },
                )
              }
            >
              {f.gem}
            </button>
            <button className="btn-ghost !py-1.5 text-sm" onClick={nulstilRedigering}>
              {t.faellesFejl.annuller}
            </button>
          </div>
          {fejlTekst && (
            <p role="alert" className="text-sm text-kobber-700">
              {fejlTekst}
            </p>
          )}
        </div>
      ) : (
        <>
          {p.body && !kunLink && <ForumTekst text={visBody} />}
          {/* Trin 3 (FB-stil): on-demand "Oversæt" til læserens sprog. Vises også
              for anonyme læsere (oversæt-arbejdet sker server-side). */}
          {kanOversaette && (
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
              <button
                className="font-medium text-kobber-700 hover:text-kobber-800 disabled:opacity-60"
                disabled={oversaetter}
                onClick={haandterOversaet}
              >
                {oversaetter ? f.oversaetter : visOversat ? f.visOriginal : f.oversaet}
              </button>
              {visOversat && oversatKilde && (
                <span className="text-grafit-400">
                  {f.oversatFra(f.sprogNavne[oversatKilde.toLowerCase()] ?? oversatKilde)}
                </span>
              )}
              {oversaetFejl && !visOversat && (
                <span className="text-grafit-400">{f.kunneIkkeOversaette}</span>
              )}
            </div>
          )}
          {/* P38: ét link-preview-kort pr. indlæg (første URL i body). Er indlægget
              kun linket, står kortet alene (URL-teksten skjult, FB-stil). */}
          {p.linkPreview && <LinkPreviewKort preview={p.linkPreview} />}
        </>
      )}

      {/* P60: billeder + evt. video som en lav mosaik (højst 3 fremme, resten bag "+N").
          Kun video: afspiller som i P59. Fejlet video: kun forfatter/stab ser beskeden. */}
      {!redigerer && (p.billeder.length > 0 || p.video) && (
        <div className={p.billeder.length > 0 ? 'mt-2' : ''}>
          <MedieMosaik
            billeder={p.billeder}
            video={p.video}
            visFejl={minEgen || erModerator}
            alt={f.billedeIIndlaeg}
          />
        </div>
      )}

      {!redigerer && (kanSvarePaa || kanRette || kanSkrive || kanRapportere || kanFjernAvatar) && (
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
          {kanSvarePaa && (
            <button
              className="font-medium text-kobber-700 hover:text-kobber-800"
              disabled={pending}
              onClick={onSvar}
            >
              {f.svarKnap}
            </button>
          )}
          {kanRette && (
            <button
              className="text-grafit-500 hover:text-kobber-700"
              onClick={() => {
                setTitel(traadTitel);
                setRedigerer(true);
              }}
            >
              {f.ret}
            </button>
          )}
          {kanEgenFjern &&
            (bekraefterFjern ? (
              <span className="flex flex-wrap items-center gap-1">
                <span className="mr-1 text-xs text-grafit-500">{f.bekraeftFjern}</span>
                <button
                  className="rounded-lg bg-kobber-600 px-2.5 py-1 text-sm font-semibold text-white hover:bg-kobber-700 disabled:opacity-60"
                  disabled={pending}
                  onClick={() => koer(() => fjernIndlaeg(p.id, kategoriSlug, traadSlug))}
                >
                  {f.jaFjern}
                </button>
                <button
                  className="btn-ghost !px-2 !py-1 text-sm"
                  disabled={pending}
                  onClick={() => setBekraefterFjern(false)}
                >
                  {t.faellesFejl.annuller}
                </button>
              </span>
            ) : (
              <button
                className="text-grafit-500 hover:text-kobber-700"
                disabled={pending}
                onClick={() => setBekraefterFjern(true)}
              >
                {f.fjern}
              </button>
            ))}
          {kanModFjern && (
            <button
              className="text-grafit-500 hover:text-kobber-700"
              disabled={pending}
              onClick={() => setModFjerner((v) => !v)}
            >
              {f.fjern}
            </button>
          )}
          {kanFjernAvatar && (
            <button
              className="text-grafit-500 hover:text-kobber-700"
              disabled={pending}
              onClick={() => setModFjernerAvatar((v) => !v)}
            >
              {f.fjernAvatar}
            </button>
          )}
          {kanSkrive && (
            <button
              className="text-grafit-500 hover:text-kobber-700"
              disabled={pending}
              onClick={() => skrivTil(p.authorId!)}
            >
              {f.skriv}
            </button>
          )}
          {kanRapportere && (
            <RapporterKnap
              threadId={p.isOpening ? p.threadId : null}
              postId={p.isOpening ? null : p.id}
            />
          )}
        </div>
      )}

      {/* Moderator fjerner ANDRES indlæg med grund -> forfatteren notificeres. */}
      {!redigerer && kanModFjern && modFjerner && (
        <GrundVaelger
          pending={pending}
          submitLabel={f.fjernIndlaegBesked}
          onCancel={() => setModFjerner(false)}
          onSubmit={(grund, fritekst) =>
            koer(
              () => modFjernIndlaeg(p.id, kategoriSlug, traadSlug, grund, fritekst),
              () => setModFjerner(false),
            )
          }
        />
      )}

      {/* Moderator fjerner en upassende avatar med grund -> brugeren notificeres. */}
      {!redigerer && kanFjernAvatar && modFjernerAvatar && (
        <GrundVaelger
          pending={pending}
          submitLabel={f.fjernAvatarBesked}
          onCancel={() => setModFjernerAvatar(false)}
          onSubmit={(grund, fritekst) =>
            koer(
              () => modFjernAvatar(p.authorId!, kategoriSlug, traadSlug, grund, fritekst),
              () => setModFjernerAvatar(false),
            )
          }
        />
      )}
      {!redigerer && fejlTekst && (
        <p role="alert" className="mt-2 text-sm text-kobber-700">
          {fejlTekst}
        </p>
      )}
    </div>
  );
}

export default function ForumTraad({
  threadId,
  kategoriSlug,
  traadSlug,
  traadTitel,
  indlaeg,
  megId,
  erModerator,
  isLoggedIn,
  isLocked,
  naeste,
  minSprog,
  videoTilladt = false,
}: {
  threadId: string;
  kategoriSlug: string;
  traadSlug: string;
  traadTitel: string;
  indlaeg: ForumIndlaeg[];
  megId: string | null;
  erModerator: boolean;
  isLoggedIn: boolean;
  isLocked: boolean;
  naeste: string;
  minSprog: ForumSprog;
  videoTilladt?: boolean; // P59: R2 er sat op
}) {
  const t = useOrdbog();
  const f = t.forum;
  const [ny, setNy] = useState('');
  const [svarVideo, setSvarVideo] = useState<string | null>(null);
  const [svarVideoTravl, setSvarVideoTravl] = useState(false);
  const [svarBilleder, setSvarBilleder] = useState<string[]>([]);
  const [billedNulstil, setBilledNulstil] = useState(0);
  const [fejl, setFejl] = useState<TraadFejl | null>(null);
  const fejlTekstFor = (postId: string | null): string | null =>
    !fejl || fejl.postId !== postId
      ? null
      : fejl.slags === 'forum'
        ? forumFejlTekst(t, fejl.noegle)
        : t.beskeder.fejl[fejl.noegle];
  // P59b: svaret kom ind, men videoen kom ikke med.
  const [videoMangler, setVideoMangler] = useState(false);
  // Hvilket indlæg svarer vi på? null = top-svar til tråden.
  const [svarTil, setSvarTil] = useState<{ id: string; navn: string } | null>(null);
  // Hvilke svar-grupper er foldet UD (ellers pakket bag "Vis N svar").
  const [vist, setVist] = useState<Set<string>>(() => new Set());
  // Hvilket indlæg skal fremhæves kort (deep-link fra en notifikation).
  const [fremhaev, setFremhaev] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const svarRef = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();

  // Deep-link fra en notifikation: '#post-<id>' -> fold evt. gruppen ud, scroll
  // til indlægget og fremhæv det kort. Kører ved mount (direkte landing) og på
  // hashchange (notif-klik mens man allerede står i tråden).
  useEffect(() => {
    function gaaTilHash() {
      const m = /^#post-(.+)$/.exec(window.location.hash);
      if (!m) return;
      const id = m[1];
      const maal = indlaeg.find((p) => p.id === id);
      if (!maal) return;
      // Ligger svaret i en sammenfoldet "Vis N svar"-gruppe? Fold den ud, ellers
      // lander linket på noget skjult.
      if (maal.parentId) {
        setVist((s) => (s.has(maal.parentId!) ? s : new Set(s).add(maal.parentId!)));
      }
      // Vent til (en evt.) udfoldning er renderet, så elementet findes i DOM'en.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const el = document.getElementById(`post-${id}`);
          if (!el) return;
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setFremhaev(id);
          window.setTimeout(() => setFremhaev((cur) => (cur === id ? null : cur)), 2600);
        }),
      );
    }
    gaaTilHash();
    window.addEventListener('hashchange', gaaTilHash);
    return () => window.removeEventListener('hashchange', gaaTilHash);
  }, [indlaeg]);

  // P71: kør en forum-handling. Fejler den, gemmes nøglen ved det indlæg den
  // hører til (postId), ellers vises den ved "Send svar" (postId null).
  // En kastet fejl (fx netværk) bliver til "Noget gik galt" - aldrig Nexts tekst.
  function koerVed(postId: string | null): Koer {
    return (fn, efter) => {
      setFejl(null);
      start(async () => {
        try {
          const r = await fn();
          if (!r.ok) {
            setFejl({ slags: 'forum', noegle: r.fejl, postId });
            return;
          }
          efter?.();
        } catch (e) {
          console.error('[forum] handling fejlede:', e);
          setFejl({ slags: 'forum', noegle: 'nogetGikGalt', postId });
        }
      });
    };
  }

  // Start (eller genåbn) en privat samtale med en forfatter og hop derhen.
  function skrivTil(authorId: string, postId: string | null = null) {
    setFejl(null);
    start(async () => {
      try {
        const r = await startSamtale(authorId);
        if (!r.ok) {
          setFejl({ slags: 'besked', noegle: r.fejl, postId });
          return;
        }
        router.push(`/beskeder/${r.data}`);
      } catch (e) {
        console.error('[forum] start samtale fejlede:', e);
        setFejl({ slags: 'besked', noegle: 'kunneIkkeStarte', postId });
      }
    });
  }

  function send() {
    setVideoMangler(false);
    const svarData: { v: { videoMangler: boolean } | null } = { v: null };
    koerVed(null)(
      async () => {
        const r = await svar(threadId, kategoriSlug, traadSlug, ny, svarBilleder, svarTil?.id ?? null, svarVideo);
        if (r.ok) svarData.v = r.data;
        return r;
      },
      () => {
        setVideoMangler(!!svarData.v?.videoMangler);
        setNy('');
        setSvarBilleder([]);
        setSvarVideo(null);
        setSvarTil(null);
        setBilledNulstil((n) => n + 1); // nulstil upload-komponenten
      },
    );
  }

  // Sæt svar-mål og flyt fokus til skrivefeltet nederst. Fold samtidig den gruppe
  // ud, svaret lander i (ankeret), så man ser konteksten + sit svar bagefter.
  function startSvar(id: string, navn: string, ankerId: string) {
    if (isLocked || !isLoggedIn) return;
    setSvarTil({ id, navn });
    setVist((s) => new Set(s).add(ankerId));
    requestAnimationFrame(() => {
      svarRef.current?.focus();
      svarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  const grundKanSvare = isLoggedIn && !isLocked;

  // Ét niveau (FB): åbning + top-svar, med undersvar grupperet under hvert top-svar.
  const aabning = indlaeg.find((p) => p.isOpening) ?? null;
  const topSvar = indlaeg
    .filter((p) => !p.isOpening && !p.parentId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const underSvarAf = (id: string) =>
    indlaeg
      .filter((p) => p.parentId === id && !p.isRemoved)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const antalSvar = indlaeg.filter((p) => !p.isOpening && !p.isRemoved).length;

  const kort = (p: ForumIndlaeg) => (
    <IndlaegKort
      key={p.id}
      p={p}
      threadId={threadId}
      traadTitel={traadTitel}
      kategoriSlug={kategoriSlug}
      traadSlug={traadSlug}
      megId={megId}
      erModerator={erModerator}
      isLoggedIn={isLoggedIn}
      kanSvare={grundKanSvare}
      koer={koerVed(p.id)}
      skrivTil={(id) => skrivTil(id, p.id)}
      fejlTekst={fejlTekstFor(p.id)}
      onSvar={() => startSvar(p.id, p.forfatter || f.ejer, p.parentId ?? p.id)}
      pending={pending}
      fremhaevet={fremhaev === p.id}
      minSprog={minSprog}
      videoTilladt={videoTilladt}
    />
  );

  // Indrykket blok med et indlægs undersvar, pakket bag "Vis N svar" (som FB), så
  // en tråd med mange svar ikke bliver uendelig lang.
  const boernBlok = (id: string) => {
    const boern = underSvarAf(id);
    if (boern.length === 0) return null;
    const aaben = vist.has(id);
    return (
      <div className="ml-5 sm:ml-8">
        <button
          className="mb-2 flex items-center gap-1 text-sm font-medium text-kobber-700 hover:text-kobber-800"
          onClick={() =>
            setVist((s) => {
              const n = new Set(s);
              if (n.has(id)) n.delete(id);
              else n.add(id);
              return n;
            })
          }
        >
          {aaben ? f.skjulSvar : f.visSvar(boern.length)}
        </button>
        {aaben && (
          <div className="space-y-3 border-l-2 border-grafit-100 pl-3 sm:pl-4">
            {boern.map((c) => kort(c))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="mt-6">
      <div className="space-y-3">
        {aabning && (
          <div className="space-y-3">
            {kort(aabning)}
            {boernBlok(aabning.id)}
          </div>
        )}
        {topSvar.map((t) => {
          const boern = underSvarAf(t.id);
          if (t.isRemoved && boern.length === 0) return null; // fjernet uden undersvar: væk
          return (
            <div key={t.id} className="space-y-3">
              {t.isRemoved ? (
                <div className="rounded-xl border border-dashed border-grafit-200 bg-grafit-50 px-4 py-3 text-sm text-grafit-400">
                  {f.svarFjernet}
                </div>
              ) : (
                kort(t)
              )}
              {boernBlok(t.id)}
            </div>
          );
        })}
      </div>

      {/* Svar-felt */}
      <div className="mt-5">
        {/* P47a: en låst tråd uden svar opfordrer ikke til at svare. */}
        {!(isLocked && antalSvar === 0) && (
          <h2 className="mb-2 text-sm font-semibold text-grafit-700">
            {antalSvar === 0 ? f.vaerFoersteSvar : f.svarAntal(antalSvar)}
          </h2>
        )}
        {isLocked ? (
          <div className="rounded-xl border border-grafit-200 bg-grafit-50 px-4 py-3 text-sm text-grafit-500">
            {f.traadLaast}
          </div>
        ) : isLoggedIn ? (
          <div className="space-y-2">
            {svarTil && (
              <div className="flex items-center gap-2 rounded-lg border border-kobber-200 bg-kobber-50 px-3 py-1.5 text-sm text-grafit-700">
                <span>
                  {f.svarerTil} <span className="font-medium">{svarTil.navn}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSvarTil(null)}
                  className="ml-auto text-grafit-400 hover:text-kobber-700"
                  aria-label={f.annullerSvarMaal}
                >
                  {f.svarHeleTraaden}
                </button>
              </div>
            )}
            <textarea
              ref={svarRef}
              className="input min-h-[100px]"
              value={ny}
              onChange={(e) => setNy(e.target.value)}
              placeholder={svarTil ? f.svarTilPh(svarTil.navn) : f.svarPh}
            />
            <p className="-mt-1 text-xs text-grafit-400">{f.formatHjaelp}</p>
            <LinkForhaandsvisning tekst={ny} />
            <BilledeUpload key={billedNulstil} onChange={setSvarBilleder} disabled={pending} />
            {videoTilladt && (
              <VideoUpload
                key={`v${billedNulstil}`}
                onChange={setSvarVideo}
                onTravl={setSvarVideoTravl}
                disabled={pending}
              />
            )}
            <div className="flex items-center gap-3">
              <button
                className="btn-primary !py-2 text-sm"
                disabled={
                  pending || svarVideoTravl || (!ny.trim() && svarBilleder.length === 0 && !svarVideo)
                }
                onClick={send}
              >
                {f.sendSvar}
              </button>
{fejlTekstFor(null) && (
                <span role="alert" className="text-sm text-kobber-700">
                  {fejlTekstFor(null)}
                </span>
              )}
              {videoMangler && !fejl && (
                <span role="status" className="text-sm text-kobber-700">
                  {t.video.manglerSvar}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-grafit-200 bg-grafit-50 px-4 py-3 text-sm text-grafit-600">
            <Link
              href={`/login?naeste=${encodeURIComponent(naeste)}`}
              className="font-medium text-kobber-700 hover:underline"
            >
              {t.faellesFejl.logInd}
            </Link>{' '}
            {f.forAtSvare}
          </div>
        )}
      </div>
    </div>
  );
}
