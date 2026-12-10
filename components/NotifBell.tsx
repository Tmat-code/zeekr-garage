'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { relativTid } from '@/lib/i18n/format';
import { useOrdbog, useSprog } from '@/lib/i18n/klient';
import type { Notifikation } from '@/lib/types';
import { NOTIF_KOLONNER, notifTekst } from '@/lib/notif-tekst';
import { saetKlokkeTal } from '@/lib/klokke-tal';

// Facebook-agtig klokke: ulaest-badge + dropdown. Supabase Realtime -> badgen
// opdaterer live uden refresh. SSR giver start-tallet (ingen tom-blink).
type Props = { userId: string; initialUnread: number };

// Samme navn som i NotifikationerListe - /notifikationer-siden fyrer dette
// window-event naar den sletter/markerer laest, saa klokken opfriskes med (de
// to komponenter deler ingen state, og realtime her lytter kun paa INSERT).
const NOTIF_EVENT = 'notifikationer:aendret';

// Lille type-ikon foran teksten, saa en notifikation er genkendelig paa ét blik.
// Ukendte typer falder tilbage til en neutral prik (ingen "tom" raekke).
function ikonFor(type: string): string {
  switch (type) {
    case 'nyt_event':
      return '📅';
    case 'forum_svar':
      return '💬';
    case 'melding_kommentar':
      return '💬';
    case 'melding_status':
      return '📋';
    case 'melding_loesning':
      return '💡';
    case 'pb_besked':
      return '✉️';
    case 'mention':
      return '@';
    case 'moderation':
    case 'advarsel':
      return '🛡';
    case 'forum_rapport':
      return '🚩';
    case 'kontakt':
      return '📨';
    case 'ota':
      return '📦';
    default:
      return '🔔';
  }
}

// Officielle moderings-notifikationer skal ikke forveksles med en ligeværdig
// besked -> egen kobber-accent-stribe i venstre kant.
function erOfficiel(type: string): boolean {
  return type === 'moderation' || type === 'advarsel';
}

function mapRow(r: any): Notifikation {
  return {
    id: r.id,
    type: r.type,
    tekst: r.tekst,
    params: r.params ?? null,
    href: r.href,
    erLaest: r.er_laest ?? false,
    createdAt: r.created_at,
  };
}

