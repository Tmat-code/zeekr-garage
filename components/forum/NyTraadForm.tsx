'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { opretTraad } from '@/app/forum/actions';
import { forumFejlTekst, type ForumFejl } from '@/lib/forum-fejl';
import BilledeUpload from '@/components/forum/BilledeUpload';
import VideoUpload from '@/components/forum/VideoUpload';
import { useOrdbog } from '@/lib/i18n/klient';
import MeddelelseFelt, { type MeddelelseVaerdi } from '@/components/forum/MeddelelseFelt';
import { dkIdag, plusDage, visDato } from '@/lib/meddelelse';
import type { MeddelelseOverlap } from '@/lib/forum-fejl';
import LinkForhaandsvisning from '@/components/forum/LinkForhaandsvisning';

export default function NyTraadForm({
  kategoriSlug,
  kategoriNavn,
  emner = null,
  forudvalgtEmne = null,
  videoTilladt = false,
  meddelelse = null,
}: {
  kategoriSlug: string;
  kategoriNavn: string;
  // P50: emnerne i et modelforum (label på læserens sprog); null = generelt rum.
  emner?: { slug: string; label: string }[] | null;
  forudvalgtEmne?: string | null;
  videoTilladt?: boolean; // P59: R2 er sat op
  // P98: kun staben i "Nyt fra admin" (null = ingen boks).
  meddelelse?: { proeveTilladt: boolean } | null;
}) {
  const tv = useOrdbog().video;
  const t = useOrdbog();
  const f = t.forum;
  const router = useRouter();
  const [emne, setEmne] = useState<string>(forudvalgtEmne ?? '');
  const [titel, setTitel] = useState('');
  const [body, setBody] = useState('');
  const [billeder, setBilleder] = useState<string[]>([]);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [videoTravl, setVideoTravl] = useState(false);
  // P71: fejlen gemmes som nøgle og slås op ved render (skifter med sproget).
  const [fejl, setFejl] = useState<ForumFejl | 'kunneIkkeOprette' | null>(null);
  const [pending, start] = useTransition();
  const [md, setMd] = useState<MeddelelseVaerdi>(() => {
    const idag = dkIdag();
    return { til: false, fra: idag, tilDato: plusDage(idag, 7), proeve: false };
  });
  const [overlap, setOverlap] = useState<MeddelelseOverlap | null>(null);

  function send() {
    setFejl(null);
    setOverlap(null);
    start(async () => {
      try {
        const r = await opretTraad(
          kategoriSlug,
          titel,
          body,
          billeder,
          emner ? emne || null : null,
          videoId,
          meddelelse && md.til ? { fra: md.fra, til: md.tilDato, proeve: md.proeve } : null,
        );
        if (!r.ok) {
          setFejl(r.fejl);
          setOverlap(r.overlap ?? null);
          return;
        }
        router.push(r.data);
      } catch (e) {
        console.error('[forum] opret tråd fejlede:', e);
        setFejl('kunneIkkeOprette');
      }
    });
  }

  return (
    <div className="mt-6 space-y-4">
      {emner && (
        <div>
          <label className="label" htmlFor="emne">
            {f.emnePaakraevet}
          </label>
          <select
            id="emne"
            className="input"
            value={emne}
            onChange={(e) => setEmne(e.target.value)}
            required
          >
            <option value="" disabled>
              {f.vaelgEmne}
            </option>
            {emner.map((e) => (
              <option key={e.slug} value={e.slug}>
                {e.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-grafit-500">{f.emneHjaelp}</p>
        </div>
      )}
      <div>
        <label className="label" htmlFor="titel">
          {f.titelLabel}
        </label>
        <input
          id="titel"
          className="input"
          value={titel}
          onChange={(e) => setTitel(e.target.value)}
          placeholder={f.titelPh(kategoriNavn)}
          maxLength={160}
        />
      </div>
      <div>
        <label className="label" htmlFor="body">
          {f.ditIndlaeg}
        </label>
        <textarea
          id="body"
          className="input min-h-[180px]"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={f.indlaegPh}
        />
        <p className="mt-1 text-xs text-grafit-400">{f.formatHjaelp}</p>
        <div className="mt-2">
          <LinkForhaandsvisning tekst={body} />
        </div>
      </div>
      <div>
        <label className="label">{f.billederValgfrit}</label>
        <BilledeUpload onChange={setBilleder} disabled={pending} />
      </div>
      {videoTilladt && (
        <div>
          <label className="label">{tv.label}</label>
          <VideoUpload onChange={setVideoId} onTravl={setVideoTravl} disabled={pending} />
        </div>
      )}
      {meddelelse && (
        <MeddelelseFelt v={md} onChange={setMd} proeveTilladt={meddelelse.proeveTilladt} disabled={pending} />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          className="btn-primary"
          disabled={pending || videoTravl || titel.trim().length < 3 || !body.trim() || (!!emner && !emne)}
          onClick={send}
        >
          {pending ? f.opretter : f.opretTraad}
        </button>
        {fejl && (
          <span role="alert" className="text-sm text-kobber-700">
            {fejl === 'kunneIkkeOprette'
              ? f.kunneIkkeOprette
              : overlap
                ? t.meddelelse.overlap(visDato(overlap.fra), visDato(overlap.til), overlap.titel)
                : forumFejlTekst(t, fejl)}
          </span>
        )}
      </div>
    </div>
  );
}
