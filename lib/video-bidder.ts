// P72: upload af en video i bidder (S3-multipart) direkte til R2.
//
// Bidder på VIDEO_DEL_BYTES, VIDEO_SAMTIDIGE_DELE ad gangen. Fejler en bid
// (net væk, timeout, 5xx), sendes KUN den bid igen. Er telefonen offline,
// venter vi på at nettet kommer tilbage (tæller ikke som forsøg). Udløbet
// adresse (403) -> ny signering. Ren logik uden browser-API'er, så den kan
// testes i Node; selve afsendelsen (XHR i browseren) gives udefra.

import { antalDele, delStoerrelse, VIDEO_DEL_BYTES, VIDEO_SAMTIDIGE_DELE } from './video';

export type DelUdfald = 'ok' | 'udloebet' | 'fejl' | 'afbrudt';

// Send én bid. onFremdrift(bytes sendt af denne bid indtil nu).
export type DelSender = (
  url: string,
  data: Blob,
  onFremdrift: (sendt: number) => void,
  signal: AbortSignal,
) => Promise<DelUdfald>;

export type BidderValg = {
  fil: Blob;
  dele?: number;
  signer: (nr: number[]) => Promise<{ nr: number; url: string }[] | null>;
  send: DelSender;
  onFremdrift?: (sendt: number, ialt: number) => void;
  onVenterNet?: (venter: boolean) => void;
  // Venter til nettet er tilbage (browser: 'online'-event). Giver false ved afbrydelse.
  venTilNet?: (signal: AbortSignal) => Promise<boolean>;
  erOnline?: () => boolean;
  vent?: (ms: number, signal: AbortSignal) => Promise<void>;
  signal: AbortSignal;
  maksForsoeg?: number; // pr. bid, mens der ER net
  samtidige?: number;
};

export type BidderResultat = { ok: boolean; genforsoeg: number; udfald: string };

function standardVent(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(t);
      resolve();
    });
  });
}

export async function uploadIBidder(v: BidderValg): Promise<BidderResultat> {
  const ialt = v.fil.size;
  const n = v.dele ?? antalDele(ialt);
  const maks = v.maksForsoeg ?? 6;
  const vent = v.vent ?? standardVent;
  const erOnline = v.erOnline ?? (() => true);
  const sendt = new Map<number, number>();
  const urls = new Map<number, string>();
  const koe = Array.from({ length: n }, (_, i) => i + 1);
  let genforsoeg = 0;
  let opgivet: string | null = null;
  const intern = new AbortController();
  const stop = () => intern.abort();
  v.signal.addEventListener('abort', stop);

  const meld = () => {
    let s = 0;
    for (const b of sendt.values()) s += b;
    v.onFremdrift?.(Math.min(s, ialt), ialt);
  };

  async function hentUrl(nr: number, forny: boolean): Promise<string | null> {
    if (!forny && urls.has(nr)) return urls.get(nr)!;
    // Signér et lille forråd ad gangen (denne + de næste i køen).
    const oensket = [nr, ...koe.slice(0, 5)].filter((x) => forny || !urls.has(x) || x === nr);
    const svar = await v.signer(oensket).catch(() => null);
    if (!svar) return null;
    for (const s of svar) urls.set(s.nr, s.url);
    return urls.get(nr) ?? null;
  }

  async function ventPaaNet(): Promise<boolean> {
    if (erOnline() || !v.venTilNet) return true;
    v.onVenterNet?.(true);
    const ok = await v.venTilNet(intern.signal);
    v.onVenterNet?.(false);
    return ok && !intern.signal.aborted;
  }

  async function sendDel(nr: number): Promise<void> {
    const start = (nr - 1) * VIDEO_DEL_BYTES;
    const data = v.fil.slice(start, start + delStoerrelse(ialt, nr));
    let fejlede = 0;
    let forny = false;
    for (;;) {
      if (intern.signal.aborted) return;
      const url = await hentUrl(nr, forny);
      forny = false;
      let udfald: DelUdfald;
      if (!url) {
        udfald = 'fejl';
      } else {
        udfald = await v.send(
          url,
          data,
          (b) => {
            sendt.set(nr, b);
            meld();
          },
          intern.signal,
        );
      }
      if (udfald === 'ok') {
        sendt.set(nr, data.size);
        meld();
        return;
      }
      if (udfald === 'afbrudt' || intern.signal.aborted) return;
      sendt.set(nr, 0);
      meld();
      genforsoeg++;
      if (udfald === 'udloebet') {
        forny = true;
        urls.delete(nr);
      }
      // Offline: vent på nettet, tæller ikke som et forsøg.
      if (!erOnline()) {
        if (!(await ventPaaNet())) return;
        continue;
      }
      fejlede++;
      if (fejlede >= maks) {
        opgivet = `bid ${nr} fejlede ${fejlede} gange (${udfald})`;
        intern.abort();
        return;
      }
      await vent(Math.min(1000 * 2 ** (fejlede - 1), 15000), intern.signal);
      if (!erOnline() && !(await ventPaaNet())) return;
    }
  }

  async function arbejder(): Promise<void> {
    for (;;) {
      if (intern.signal.aborted) return;
      const nr = koe.shift();
      if (nr === undefined) return;
      await sendDel(nr);
    }
  }

  const antal = Math.max(1, Math.min(v.samtidige ?? VIDEO_SAMTIDIGE_DELE, n));
  await Promise.all(Array.from({ length: antal }, () => arbejder()));
  v.signal.removeEventListener('abort', stop);

  if (v.signal.aborted) return { ok: false, genforsoeg, udfald: 'afbrudt' };
  if (opgivet) return { ok: false, genforsoeg, udfald: opgivet };
  if (intern.signal.aborted) return { ok: false, genforsoeg, udfald: 'afbrudt' };
  return { ok: true, genforsoeg, udfald: 'ok' };
}

