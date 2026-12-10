'use client';

import { useRef, useState } from 'react';
import {
  annullerVideoUpload,
  faerdigVideoUpload,
  signerVideoDele,
  startVideoUpload,
  tjekVideoUpload,
} from '@/app/forum/video-actions';
import { uploadIBidder, ventTilOnline, xhrSender } from '@/lib/video-bidder';
import { VIDEO_MAKS_BYTES, VIDEO_MAKS_SEKUNDER } from '@/lib/video';
import { useOrdbog } from '@/lib/i18n/klient';

// P59: én video pr. indlæg. Originalen går DIREKTE fra browseren til en privat
// Cloudflare R2-spand (signerede adresser fra appen) - ikke gennem vores server.
// P72: sendes i bidder, et par ad gangen; ryger nettet, sendes kun den bid igen,
// og uploaden fortsætter selv, når nettet er tilbage.
// Forælderen får video-id'et via onChange, når uploaden er færdig, og sender
// det med, når indlægget gemmes. onTravl(true) mens der uploades (send-knappen
// skal vente).

type Fase = 'tom' | 'uploader' | 'klar';

// Læs videoens længde i browseren. Kan formatet ikke læses her (fx iPhone-HEVC
// i en browser uden HEVC), gives null, og arbejderen klipper efter 60 s.
function laesVarighed(fil: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(fil);
    const v = document.createElement('video');
    let faerdig = false;
    const slut = (d: number | null) => {
      if (faerdig) return;
      faerdig = true;
      URL.revokeObjectURL(url);
      v.removeAttribute('src');
      resolve(d);
    };
    v.preload = 'metadata';
    v.muted = true;
    v.onloadedmetadata = () => slut(Number.isFinite(v.duration) ? v.duration : null);
    v.onerror = () => slut(null);
    window.setTimeout(() => slut(null), 8000);
    v.src = url;
  });
}

