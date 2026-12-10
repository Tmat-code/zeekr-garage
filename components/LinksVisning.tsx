'use client';

import { useMemo, useState } from 'react';
import type { LinkGruppe, LinkModel } from '@/lib/types';
import { useOrdbog } from '@/lib/i18n/klient';

// Kort model-label til chip/badge: "Zeekr 7GT" -> "7GT".
function kort(navn: string): string {
  return navn.replace(/^Zeekr\s+/i, '');
}

// P64: en raekke paa siden. Enten et almindeligt link (evt. med model-maerker),
// eller flere model-varianter af samme link samlet i een raekke med en knap pr.
// model (fx "Officiel modelside: 9X 7X 7GT X 001").
type Variant = { id: string; url: string; model: LinkModel };
type Raekke =
  | { slags: 'link'; id: string; navn: string; kilde: string | null; url: string; modeller: LinkModel[] }
  | { slags: 'varianter'; id: string; navn: string; kilde: string | null; varianter: Variant[] };

// Links i samme gruppe med samme navn + kilde, der hver har praecis een model,
// samles til een raekke. Links uden model eller med flere modeller (eet link der
// gaelder flere biler) staar alene som foer. Raekken staar, hvor det foerste af
// de samlede links stod; knapperne staar i modellernes egen raekkefoelge.
function samlRaekker(gruppe: LinkGruppe, modelOrden: Map<string, number>): Raekke[] {
  const noegle = (navn: string, kilde: string | null) => `${navn}\u0000${kilde ?? ''}`;
  const antal = new Map<string, number>();
  for (const l of gruppe.links) {
    if (l.modeller.length !== 1) continue;
    const k = noegle(l.navn, l.kilde);
    antal.set(k, (antal.get(k) ?? 0) + 1);
  }

  const raekker: Raekke[] = [];
  const samlede = new Map<string, Extract<Raekke, { slags: 'varianter' }>>();
  for (const l of gruppe.links) {
    const k = noegle(l.navn, l.kilde);
    if (l.modeller.length === 1 && (antal.get(k) ?? 0) > 1) {
      let r = samlede.get(k);
      if (!r) {
        r = { slags: 'varianter', id: l.id, navn: l.navn, kilde: l.kilde, varianter: [] };
        samlede.set(k, r);
        raekker.push(r);
      }
      r.varianter.push({ id: l.id, url: l.url, model: l.modeller[0] });
    } else {
      raekker.push({ slags: 'link', id: l.id, navn: l.navn, kilde: l.kilde, url: l.url, modeller: l.modeller });
    }
  }
  const plads = (m: LinkModel) => modelOrden.get(m.slug) ?? 999;
  for (const r of samlede.values()) r.varianter.sort((a, b) => plads(a.model) - plads(b.model));
  return raekker;
}

