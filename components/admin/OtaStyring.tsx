'use client';

import { useState, useTransition } from 'react';
import type { SoftwareUpdate } from '@/lib/types';
import { opretOta, retOta, sletOta, type OtaInput } from '@/app/admin/ota-actions';
import { tolkVersion } from '@/lib/ota-version';
import type { OtaUkendtVersion } from '@/lib/ota-svar-lister';
import type { OtaKobling } from '@/lib/ota-kobling';
import OtaKoblingPanel from '@/components/admin/OtaKoblingPanel';

type ModelOpt = { id: string; slug: string; name: string };

function useKoer() {
  const [pending, start] = useTransition();
  const [fejl, setFejl] = useState<string | null>(null);
  const koer = (fn: () => Promise<void | { fejl: string } | { id: string }>) => {
    setFejl(null);
    start(async () => {
      try {
        const r = await fn();
        if (r && 'fejl' in r) setFejl(r.fejl);
      } catch (e: any) {
        setFejl(e?.message ?? 'Noget gik galt.');
      }
    });
  };
  return { pending, fejl, koer };
}

function kort(navn: string): string {
  return navn.replace(/^Zeekr\s+/i, '');
}

// Changelog -> punkter (lokal, saa vi ikke traekker server-lib ind i klienten).
function splitPunkter(tekst: string): string[] {
  return tekst
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}

// Dagens dato i Europe/Copenhagen som 'YYYY-MM-DD' (sv-SE giver ISO-format).
function iDag(): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Copenhagen' }).format(new Date());
}

function datoKort(iso: string): string {
  try {
    return new Date(iso + 'T12:00:00').toLocaleDateString('da-DK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'Europe/Copenhagen',
    });
  } catch {
    return iso;
  }
}

// Multi-vælger: klik en model til/fra. Mindst én skal vælges.
function ModelVaelger({
  modeller,
  valgte,
  setValgte,
}: {
  modeller: ModelOpt[];
  valgte: string[];
  setValgte: (v: string[]) => void;
}) {
  const toggle = (id: string) =>
    setValgte(valgte.includes(id) ? valgte.filter((x) => x !== id) : [...valgte, id]);
  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {modeller.map((m) => {
          const aktiv = valgte.includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => toggle(m.id)}
              className={
                aktiv
                  ? 'rounded-full bg-kobber-600 px-2.5 py-1 text-xs font-medium text-white'
                  : 'rounded-full border border-grafit-200 bg-white px-2.5 py-1 text-xs text-grafit-600 hover:border-grafit-300'
              }
            >
              {kort(m.name)}
            </button>
          );
        })}
      </div>
      <p className="mt-1 text-xs text-grafit-400">
        {valgte.length === 0 ? 'Vælg mindst én model' : `${valgte.length} valgt`}
      </p>
    </div>
  );
}

function idFraSlugs(u: SoftwareUpdate, modeller: ModelOpt[]): string[] {
  return u.modeller
    .map((m) => modeller.find((x) => x.slug === m.slug)?.id)
    .filter((x): x is string => !!x);
}