export default function NotifBell({ userId, initialUnread }: Props) {
  const router = useRouter();
  const sprog = useSprog();
  const nt = useOrdbog().notif;
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(initialUnread);
  const [items, setItems] = useState<Notifikation[]>([]);
  const [loaded, setLoaded] = useState(false);
  const rodRef = useRef<HTMLDivElement>(null);

  // --- Realtime: nye notifikationer for netop denne bruger ---
  // VIGTIGT: realtime SKAL autentificere med brugerens JWT (setAuth), ellers
  // evalueres RLS (modtager_id = auth.uid()) med auth.uid() = null for anon ->
  // alle rækker filtreres væk, og klienten får ingen postgres_changes-events.
  //
  // P93c: kobler selv på igen efter nedetid. Set 6-12: en app, der havde stået
  // åben under en opdatering af databasen, fik aldrig klokken tilbage, før man
  // loggede ud og ind. Nu: går kanalen i fejl/lukker, prøves igen med et frisk
  // login-token (2 s, 4 s ... højst 30 s), og når fanen/appen bliver synlig igen
  // eller nettet kommer tilbage, tjekkes forbindelsen med det samme. Efter en
  // genforbindelse hentes tallet fra serveren, så intet mistes.
  const hentRef = useRef<() => Promise<void>>(async () => undefined);
  useEffect(() => {
    const sb = supabaseBrowser();
    let kanal: ReturnType<typeof sb.channel> | null = null;
    let aktiv = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let forsoeg = 0;
    let harVaeretForbundet = false;

    function planlaeg() {
      if (!aktiv || timer) return;
      const vent = Math.min(30_000, 2_000 * 2 ** Math.min(forsoeg, 4));
      forsoeg++;
      timer = setTimeout(() => {
        timer = null;
        void forbind();
      }, vent);
    }

    async function forbind() {
      if (!aktiv) return;
      if (kanal) {
        const gammel = kanal;
        kanal = null; // så dens "CLOSED" ikke starter en ny runde
        await sb.removeChannel(gammel).catch(() => undefined);
      }
      let token: string | undefined;
      try {
        const {
          data: { session },
        } = await sb.auth.getSession();
        token = session?.access_token;
      } catch {
        /* nettet er nede - prøv igen om lidt */
      }
      if (!aktiv) return;
      if (!token) {
        planlaeg();
        return;
      }
      sb.realtime.setAuth(token);

      const k = sb
        .channel(`notif:${userId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'notifications',
            filter: `modtager_id=eq.${userId}`,
          },
          (payload) => {
            const n = mapRow(payload.new);
            setItems((prev) => [n, ...prev.filter((p) => p.id !== n.id)].slice(0, 15));
            if (!n.erLaest) setUnread((u) => u + 1);
          },
        );
      kanal = k;
      k.subscribe((status) => {
        if (!aktiv || kanal !== k) return;
        if (status === 'SUBSCRIBED') {
          if (harVaeretForbundet || forsoeg > 0) void hentRef.current(); // indhent det, der kom imens
          harVaeretForbundet = true;
          forsoeg = 0;
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          planlaeg();
        }
      });
    }

    // Tjek forbindelsen, når appen bliver synlig, nettet kommer tilbage, og
    // ellers hvert minut, mens siden er synlig.
    function tjek() {
      if (!aktiv || document.visibilityState !== 'visible') return;
      if (kanal && String(kanal.state) === 'joined') return;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      forsoeg = 0;
      void forbind();
    }

    void forbind();
    document.addEventListener('visibilitychange', tjek);
    window.addEventListener('online', tjek);
    const iv = setInterval(tjek, 60_000);

    // Hold realtime-token frisk når sessionen fornyes.
    const { data: authSub } = sb.auth.onAuthStateChange((_event, session) => {
      if (session?.access_token) sb.realtime.setAuth(session.access_token);
    });

    return () => {
      aktiv = false;
      if (timer) clearTimeout(timer);
      clearInterval(iv);
      document.removeEventListener('visibilitychange', tjek);
      window.removeEventListener('online', tjek);
      authSub.subscription.unsubscribe();
      if (kanal) {
        const k = kanal;
        kanal = null;
        void sb.removeChannel(k);
      }
    };
  }, [userId]);

  // --- Hent listen (ved foerste aabning + genopfrisk badge mod serveren) ---
  const hent = useCallback(async () => {
    const sb = supabaseBrowser();
    const [{ data }, { count }] = await Promise.all([
      sb
        .from('notifications')
        .select(NOTIF_KOLONNER)
        .eq('modtager_id', userId)
        .order('created_at', { ascending: false })
        .limit(15),
      sb
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('modtager_id', userId)
        .eq('er_laest', false),
    ]);
    setItems((data ?? []).map(mapRow));
    setUnread(count ?? 0);
    setLoaded(true);
  }, [userId]);
  hentRef.current = hent;

  // --- P100b: bundmenuen på telefon viser samme tal (én realtime-kanal) ---
  useEffect(() => {
    saetKlokkeTal(unread);
  }, [unread]);

  // --- P93c: prikken/tallet på hjemmeskærms-ikonet følger klokken ---
  // Service workeren sætter tallet, når en push kommer; her rettes det, når
  // man læser (eller åbner appen). Er alt læst, fjernes også garagens beskeder,
  // der stadig ligger på låseskærmen. Best-effort: virker kun dér, hvor
  // browseren kan (iPhone fra hjemmeskærmen med notifikationer slået til,
  // installeret app på Android/computer) - ellers sker der ingenting.
  useEffect(() => {
    const nav = navigator as Navigator & {
      setAppBadge?: (n?: number) => Promise<void>;
      clearAppBadge?: () => Promise<void>;
    };
    try {
      if (unread > 0) {
        nav.setAppBadge?.(unread)?.catch(() => undefined);
      } else {
        nav.clearAppBadge?.()?.catch(() => undefined);
        navigator.serviceWorker
          ?.getRegistration('/')
          .then((reg) => reg?.getNotifications())
          .then((liste) => liste?.forEach((n) => n.close()))
          .catch(() => undefined);
      }
    } catch {
      /* ikke understøttet */
    }
  }, [unread]);

  // --- Sikkerhedsnet: opfrisk når fanen bliver aktiv igen (hvis realtime missede noget) ---
  useEffect(() => {
    const opfrisk = () => {
      if (document.visibilityState === 'visible') void hent();
    };
    document.addEventListener('visibilitychange', opfrisk);
    window.addEventListener('focus', opfrisk);
    return () => {
      document.removeEventListener('visibilitychange', opfrisk);
      window.removeEventListener('focus', opfrisk);
    };
  }, [hent]);

  // --- Foelg med naar /notifikationer-siden sletter/markerer laest ---
  useEffect(() => {
    const paaAendret = () => void hent();
    window.addEventListener(NOTIF_EVENT, paaAendret);
    return () => window.removeEventListener(NOTIF_EVENT, paaAendret);
  }, [hent]);

  // --- Luk ved klik udenfor + Escape ---
  useEffect(() => {
    if (!open) return;
    const udenfor = (e: MouseEvent) => {
      if (rodRef.current && !rodRef.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', udenfor);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', udenfor);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  function toggle() {
    const naesteOpen = !open;
    setOpen(naesteOpen);
    if (naesteOpen) void hent(); // altid frisk ved aabning
  }

  async function aabnNotif(n: Notifikation) {
    setOpen(false);
    if (!n.erLaest) {
      setItems((prev) => prev.map((p) => (p.id === n.id ? { ...p, erLaest: true } : p)));
      setUnread((u) => Math.max(0, u - 1));
      try {
        await supabaseBrowser().from('notifications').update({ er_laest: true }).eq('id', n.id);
      } catch {
        /* best-effort - navigationen er vigtigere end markeringen */
      }
    }
    router.push(n.href);
  }

  async function markerAlle() {
    setItems((prev) => prev.map((p) => ({ ...p, erLaest: true })));
    setUnread(0);
    try {
      await supabaseBrowser()
        .from('notifications')
        .update({ er_laest: true })
        .eq('modtager_id', userId)
        .eq('er_laest', false);
    } catch {
      /* best-effort */
    }
  }

  const badge = unread > 9 ? '9+' : String(unread);

  return (
    <div ref={rodRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={nt.klokkeAria(unread)}
        aria-expanded={open}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-grafit-600 hover:bg-grafit-100"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 inline-flex min-w-[1.05rem] items-center justify-center rounded-full bg-kobber-600 px-1 text-[10px] font-bold leading-4 text-white">
            {badge}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-grafit-200 bg-flade shadow-lg">
          <div className="flex items-center justify-between border-b border-grafit-100 px-3 py-2">
            <span className="text-sm font-semibold text-grafit-800">{nt.notifikationer}</span>
            {unread > 0 && (
              <button
                type="button"
                onClick={markerAlle}
                className="text-xs text-kobber-700 hover:underline"
              >
                {nt.markerAlle}
              </button>
            )}
          </div>

          <div className="max-h-[70vh] overflow-y-auto">
            {!loaded ? (
              <p className="px-3 py-6 text-center text-sm text-grafit-400">{nt.henter}</p>
            ) : items.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-grafit-400">{nt.ingenEndnuKlokke}</p>
            ) : (
              <ul className="divide-y divide-grafit-100">
                {items.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => aabnNotif(n)}
                      className={`flex w-full items-start gap-2 px-3 py-2.5 text-left hover:bg-grafit-50 ${
                        n.erLaest ? '' : 'bg-kobber-50/60'
                      } ${erOfficiel(n.type) ? 'border-l-2 border-kobber-500' : ''}`}
                    >
                      <span
                        className={`mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full ${
                          n.erLaest ? 'bg-transparent' : 'bg-kobber-500'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="mt-0.5 shrink-0 text-base leading-none" aria-hidden="true">
                        {ikonFor(n.type)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm leading-snug text-grafit-800">{notifTekst(n, nt.tekster)}</span>
                        <span className="mt-0.5 block text-xs text-grafit-400">
                          {relativTid(n.createdAt, sprog)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border-t border-grafit-100 px-3 py-2 text-center">
            <Link
              href="/notifikationer"
              onClick={() => setOpen(false)}
              className="text-sm font-medium text-kobber-700 hover:underline"
            >
              {nt.seAlle}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