export default function LinksVisning({
  grupper,
  modeller,
}: {
  grupper: LinkGruppe[];
  modeller: { slug: string; name: string }[];
}) {
  // Hvilke modeller optraeder reelt paa et link? Filteret vises kun, naar mindst
  // to modeller er repraesenteret (ellers er der intet at filtrere paa).
  const brugte = new Set<string>();
  for (const g of grupper) for (const l of g.links) for (const m of l.modeller) brugte.add(m.slug);
  const chipModeller = modeller.filter((m) => brugte.has(m.slug));
  const visFilter = chipModeller.length >= 2;

  const samlet = useMemo(() => {
    const orden = new Map(modeller.map((m, i) => [m.slug, i]));
    return grupper.map((g) => ({ gruppe: g, raekker: samlRaekker(g, orden) }));
  }, [grupper, modeller]);

  const t = useOrdbog();
  const [valgt, setValgt] = useState<string | null>(null); // null = Alle
  // P64: foldbare grupper. Fra start er kun den foerste gruppe aaben; vaelges en
  // model, foldes alle ud (saa man ser alt for sin bil); "Alle" nulstiller.
  const foersteId = samlet[0]?.gruppe.id;
  const [aabne, setAabne] = useState<Set<string>>(() => new Set(foersteId ? [foersteId] : []));

  const vaelg = (slug: string | null) => {
    setValgt(slug);
    setAabne(new Set(slug ? samlet.map((s) => s.gruppe.id) : foersteId ? [foersteId] : []));
  };
  const skift = (id: string) =>
    setAabne((foer) => {
      const ny = new Set(foer);
      if (ny.has(id)) ny.delete(id);
      else ny.add(id);
      return ny;
    });

  // En raekke vises, hvis intet er valgt, den er utagget ("gaelder alle"), eller
  // den valgte model er blandt dens modeller. Varianter viser kun den valgte.
  const filtrer = (r: Raekke): Raekke | null => {
    if (valgt === null) return r;
    if (r.slags === 'link') {
      return r.modeller.length === 0 || r.modeller.some((m) => m.slug === valgt) ? r : null;
    }
    const v = r.varianter.filter((x) => x.model.slug === valgt);
    return v.length > 0 ? { ...r, varianter: v } : null;
  };

  const chipKlasse = (aktiv: boolean) =>
    aktiv
      ? 'rounded-full bg-kobber-600 px-3 py-1 text-sm font-medium text-white'
      : 'rounded-full border border-grafit-200 bg-flade px-3 py-1 text-sm text-grafit-600 hover:border-grafit-300';

  return (
    <div>
      {visFilter && (
        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label={t.faelles.filtrerModel}>
          <button className={chipKlasse(valgt === null)} onClick={() => vaelg(null)}>
            {t.faelles.alle}
          </button>
          {chipModeller.map((m) => (
            <button key={m.slug} className={chipKlasse(valgt === m.slug)} onClick={() => vaelg(m.slug)}>
              {kort(m.name)}
            </button>
          ))}
        </div>
      )}

      {/* P64: mindste-hoejde, saa footeren ligger under skaermkanten og ikke hopper op og ned, naar grupperne foldes. */}
      <div className="mt-6 flex min-h-[75vh] flex-col gap-2.5">
        {samlet.map(({ gruppe, raekker }) => {
          const synlige = raekker.map(filtrer).filter((r): r is Raekke => r !== null);
          if (synlige.length === 0) return null;
          const aaben = aabne.has(gruppe.id);
          const panelId = `links-${gruppe.id}`;
          return (
            <section key={gruppe.id} className="overflow-hidden rounded-xl border border-grafit-200 bg-flade">
              <h2>
                <button
                  type="button"
                  onClick={() => skift(gruppe.id)}
                  aria-expanded={aaben}
                  aria-controls={panelId}
                  className="flex min-h-[56px] w-full items-center justify-between gap-3 bg-grafit-50 px-5 py-3 text-left hover:bg-grafit-100"
                >
                  <span className="font-display text-base font-bold text-grafit-900">{gruppe.titel}</span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="text-sm font-normal text-grafit-500">{t.links.antal(synlige.length)}</span>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.25"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={`h-5 w-5 text-kobber-600 transition-transform ${aaben ? 'rotate-180' : ''}`}
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </span>
                </button>
              </h2>
              {aaben && (
                <div id={panelId}>
                  {synlige.map((r) =>
                    r.slags === 'link' ? (
                      <a
                        key={r.id}
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-3 border-t border-grafit-100 px-5 py-3 hover:bg-grafit-50"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-grafit-900">{r.navn}</span>
                            {r.modeller.map((m) => (
                              <span
                                key={m.slug}
                                className="shrink-0 rounded-full bg-kobber-100 px-2 py-0.5 text-xs font-medium text-kobber-800"
                              >
                                {kort(m.name)}
                              </span>
                            ))}
                          </div>
                          {r.kilde && <div className="text-xs text-grafit-500">{r.kilde}</div>}
                        </div>
                        <span className="text-grafit-300" aria-hidden="true">
                          ↗
                        </span>
                      </a>
                    ) : (
                      <div
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-grafit-100 px-5 py-3"
                      >
                        <div className="min-w-0 flex-[1_1_220px]">
                          <div className="font-medium text-grafit-900">{r.navn}</div>
                          {r.kilde && <div className="text-xs text-grafit-500">{r.kilde}</div>}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {r.varianter.map((v) => (
                            <a
                              key={v.id}
                              href={v.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`${r.navn} - ${v.model.name}`}
                              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-kobber-200 bg-kobber-50 px-3 text-sm font-semibold text-kobber-700 hover:border-kobber-300 hover:bg-kobber-100"
                            >
                              {kort(v.model.name)}
                              <span aria-hidden="true" className="text-kobber-500">
                                ↗
                              </span>
                            </a>
                          ))}
                        </div>
                      </div>
                    ),
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