// Delt formular til opret + ret. onGem faar den samlede input; onAnnuller lukker.
function OtaForm({
  modeller,
  start,
  gemLabel,
  onGem,
  onAnnuller,
  ejerVersioner = [],
  tomOk = false,
}: {
  modeller: ModelOpt[];
  start: { version: string; releasedAt: string; changelog: string; note: string; modelIds: string[] };
  gemLabel: string;
  onGem: (input: OtaInput) => Promise<void | { fejl: string }>;
  onAnnuller?: () => void;
  // P63: versioner ejerne har skrevet, som ikke er lagt ind endnu
  ejerVersioner?: OtaUkendtVersion[];
  // P86/P94b: ved Ret må ændringslisten være tom (ældre versioner står kun
  // med navn + dato). En NY OTA skal stadig have en ændringsliste.
  tomOk?: boolean;
}) {
  const { pending, fejl, koer } = useKoer();
  const [version, setVersion] = useState(start.version);
  const [releasedAt, setReleasedAt] = useState(start.releasedAt);
  const [changelog, setChangelog] = useState(start.changelog);
  const [note, setNote] = useState(start.note);
  const [valgte, setValgte] = useState<string[]>(start.modelIds);

  const punkter = splitPunkter(changelog);
  // P63: versionen skal følge den faste regel; vis hvordan den gemmes.
  const tolket = tolkVersion(version);
  const kanGemme = !!tolket && (tomOk || punkter.length > 0) && valgte.length > 0 && !!releasedAt;
  const ejerSvar = tolket
    ? ejerVersioner.filter((u) => u.noegle === tolket.noegle && valgte.includes(u.modelId))
    : [];

  return (
    <div className={`space-y-3 ${pending ? 'opacity-60' : ''}`}>
      <div>
        <label className="mb-1 block text-xs font-medium text-grafit-500">Model(ler)</label>
        <ModelVaelger modeller={modeller} valgte={valgte} setValgte={setValgte} />
      </div>
      <div className="flex flex-wrap gap-3">
        <div className="flex-1 min-w-[12rem]">
          <label className="mb-1 block text-xs font-medium text-grafit-500">Version</label>
          <input
            className="input"
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            placeholder="fx OS 3.0.5"
          />
          <p className="mt-1 text-xs text-grafit-500">
            {tolket ? (
              <>Gemmes som: <span className="font-mono font-semibold text-grafit-800">{tolket.visning}</span></>
            ) : version.trim() ? (
              <span className="text-kobber-700">Skriv fx OS 3.0.5, OS 2.2a eller OTA 5 (tal med punktum).</span>
            ) : (
              'Fx OS 3.0.5, OS 2.2a eller OTA 5.'
            )}
          </p>
          {ejerSvar.map((u) => (
            <p key={u.modelId} className="mt-0.5 text-xs text-kobber-700">
              {kort(u.modelNavn)}: {u.svar} svar fra ejere på {u.visning} kommer med automatisk.
            </p>
          ))}
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-grafit-500">Dato</label>
          <input
            type="date"
            className="input !w-auto"
            value={releasedAt}
            onChange={(e) => setReleasedAt(e.target.value)}
          />
        </div>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-grafit-500">
          Changelog - én linje = ét punkt
        </label>
        <textarea
          className="input min-h-[8rem] font-mono text-sm"
          value={changelog}
          onChange={(e) => setChangelog(e.target.value)}
          placeholder={'Indsæt changeloggen her.\nHver linje bliver ét punkt i listen.'}
        />
        <p className="mt-1 text-xs text-grafit-400">
          {punkter.length} {punkter.length === 1 ? 'punkt' : 'punkter'} splittes automatisk.
          {tomOk && punkter.length === 0 && ' Tom er ok her - så står versionen kun med navn og dato.'}
        </p>
        {punkter.length > 0 && (
          <ul className="mt-2 list-disc space-y-0.5 rounded-lg border border-grafit-100 bg-grafit-50 p-3 pl-7 text-sm text-grafit-600">
            {punkter.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-grafit-500">Note (valgfri)</label>
        <input
          className="input"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="fx rulles ud gradvist"
        />
      </div>
      <div className="flex items-center gap-2">
        <button
          className="btn-primary !py-1.5 text-sm"
          disabled={pending || !kanGemme}
          onClick={() =>
            koer(() => onGem({ version, releasedAt, changelog, note, modelIds: valgte }))
          }
        >
          {gemLabel}
        </button>
        {onAnnuller && (
          <button className="btn-ghost !py-1.5 text-sm" onClick={onAnnuller}>
            Annullér
          </button>
        )}
        {fejl && <span className="text-sm text-kobber-700">{fejl}</span>}
      </div>
    </div>
  );
}

function NytOpslag({
  modeller,
  ejerVersioner,
  onOprettet,
}: {
  modeller: ModelOpt[];
  ejerVersioner: OtaUkendtVersion[];
  onOprettet: (id: string) => void; // P94b: åbn "Koble til fejl" på det nye opslag
}) {
  const [aaben, setAaben] = useState(false);
  // Remount formularen ved hver aabning, saa felterne (incl. dagens dato) nulstilles.
  const [n, setN] = useState(0);

  if (!aaben) {
    return (
      <button className="btn-primary text-sm" onClick={() => { setN((x) => x + 1); setAaben(true); }}>
        + Nyt OTA-opslag
      </button>
    );
  }
  return (
    <div className="rounded-xl border border-dashed border-grafit-300 bg-grafit-50 p-4">
      <OtaForm
        key={n}
        modeller={modeller}
        start={{ version: '', releasedAt: iDag(), changelog: '', note: '', modelIds: [] }}
        gemLabel="Opret"
        ejerVersioner={ejerVersioner}
        onGem={async (input) => {
          const r = await opretOta(input);
          if ('fejl' in r) return r;
          setAaben(false);
          onOprettet(r.id);
        }}
        onAnnuller={() => setAaben(false)}
      />
    </div>
  );
}

function OtaRaekke({
  u,
  modeller,
  ejerVersioner,
  koblinger,
  startKobling = false,
}: {
  u: SoftwareUpdate;
  modeller: ModelOpt[];
  ejerVersioner: OtaUkendtVersion[];
  koblinger: OtaKobling[];
  startKobling?: boolean;
}) {
  const { pending, fejl, koer } = useKoer();
  const [redigerer, setRedigerer] = useState(false);
  const [bekraeftSlet, setBekraeftSlet] = useState(false);
  // P94b: "Koble til fejl" (åbnes også selv lige efter Opret).
  const [kobler, setKobler] = useState(startKobling);
  const modelTekst = u.modeller.map((m) => kort(m.name)).join(', ');
  const panel = (
    <OtaKoblingPanel
      updateId={u.id}
      version={u.version}
      punkter={u.punkter}
      modelTekst={modelTekst}
      koblinger={koblinger}
      redigerer={redigerer}
    />
  );

  if (redigerer) {
    return (
      <div className="rounded-xl border border-grafit-200 bg-white p-3">
        <OtaForm
          modeller={modeller}
          start={{
            version: u.version,
            releasedAt: u.releasedAt,
            changelog: u.changelog,
            note: u.note ?? '',
            modelIds: idFraSlugs(u, modeller),
          }}
          gemLabel="Gem"
          ejerVersioner={ejerVersioner}
          tomOk
          onGem={async (input) => {
            const r = await retOta(u.id, input);
            if (r) return r;
            setRedigerer(false);
          }}
          onAnnuller={() => setRedigerer(false)}
        />
        {panel}
      </div>
    );
  }

  return (
    <div className={`rounded-xl border border-grafit-200 bg-white p-3 ${pending ? 'opacity-60' : ''}`}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-grafit-900">{u.version}</span>
            <span className="text-xs text-grafit-400">{datoKort(u.releasedAt)}</span>
            {u.modeller.map((m) => (
              <span
                key={m.slug}
                className="shrink-0 rounded-full bg-kobber-100 px-2 py-0.5 text-xs font-medium text-kobber-800"
              >
                {kort(m.name)}
              </span>
            ))}
          </div>
          <div className="mt-1 text-xs text-grafit-400">
            {u.punkter.length} {u.punkter.length === 1 ? 'punkt' : 'punkter'}
            {u.note ? ` · ${u.note}` : ''}
          </div>
          {u.punkter.length > 0 && (
            <button
              type="button"
              aria-expanded={kobler}
              onClick={() => setKobler((x) => !x)}
              className="mt-1 text-sm font-medium text-kobber-700 hover:text-kobber-800"
            >
              🔗 {kobler ? 'Skjul koblede fejl' : 'Koble til fejl'}
              {koblinger.length > 0 && ` (${koblinger.length} koblet)`}
            </button>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            className="rounded px-2 py-1 text-xs text-grafit-500 hover:text-kobber-700"
            onClick={() => setRedigerer(true)}
          >
            ✏️
          </button>
          {bekraeftSlet ? (
            <>
              <button
                className="rounded bg-kobber-600 px-2 py-1 text-xs font-semibold text-white"
                disabled={pending}
                onClick={() => koer(() => sletOta(u.id))}
              >
                Slet?
              </button>
              <button className="px-1 text-xs text-grafit-400" onClick={() => setBekraeftSlet(false)}>
                ✕
              </button>
            </>
          ) : (
            <button
              className="rounded px-2 py-1 text-xs text-grafit-400 hover:text-kobber-700"
              onClick={() => setBekraeftSlet(true)}
            >
              🗑
            </button>
          )}
        </div>
      </div>
      {fejl && <p className="mt-2 text-xs text-kobber-700">{fejl}</p>}
      {kobler && panel}
    </div>
  );
}

export default function OtaStyring({
  opdateringer,
  modeller,
  ejerVersioner = [],
  koblinger = {},
}: {
  opdateringer: SoftwareUpdate[];
  modeller: ModelOpt[];
  ejerVersioner?: OtaUkendtVersion[];
  koblinger?: Record<string, OtaKobling[]>;
}) {
  const [nyId, setNyId] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      {ejerVersioner.length > 0 && (
        <div className="rounded-xl border border-kobber-300 bg-kobber-50 p-3 text-sm text-kobber-900">
          <span className="font-semibold">Ejere har meldt versioner, der ikke står her endnu:</span>{' '}
          {ejerVersioner.map((u) => `${kort(u.modelNavn)} ${u.visning} (${u.svar} svar)`).join(', ')}
        </div>
      )}
      <NytOpslag modeller={modeller} ejerVersioner={ejerVersioner} onOprettet={setNyId} />
      {opdateringer.length === 0 ? (
        <p className="rounded-xl border border-dashed border-grafit-200 bg-grafit-50 p-4 text-sm text-grafit-400">
          Ingen OTA-opslag endnu. Opret det første ovenfor.
        </p>
      ) : (
        <div className="space-y-2">
          {opdateringer.map((u) => (
            <OtaRaekke
              key={u.id}
              u={u}
              modeller={modeller}
              ejerVersioner={ejerVersioner}
              koblinger={koblinger[u.id] ?? []}
              startKobling={u.id === nyId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
