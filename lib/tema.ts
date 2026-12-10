// 10-12 (Torben): lys/mørk skærm.
// Valget huskes i browseren (localStorage 'zg-tema' = 'lys' | 'moerk' | 'auto').
// 'auto' (standard) følger telefonens/computerens indstilling. Nævnt på
// /privatliv under Cookies. <html data-tema="lys|moerk"> styrer farverne
// (app/globals.css).

export type TemaValg = 'auto' | 'lys' | 'moerk';
export type Tema = 'lys' | 'moerk';
const NOEGLE = 'zg-tema';

// Køres inline i <head> før første maling, så siden ikke blinker lyst.
export const TEMA_SCRIPT = `(function(){try{var v=localStorage.getItem('${NOEGLE}');var m=v==='lys'||v==='moerk'?v:(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'moerk':'lys');document.documentElement.setAttribute('data-tema',m);}catch(e){}})();`;

export function hentValg(): TemaValg {
  try {
    const v = localStorage.getItem(NOEGLE);
    return v === 'lys' || v === 'moerk' ? v : 'auto';
  } catch {
    return 'auto';
  }
}

function systemMoerk(): boolean {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
}

export function oploes(valg: TemaValg): Tema {
  return valg === 'auto' ? (systemMoerk() ? 'moerk' : 'lys') : valg;
}

export function aktivtTema(): Tema {
  return document.documentElement.getAttribute('data-tema') === 'moerk' ? 'moerk' : 'lys';
}

const lyttere = new Set<() => void>();

export function saetValg(valg: TemaValg): void {
  try {
    if (valg === 'auto') localStorage.removeItem(NOEGLE);
    else localStorage.setItem(NOEGLE, valg);
  } catch {
    /* ingen lagring - gælder så kun denne side */
  }
  document.documentElement.setAttribute('data-tema', oploes(valg));
  lyttere.forEach((f) => f());
}

// Skift i begge komponenter (topmenu + Min garage) holdes i takt.
export function lytTema(f: () => void): () => void {
  lyttere.add(f);
  let mq: MediaQueryList | null = null;
  const sys = () => {
    if (hentValg() === 'auto') {
      document.documentElement.setAttribute('data-tema', oploes('auto'));
      f();
    }
  };
  try {
    mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', sys);
  } catch {
    mq = null;
  }
  return () => {
    lyttere.delete(f);
    mq?.removeEventListener('change', sys);
  };
}
