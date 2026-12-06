'use client';

import { efterProfilAendring } from '@/app/forum-cache-actions';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useOrdbog } from '@/lib/i18n/klient';
import { NAVN_MAKS as MAX, NAVN_MIN as MIN, tjekVisningsnavn } from '@/lib/visningsnavn';

type Fejl = 'navnForKort' | 'navnForLangt' | 'navnMedSnabel' | 'kunneIkkeGemme';

// P96b: udenRamme = inde i en linje i Min garages indstillingsliste (ingen egen kort-ramme).
export default function VisningsnavnForm({ initial, udenRamme = false }: { initial: string; udenRamme?: boolean }) {
  const router = useRouter();
  const g = useOrdbog().garage;
  const [navn, setNavn] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [gemt, setGemt] = useState(false);
  const [fejlN, setFejl] = useState<Fejl | null>(null);
  const fejl =
    fejlN === 'navnForKort' ? g.navnForKort(MIN) : fejlN === 'navnForLangt' ? g.navnForLangt(MAX) : fejlN ? g[fejlN] : '';

  const renset = navn.trim();
  const uaendret = renset === initial.trim();

  async function gem() {
    setFejl(null);
    setGemt(false);
    // P56: samme regler som Opret konto (intet @, 2-40 tegn).
    const nf = tjekVisningsnavn(renset);
    if (nf) return setFejl(nf === 'navnMangler' ? 'navnForKort' : nf);
    setBusy(true);
    try {
      const sb = supabaseBrowser();
      const {
        data: { user },
      } = await sb.auth.getUser();
      if (!user) throw new Error('ingen bruger'); // i18n-ok
      const { error } = await sb
        .from('profiles')
        .update({ display_name: renset })
        .eq('id', user.id);
      if (error) throw error;
      setNavn(renset);
      setGemt(true);
      await efterProfilAendring(); // P49: forum-cachen (navn/avatar/bil)
      router.refresh();
    } catch (e: any) {
      console.error('Gem visningsnavn:', e?.message ?? e);
      setFejl('kunneIkkeGemme');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={udenRamme ? 'space-y-4' : 'kort mt-6 space-y-4 p-6'}>
      <div>
        <label className="label" htmlFor="visningsnavn">
          {g.ditNavn}
        </label>
        <input
          id="visningsnavn"
          type="text"
          className="input"
          value={navn}
          maxLength={MAX}
          onChange={(e) => {
            setNavn(e.target.value);
            setGemt(false);
          }}
          placeholder={g.navnPh}
          autoComplete="off"
        />
      </div>
      <p className="text-xs text-grafit-500">{g.navnHjaelp}</p>
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={busy || uaendret} onClick={gem}>
          {busy ? g.gemmer : g.gemNavn}
        </button>
        {gemt && <span className="text-sm text-grafit-700">✓ {g.gemt}</span>}
        {fejl && <span className="text-sm text-kobber-700">{fejl}</span>}
      </div>
    </div>
  );
}