// Browserens afsender: XHR (giver fremdrift under upload). Går der 30 sek.
// uden fremdrift, opgives forsøget (net "hænger" typisk på mobil), og bidden
// sendes igen.
export function xhrSender(stilstandMs = 30000): DelSender {
  return (url, data, onFremdrift, signal) =>
    new Promise<DelUdfald>((resolve) => {
      if (signal.aborted) return resolve('afbrudt');
      const xhr = new XMLHttpRequest();
      let faerdig = false;
      let hang = false;
      let vagt: ReturnType<typeof setTimeout> | undefined;
      const slut = (u: DelUdfald) => {
        if (faerdig) return;
        faerdig = true;
        if (vagt) clearTimeout(vagt);
        signal.removeEventListener('abort', afbryd);
        resolve(u);
      };
      const nyVagt = () => {
        if (vagt) clearTimeout(vagt);
        vagt = setTimeout(() => {
          hang = true;
          xhr.abort();
        }, stilstandMs);
      };
      const afbryd = () => xhr.abort();
      signal.addEventListener('abort', afbryd);
      xhr.open('PUT', url);
      xhr.upload.onprogress = (e) => {
        nyVagt();
        onFremdrift(e.loaded);
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) slut('ok');
        else if (xhr.status === 403) slut('udloebet');
        else slut('fejl');
      };
      xhr.onerror = () => slut('fejl');
      xhr.ontimeout = () => slut('fejl');
      xhr.onabort = () => slut(hang && !signal.aborted ? 'fejl' : 'afbrudt');
      nyVagt();
      xhr.send(data);
    });
}

// Browser: vent på 'online'-eventet (eller at siden afbrydes).
export function ventTilOnline(signal: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || navigator.onLine) return resolve(true);
    const ok = () => {
      ryd();
      resolve(true);
    };
    const nej = () => {
      ryd();
      resolve(false);
    };
    // Sikkerhedsnet: nogle telefoner sender ikke 'online' - kig igen hvert 5. sek.
    const t = setInterval(() => {
      if (navigator.onLine) ok();
    }, 5000);
    const ryd = () => {
      clearInterval(t);
      window.removeEventListener('online', ok);
      signal.removeEventListener('abort', nej);
    };
    window.addEventListener('online', ok);
    signal.addEventListener('abort', nej);
  });
}
