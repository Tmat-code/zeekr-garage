import { supabaseServer } from '@/lib/supabase/server';
import { sammenlignNoegle } from '@/lib/ota-version';
import { bygOtaSvarLister, type OtaSvarLister, type OtaSvarRaekke } from '@/lib/ota-svar-lister';
import type { GarageBil } from '@/lib/types';

// P63: data til "Stadig der / Rettet for mig" på en melding.
// Alt hentes live (tallene er små og ændrer sig, når nogen svarer) - ikke fra
// meldinger-cachen. Mangler migrationen, giver alt null/tomt, så siden ser ud
// som før (ingen boks).

export type OtaVersionValg = { noegle: string; visning: string };

export type OtaSvarModel = {
  modelId: string;
  modelNavn: string;
  // OTA'er lagt ind for modellen, nyeste først.
  versioner: OtaVersionValg[];
};

export type OtaSvarTal = {
  modelId: string;
  noegle: string;
  visning: string;
  stadig: number;
  rettet: number;
  lagtInd: boolean;
};

export type OtaMitSvar = { modelId: string; noegle: string; visning: string; svar: 'stadig' | 'rettet' };

export type OtaSvarKontekst = {
  // Modeller hvor spørgsmålet er aktivt (fejl, åben, OTA nyere end meldingen).
  aktiveModeller: OtaSvarModel[];
  // Af dem: dem jeg ejer en bil af (= kan svare).
  mineModelIds: string[];
  tal: OtaSvarTal[];
  mine: OtaMitSvar[];
  // Navne på alle meldingens modeller (til tallene, også når spørgsmålet er lukket).
  modelNavne: Record<string, string>;
};

export async function hentOtaSvarKontekst(
  issue: { id: string; type: string; models: { id: string; name: string }[] },
  userCars: GarageBil[],
  loggetInd: boolean,
): Promise<OtaSvarKontekst | null> {
  if (issue.type !== 'fejl' || issue.models.length === 0) return null;
  const sb = supabaseServer();
  const modelIds = issue.models.map((m) => m.id);

  const [aktivSvar, otaSvar, talSvar, mineSvar] = await Promise.all([
    Promise.all(
      modelIds.map((mid) =>
        sb.rpc('ota_spoergsmaal_aktivt', { p_issue_id: issue.id, p_model_id: mid }),
      ),
    ),
    sb
      .from('software_updates')
      .select('version, version_noegle, released_at, software_update_models!inner ( model_id )')
      .in('software_update_models.model_id', modelIds),
    sb.rpc('ota_svar_tal', { p_issue_id: issue.id }),
    loggetInd
      ? sb
          .from('issue_ota_svar')
          .select('model_id, version_noegle, version_visning, svar')
          .eq('issue_id', issue.id)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (aktivSvar.some((r) => r.error) || otaSvar.error || talSvar.error) return null;

  const versionerPr = new Map<string, { noegle: string; visning: string; dato: string }[]>();
  for (const r of (otaSvar.data ?? []) as any[]) {
    if (!r.version_noegle) continue; // gammelt opslag der ikke følger reglen
    for (const sm of (r.software_update_models ?? []) as any[]) {
      const liste = versionerPr.get(sm.model_id) ?? [];
      if (!liste.some((v) => v.noegle === r.version_noegle)) {
        liste.push({ noegle: r.version_noegle, visning: r.version, dato: r.released_at });
      }
      versionerPr.set(sm.model_id, liste);
    }
  }

  const aktiveModeller: OtaSvarModel[] = issue.models
    .filter((_, i) => aktivSvar[i].data === true)
    .map((m) => ({
      modelId: m.id,
      modelNavn: m.name,
      versioner: (versionerPr.get(m.id) ?? [])
        .sort((a, b) => (a.dato !== b.dato ? (a.dato < b.dato ? 1 : -1) : sammenlignNoegle(a.noegle, b.noegle)))
        .map(({ noegle, visning }) => ({ noegle, visning })),
    }));

  const mineBilModeller = new Set(userCars.map((c) => c.modelId));
  const mineModelIds = aktiveModeller.map((m) => m.modelId).filter((id) => mineBilModeller.has(id));

  const tal: OtaSvarTal[] = ((talSvar.data ?? []) as any[])
    .map((r) => ({
      modelId: r.model_id,
      noegle: r.version_noegle,
      visning: r.version_visning,
      stadig: r.stadig,
      rettet: r.rettet,
      lagtInd: r.lagt_ind,
    }))
    .sort((a, b) => sammenlignNoegle(a.noegle, b.noegle));

  const mine: OtaMitSvar[] = ((mineSvar.data ?? []) as any[]).map((r) => ({
    modelId: r.model_id,
    noegle: r.version_noegle,
    visning: r.version_visning,
    svar: r.svar,
  }));

  if (aktiveModeller.length === 0 && tal.length === 0) return null;
  const modelNavne = Object.fromEntries(issue.models.map((m) => [m.id, m.name]));
  return { aktiveModeller, mineModelIds, tal, mine, modelNavne };
}

// Værkstedet: de tre lister. Tom ved fejl (fx migration ikke kørt).
export async function hentOtaSvarLister(): Promise<OtaSvarLister> {
  const sb = supabaseServer();
  const { data, error } = await sb.rpc('ota_svar_oversigt');
  if (error || !data) return { mangeRettet: [], stadigDer: [], ikkeLagtInd: [] };
  const raekker: OtaSvarRaekke[] = (data as any[]).map((r) => ({
    issueId: r.issue_id,
    titel: r.titel,
    modelId: r.model_id,
    modelNavn: r.model_navn,
    noegle: r.version_noegle,
    visning: r.version_visning,
    stadig: r.stadig,
    rettet: r.rettet,
    lagtInd: r.lagt_ind,
  }));
  return bygOtaSvarLister(raekker);
}
