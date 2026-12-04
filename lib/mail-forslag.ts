// P75: "Mente du gmail.com?" ved Opret konto.
// Ren fil (ingen Next/Supabase), så scripts/p75-test.mjs kan køre den.
//
// Kun for de store, kendte mail-udbydere: et firma-domæne (fx firma.co) må
// aldrig "rettes". Er domænet selv på listen, er der intet forslag.

export const KENDTE_DOMAENER = [
  'gmail.com',
  'hotmail.com',
  'hotmail.dk',
  'hotmail.se',
  'outlook.com',
  'outlook.dk',
  'outlook.se',
  'live.dk',
  'live.com',
  'live.se',
  'icloud.com',
  'me.com',
  'yahoo.com',
  'yahoo.dk',
  'yahoo.se',
  'msn.com',
  'mail.dk',
  'jubii.dk',
  'protonmail.com',
  'proton.me',
] as const;

// Rigtige domæner, der ligner et af de kendte (fx ymail.com ~ gmail.com) - de
// får aldrig et forslag.
const RIGTIGE_LIGNENDE = [
  'ymail.com',
  'googlemail.com',
  'gmx.com',
  'gmx.net',
  'gmx.de',
  'mail.de',
  'web.de',
  'email.dk',
  'live.no',
  'live.de',
  'hotmail.no',
  'hotmail.de',
  'outlook.no',
  'outlook.de',
  'yahoo.no',
  'yahoo.de',
  'mac.com',
];

// Afstand mellem to strenge (indsæt/slet/erstat/byt to nabotegn = 1).
function afstand(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const pris = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + pris);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

/** Forslag til den rettede mail, eller null hvis mailen ser fin ud. */
export function foreslaaMail(raa: string): string | null {
  const mail = raa.trim().toLowerCase();
  const at = mail.lastIndexOf('@');
  if (at < 1 || at !== mail.indexOf('@')) return null;
  const navn = mail.slice(0, at);
  const domaene = mail.slice(at + 1);
  if (domaene.length < 4 || !domaene.includes('.')) return null;
  if ((KENDTE_DOMAENER as readonly string[]).includes(domaene)) return null;
  if (RIGTIGE_LIGNENDE.includes(domaene)) return null;

  // Korte domæner tåler kun 1 fejl, så fx gmx.com ikke bliver til noget andet.
  const grænse = domaene.length >= 8 ? 2 : 1;
  let bedst: string | null = null;
  let bedstAfstand = Infinity;
  for (const k of KENDTE_DOMAENER) {
    const a = afstand(domaene, k);
    if (a < bedstAfstand) {
      bedst = k;
      bedstAfstand = a;
    }
  }
  if (!bedst || bedstAfstand > grænse) return null;
  return `${navn}@${bedst}`;
}
