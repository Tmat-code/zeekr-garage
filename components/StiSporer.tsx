'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { FORRIGE_STI_NOEGLE } from '@/lib/tilbage-nav';

// 12-12: husker forrige side i appen (sessionStorage = kun denne fane/vindue),
// så ‹-rækken kan vælge browserens "tilbage", når man kom fra forælderen.
const NU = 'zg_nu_sti';

export default function StiSporer() {
  const sti = usePathname() ?? '/';
  const sp = useSearchParams();
  const fuld = sp && sp.toString() ? `${sti}?${sp.toString()}` : sti;
  useEffect(() => {
    try {
      const nu = sessionStorage.getItem(NU);
      if (nu === fuld) return; // genindlæsning af samme side: rør intet
      if (nu) sessionStorage.setItem(FORRIGE_STI_NOEGLE, nu);
      else sessionStorage.removeItem(FORRIGE_STI_NOEGLE);
      sessionStorage.setItem(NU, fuld);
    } catch {
      /* privat tilstand o.l.: så bliver det bare almindelige links */
    }
  }, [fuld]);
  return null;
}
