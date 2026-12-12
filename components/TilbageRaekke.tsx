import TilbageLink from '@/components/TilbageLink';
import { hentOrdbog } from '@/lib/i18n/server';

// P100b (forslag C): "‹ <forælderens navn>" øverst på de dybe sider, kun på
// telefon (under sm). Går ét trin op i strukturen (tråd -> emne -> model ->
// Forum) - teksten siger, hvor den fører hen. 12-12: kom man fra netop den
// side, bruges browserens "tilbage" (samme sted i listen), se TilbageLink. Står fast
// lige under headeren (og under P98-linjen, når den er der). Sættes som første
// element på siden, uden for sidens egen container, så den går kant til kant.
// Computer: skjult - dér bruges sidernes egne små tilbage-links.
export default async function TilbageRaekke({ href, navn }: { href: string; navn: string }) {
  const t = await hentOrdbog();
  return (
    <div className="tilbage-raekke sticky z-30 border-b border-grafit-100 bg-flade sm:hidden">
      <TilbageLink
        href={href}
        ariaLabel={t.nav.tilbageTil(navn)}
        className="flex h-11 items-center gap-1.5 px-3.5 text-[15px] font-semibold text-kobber-700 active:bg-grafit-50"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="shrink-0"
        >
          <path d="M15 18l-6-6 6-6" />
        </svg>
        <span className="truncate">{navn}</span>
      </TilbageLink>
    </div>
  );
}