export default function VideoUpload({
  onChange,
  onTravl,
  disabled,
}: {
  onChange: (videoId: string | null) => void;
  onTravl?: (travl: boolean) => void;
  disabled?: boolean;
}) {
  const t = useOrdbog().video;
  const [fase, setFase] = useState<Fase>('tom');
  const [pct, setPct] = useState(0);
  const [navn, setNavn] = useState('');
  const [fejl, setFejl] = useState<string | null>(null);
  const [venterNet, setVenterNet] = useState(false);
  const idRef = useRef<string | null>(null);
  const uploadIdRef = useRef<string | null>(null);
  const stopRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Hvert valg får et nummer; trykker man × undervejs, stopper det gamle forløb.
  const forloebRef = useRef(0);

  function nulstil() {
    setFase('tom');
    setPct(0);
    setNavn('');
    setVenterNet(false);
    idRef.current = null;
    uploadIdRef.current = null;
    stopRef.current = null;
    onChange(null);
    onTravl?.(false);
    if (inputRef.current) inputRef.current.value = '';
  }

  async function vaelg(fil: File | null | undefined) {
    if (!fil) return;
    const nr = ++forloebRef.current;
    const aktuel = () => forloebRef.current === nr;
    setFejl(null);
    if (fil.type && !fil.type.toLowerCase().startsWith('video/')) {
      setFejl(t.fejl['ikke-video']);
      return;
    }
    if (fil.size > VIDEO_MAKS_BYTES) {
      setFejl(t.fejl['for-stor']);
      return;
    }
    onTravl?.(true);
    setFase('uploader');
    setNavn(fil.name);
    setPct(0);

    const varighed = await laesVarighed(fil);
    if (!aktuel()) return;
    if (varighed != null && varighed > VIDEO_MAKS_SEKUNDER + 0.5) {
      setFejl(t.forLang);
      nulstil();
      return;
    }

    const mime = (fil.type || '').toLowerCase();
    const r = await startVideoUpload(fil.size, mime);
    if (!aktuel()) {
      if (r.ok) annullerVideoUpload(r.data.id).catch(() => {});
      return;
    }
    if (!r.ok) {
      setFejl(t.fejl[r.fejl] ?? t.fejl.upload);
      nulstil();
      return;
    }
    const { id, uploadId, dele } = r.data;
    idRef.current = id;
    uploadIdRef.current = uploadId;
    const stop = new AbortController();
    stopRef.current = stop;

    // P72: bidderne. `udfald` = hvad browseren så ('ok', 'afbrudt' = × ...).
    const res = await uploadIBidder({
      fil,
      dele,
      signer: (nr) => signerVideoDele(id, uploadId, nr),
      send: xhrSender(),
      onFremdrift: (sendt, ialt) => setPct(Math.min(99, Math.floor((sendt / ialt) * 100))),
      onVenterNet: setVenterNet,
      venTilNet: ventTilOnline,
      erOnline: () => navigator.onLine,
      signal: stop.signal,
    });

    let ok = false;
    if (res.ok && aktuel()) {
      // Saml bidderne. Ryger nettet lige her, prøver vi igen, når det er tilbage.
      for (let forsoeg = 0; forsoeg < 5 && !ok && aktuel(); forsoeg++) {
        if (!navigator.onLine) {
          setVenterNet(true);
          await ventTilOnline(stop.signal);
          setVenterNet(false);
        }
        ok = await faerdigVideoUpload(id, uploadId, res.genforsoeg).catch(() => false);
        if (!ok) await new Promise((v) => setTimeout(v, 1500 * (forsoeg + 1)));
      }
    }
    // P59b: R2-tjekket gælder stadig - før vi opgiver, spørger serveren R2,
    // om filen alligevel ligger der i fuld størrelse.
    if (!ok && res.udfald !== 'afbrudt' && aktuel()) {
      ok = await tjekVideoUpload(id, `bidder: ${res.udfald}`).catch(() => false);
    }

    if (!ok || !aktuel()) {
      // Afbrudt med × (allerede nulstillet) eller fejlet.
      if (aktuel()) {
        setFejl(t.fejl.upload);
        nulstil();
      }
      annullerVideoUpload(id, uploadId).catch(() => {});
      return;
    }
    setVenterNet(false);
    setPct(100);
    setFase('klar');
    onChange(id);
    onTravl?.(false);
  }

  function fjern() {
    const id = idRef.current;
    const uploadId = uploadIdRef.current;
    const stop = stopRef.current;
    const iGang = fase === 'uploader';
    forloebRef.current++;
    setFejl(null);
    nulstil();
    stop?.abort();
    // Under upload rydder forløbet selv op (annullerVideoUpload); er videoen lagt
    // op, fjernes den her.
    if (!iGang && id) annullerVideoUpload(id, uploadId ?? undefined).catch(() => {});
  }

  return (
    <div>
      {fase === 'tom' ? (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-ghost !py-1.5 text-sm"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            🎬 {t.tilfoej}
          </button>
          <span className="text-xs text-grafit-400">{t.hjaelp}</span>
        </div>
      ) : (
        <div className="flex max-w-md items-center gap-3 rounded-lg border border-grafit-200 bg-grafit-50 px-3 py-2 text-sm">
          <span aria-hidden>🎬</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-grafit-700">{navn}</p>
            {fase === 'uploader' ? (
              <div className="mt-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-grafit-200">
                  <div className="h-full bg-kobber-600 transition-all" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-0.5 text-xs text-grafit-500">{venterNet ? t.venterNet(pct) : t.uploader(pct)}</p>
              </div>
            ) : (
              <p className="text-xs text-grafit-500">{t.lagtOp}</p>
            )}
          </div>
          <button
            type="button"
            onClick={fjern}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-grafit-900 text-xs leading-none text-white fast-palet"
            aria-label={t.fjern}
          >
            ×
          </button>
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => vaelg(e.target.files?.[0])}
      />
      {fejl && <p className="mt-1 text-sm text-kobber-700">{fejl}</p>}
    </div>
  );
}
