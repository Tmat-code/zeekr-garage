'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { SEVERITIES, ISSUE_CATEGORY_SLUGS, type Severity, type IssueType } from '@/lib/config';
import { useOrdbog, useSprog } from '@/lib/i18n/klient';
import { efterMeldingOprettet } from '@/app/meld/actions';
import { MELD_BUCKET, MELD_MAKS_BILLEDER, meldBilledeUrl } from '@/lib/billeder';
import BilledeUpload from '@/components/forum/BilledeUpload';
import type { MeldVersion, Model } from '@/lib/types';
import { tolkVersion } from '@/lib/ota-version';
import { otaDato } from '@/lib/i18n/format';
import { kortModelNavn as kortNavn, samletVersion } from '@/lib/meld-version';

// P86: "Min version står ikke her" i dropdownen.
const SELV = '__selv';

export default function MeldForm({
  models,
  versioner = {},
  type = 'fejl',
  initialTitle = '',
  initialBody = '',
  fraForum,
  onBack,
}: {
  models: Model[];
  versioner?: Record<string, MeldVersion[]>; // P86: pr. model-id, nyeste først
  type?: IssueType;
  initialTitle?: string;
  initialBody?: string;
  fraForum?: string;
  onBack?: () => void;
}) {
  const router = useRouter();
  const t = useOrdbog();
  const sprog = useSprog();
  const m = t.meld;
  const o = t.otaSvar;
  const erOenske = type === 'oenske';
  const [titel, setTitel] = useState(initialTitle);
  const [beskrivelse, setBeskrivelse] = useState(initialBody);
  const [kategori, setKategori] = useState('');
  // P86: version pr. valgt model. valg = værdien i dropdownen ('' = intet
  // valgt, SELV = "står ikke her"); selv = det ejeren har skrevet.
  const [valg, setValg] = useState<Record<string, string>>({});
  const [selv, setSelv] = useState<Record<string, string>>({});
  const [phoneModel, setPhoneModel] = useState('');
  const [phoneOs, setPhoneOs] = useState('');
  const [severity, setSeverity] = useState<Severity>('middel');
  const [valgte, setValgte] = useState<string[]>([]);
  const [billeder, setBilleder] = useState<string[]>([]);
  const [fejl, setFejl] = useState('');
  const [busy, setBusy] = useState(false);

  function toggleModel(id: string) {
    setValgte((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
  }

  // Det der gemmes for en model: listens version, den skrevne (efter P63-
  // reglen) eller null. ugyldig = der er skrevet noget, som ikke er en version.
  function versionFor(id: string): { visning: string | null; ugyldig: boolean } {
    const liste = versioner[id] ?? [];
    const v = liste.length ? valg[id] ?? '' : SELV;
    if (v && v !== SELV) return { visning: v, ugyldig: false };
    if (v !== SELV) return { visning: null, ugyldig: false };
    const raa = (selv[id] ?? '').trim();
    if (!raa) return { visning: null, ugyldig: false };
    const tolket = tolkVersion(raa);
    return tolket ? { visning: tolket.visning, ugyldig: false } : { visning: null, ugyldig: true };
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFejl('');
    if (titel.trim().length < 5) return setFejl(m.fejlTitel(erOenske));
    if (beskrivelse.trim().length < 10) return setFejl(m.fejlBeskriv(erOenske));
    if (valgte.length === 0) return setFejl(m.fejlModel(erOenske));
    if (!kategori) return setFejl(m.fejlKategori);
    const valgteModeller = models.filter((mo) => valgte.includes(mo.id));
    const pr = valgteModeller.map((mo) => ({ mo, ...versionFor(mo.id) }));
    const ugyldig = pr.find((x) => x.ugyldig);
    if (ugyldig) return setFejl(m.fejlSoftwareUgyldig(kortNavn(ugyldig.mo.name)));
    if (!erOenske && pr.some((x) => !x.visning)) return setFejl(m.fejlSoftware);
    // Én model: "OS 3.0.4" som hidtil. Flere: "7GT OS 3.0.4 · 7X OS 2.3".
    const samlet = samletVersion(pr.map((x) => ({ navn: x.mo.name, visning: x.visning })));

    setBusy(true);
    try {
      const sb = supabaseBrowser();
      const {
        data: { user },
      } = await sb.auth.getUser();
      if (!user) {
        router.push('/login?naeste=/meld');
        return;
      }
      const { data: issue, error: e1 } = await sb
        .from('issues')
        .insert({
          type,
          title: titel.trim(),
          description: beskrivelse.trim(),
          category: kategori.trim() || null,
          software_version: samlet,
          phone_model: phoneModel.trim() || null,
          phone_os: phoneOs.trim() || null,
          severity,
          created_by: user.id,
        })
        .select('id')
        .single();
      if (e1 || !issue) throw e1 ?? new Error('insert');

      const { error: e2 } = await sb
        .from('issue_models')
        .insert(
          pr.map((x) => ({ issue_id: issue.id, model_id: x.mo.id, software_version: x.visning })),
        );
      if (e2) throw e2;

      // Kobl vedhæftede billeder (foto-bevis) til meldingen. Kun paths i egen
      // mappe (<user_id>/...) - RLS tjekker også ejerskab. Best-effort: en fejl
      // her må ikke tabe selve meldingen (billederne ryddes evt. senere, P9).
      const rene = billeder
        .filter((p) => typeof p === 'string' && p.startsWith(`${user.id}/`))
        .slice(0, MELD_MAKS_BILLEDER);
      if (rene.length > 0) {
        await sb
          .from('issue_images')
          .insert(rene.map((path, i) => ({ issue_id: issue.id, path, display_order: i })));
      }

      // U3b: forfin kildesproget (LibreTranslate ved usikker heuristik) og læg
      // titlen i baggrunds-oversættelsen. Best-effort - må aldrig tabe meldingen.
      try {
        await efterMeldingOprettet(issue.id);
      } catch {
        /* ignoreres */
      }

      // P44: land på den nye melding (før: forsiden uden kvittering, så man
      // ikke kunne se, at meldingen var kommet ind, eller finde den igen).
      router.push(`/melding/${issue.id}`);
      router.refresh();
    } catch {
      setFejl(t.faellesFejl.nogetGikGalt);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="kort mt-6 flex flex-col gap-5 p-6">
      {fraForum && (
        <div className="rounded-xl border border-kobber-200 bg-kobber-50 px-4 py-3 text-sm text-grafit-700">
          {m.fraForum(erOenske)}{' '}
          <a href={fraForum} className="font-medium text-kobber-700 hover:underline">
            {m.aabnTraaden}
          </a>
        </div>
      )}
      <div>
        <label htmlFor="titel" className="label">{m.titelLabel}</label>
        <input
          id="titel"
          value={titel}
          onChange={(e) => setTitel(e.target.value)}
          placeholder={erOenske ? m.titelPhOenske : m.titelPhFejl}
          className="input"
        />
      </div>

      <div>
        <label htmlFor="besk" className="label">{m.beskrivelse}</label>
        <textarea
          id="besk"
          value={beskrivelse}
          onChange={(e) => setBeskrivelse(e.target.value)}
          rows={4}
          placeholder={erOenske ? m.beskrPhOenske : m.beskrPhFejl}
          className="input"
        />
        <p className="mt-1.5 text-xs text-grafit-400">{m.sprogNote}</p>
      </div>

      <div>
        <label className="label">
          {m.billeder}{' '}
          <span className="font-normal text-grafit-400">{t.faellesFejl.valgfrit}</span>
        </label>
        <p className="mb-2 text-xs text-grafit-500">
          {erOenske ? m.billedHjaelpOenske : m.billedHjaelpFejl}
        </p>
        <BilledeUpload bucket={MELD_BUCKET} urlFor={meldBilledeUrl} maksAntal={MELD_MAKS_BILLEDER} onChange={setBilleder} disabled={busy} />
      </div>

      <div>
        <span className="label">{m.modeller(erOenske)}</span>
        <div className="flex flex-wrap gap-2">
          {models.map((mo) => {
            const valgt = valgte.includes(mo.id);
            return (
              <button
                type="button"
                key={mo.id}
                onClick={() => toggleModel(mo.id)}
                className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                  valgt
                    ? 'border-kobber-500 bg-kobber-50 text-kobber-700'
                    : 'border-grafit-300 bg-white text-grafit-700 hover:border-kobber-400'
                }`}
              >
                {mo.name}
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-xs text-grafit-400">
          {m.modellerHjaelp}
        </p>
      </div>

      {/* P86: softwareversion pr. valgt model (dropdown fra OTA-siden) */}
      <div>
        <span className="label">
          {m.software}{' '}
          {erOenske ? (
            <span className="font-normal text-grafit-400">{t.faellesFejl.valgfri}</span>
          ) : (
            <span className="font-normal text-kobber-700">{m.softwarePaakraevet}</span>
          )}
        </span>
        {valgte.length === 0 ? (
          <p className="rounded-lg border border-grafit-200 bg-grafit-50 px-4 py-2.5 text-sm text-grafit-500">
            {m.softwareVaelgModelFoerst}
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {models
              .filter((mo) => valgte.includes(mo.id))
              .map((mo) => {
                const liste = versioner[mo.id] ?? [];
                const navn = kortNavn(mo.name);
                const v = liste.length ? valg[mo.id] ?? '' : SELV;
                const raa = selv[mo.id] ?? '';
                const tolket = raa.trim() ? tolkVersion(raa) : null;
                const id = `sw-${mo.id}`;
                return (
                  <div key={mo.id} className="rounded-xl border border-grafit-200 p-3 sm:flex sm:items-start sm:gap-3">
                    <label htmlFor={id} className="mb-1.5 block w-full shrink-0 text-sm font-semibold text-grafit-800 sm:mb-0 sm:w-28 sm:pt-2.5">
                      {navn}
                    </label>
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      {liste.length > 0 ? (
                        <select
                          id={id}
                          value={v}
                          onChange={(e) => setValg((x) => ({ ...x, [mo.id]: e.target.value }))}
                          aria-required={!erOenske}
                          aria-describedby="sw-hjaelp"
                          className="input pl-3 pr-8"
                        >
                          <option value="">{m.softwareVaelg}</option>
                          {liste.map((ver) => (
                            <option key={ver.noegle} value={ver.visning}>
                              {ver.visning}
                            </option>
                          ))}
                          <option value={SELV}>{o.ikkeHer}</option>
                        </select>
                      ) : (
                        <p className="text-sm text-grafit-500">{m.softwareIngenListe(navn)}</p>
                      )}
                      {(() => {
                        // P88: datoen står under feltet (ikke i listen, hvor
                        // iPhone brød "OS 2.2a · 22. aug. 2026" over to linjer).
                        const valgt = v && v !== SELV ? liste.find((ver) => ver.visning === v) : undefined;
                        return valgt ? (
                          <p className="text-xs text-grafit-500">
                            {m.softwareUdgivet(otaDato(valgt.dato, valgt.praecision, sprog))}
                          </p>
                        ) : null;
                      })()}
                      {v === SELV && (
                        <>
                          <input
                            id={liste.length ? `${id}-selv` : id}
                            aria-label={liste.length ? `${navn}: ${o.skrivVersion}` : undefined}
                            value={raa}
                            onChange={(e) => setSelv((x) => ({ ...x, [mo.id]: e.target.value }))}
                            placeholder={o.versionPh}
                            maxLength={40}
                            className="input font-mono"
                          />
                          <p
                            className={`text-xs ${tolket ? 'font-semibold text-grafit-800' : raa.trim() ? 'text-kobber-700' : 'text-grafit-500'}`}
                            aria-live="polite"
                          >
                            {tolket ? o.gemmesSom(tolket.visning) : o.formatHjaelp}
                          </p>
                          {liste.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setValg((x) => ({ ...x, [mo.id]: '' }))}
                              className="self-start text-xs font-medium text-kobber-700 hover:underline"
                            >
                              {o.tilListen}
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        )}
        <p id="sw-hjaelp" className="mt-1.5 text-xs text-grafit-400">
          {m.softwareHjaelp} {m.softwareListeNote}
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="kat" className="label">{m.kategori}</label>
          <select
            id="kat"
            value={kategori}
            onChange={(e) => setKategori(e.target.value)}
            className="input"
          >
            <option value="">{m.vaelgKategori}</option>
            {ISSUE_CATEGORY_SLUGS.map((slug) => (
              <option key={slug} value={slug}>
                {t.config.kategori[slug]}
              </option>
            ))}
          </select>
        </div>
        {!erOenske && (
          <div>
            <label htmlFor="sev" className="label">{m.alvor}</label>
            <select
              id="sev"
              value={severity}
              onChange={(e) => setSeverity(e.target.value as Severity)}
              className="input"
            >
              {SEVERITIES.map((sv) => (
                <option key={sv} value={sv}>{t.config.alvor[sv]}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Telefon - kun relevant for fejl (CarPlay / Android Auto / app) */}
      {!erOenske && (
        <div className="rounded-xl border border-dashed border-grafit-300 p-4">
          <p className="text-sm font-semibold text-grafit-700">
            {m.telefon} <span className="font-normal text-grafit-400">{m.telefonValgfrit}</span>
          </p>
          <p className="mt-0.5 text-xs text-grafit-500">{m.telefonHjaelp}</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pm" className="label">{m.telefonModel}</label>
              <input
                id="pm"
                value={phoneModel}
                onChange={(e) => setPhoneModel(e.target.value)}
                placeholder={m.telefonModelPh}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="pos" className="label">{m.telefonOs}</label>
              <input
                id="pos"
                value={phoneOs}
                onChange={(e) => setPhoneOs(e.target.value)}
                placeholder={m.telefonOsPh}
                className="input"
              />
            </div>
          </div>
        </div>
      )}

      {fejl && <p className="text-sm font-medium text-kobber-700">{fejl}</p>}

      <div className="flex items-center gap-2">
        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? m.sender : m.submit(erOenske)}
        </button>
        {onBack ? (
          <button type="button" onClick={onBack} className="btn-ghost">
            {m.tilbageSoeg}
          </button>
        ) : (
          <button type="button" onClick={() => router.push('/')} className="btn-ghost">
            {t.faellesFejl.annuller}
          </button>
        )}
      </div>
    </form>
  );
}
