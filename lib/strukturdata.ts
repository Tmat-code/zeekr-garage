// Struktureret data (schema.org JSON-LD) til Google (6-12-2026, uden for
// backloggen). REN (ingen node-moduler) - testes i scripts/strukturdata-test.mjs.
//
// 1) WebSite på forsiden: fortæller Google, at sitet HEDDER "Zeekr Garage"
//    (navnet i søgeresultatet), så en søgning på "zeekr garage" rammer os.
// 2) DiscussionForumPosting på hver forumtråd: Google viser forum-indhold som
//    diskussioner ("Fora"-feltet) i stedet for som almindelige sider.
//
// Al tekst kommer fra brugerne, så JSON'en escapes, så den aldrig kan lukke
// <script>-tagget (se jsonLdTekst).

export type StrukturIndlaeg = {
  id: string;
  tekst: string; // allerede renset (ingen **fed**)
  forfatter: string | null;
  createdAt: string;
  isOpening: boolean;
  isRemoved: boolean;
  billeder: string[];
};

export type StrukturTraad = {
  titel: string;
  createdAt: string;
  visninger: number;
};

// JSON til et <script type="application/ld+json">. "<" escapes, så "</script>"
// i et indlæg ikke kan bryde ud; U+2028/2029 for en sikkerheds skyld.
export function jsonLdTekst(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function websiteJsonLd(origin: string, navn: string, domaene: string, beskrivelse: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: navn,
    alternateName: [domaene],
    url: `${origin}/`,
    description: beskrivelse,
    inLanguage: 'da',
  };
}

const forfatter = (navn: string | null, fallback: string) => ({
  '@type': 'Person',
  name: (navn ?? '').trim() || fallback,
});

// null = ingen struktureret data (fx åbnings-indlægget er fjernet - så er der
// ingen tekst at vise, og Google kræver tekst, billede eller video).
export function traadJsonLd(
  traad: StrukturTraad,
  indlaeg: StrukturIndlaeg[],
  url: string,
  fallbackNavn: string,
): Record<string, unknown> | null {
  const aabning = indlaeg.find((p) => p.isOpening);
  if (!aabning || aabning.isRemoved || !aabning.tekst.trim()) return null;

  const svar = indlaeg.filter((p) => !p.isOpening && !p.isRemoved && p.tekst.trim());

  return {
    '@context': 'https://schema.org',
    '@type': 'DiscussionForumPosting',
    headline: traad.titel,
    text: aabning.tekst,
    url,
    datePublished: traad.createdAt,
    author: forfatter(aabning.forfatter, fallbackNavn),
    ...(aabning.billeder.length ? { image: aabning.billeder } : {}),
    interactionStatistic: [
      { '@type': 'InteractionCounter', interactionType: 'https://schema.org/ViewAction', userInteractionCount: traad.visninger },
      { '@type': 'InteractionCounter', interactionType: 'https://schema.org/CommentAction', userInteractionCount: svar.length },
    ],
    ...(svar.length
      ? {
          comment: svar.map((p) => ({
            '@type': 'Comment',
            text: p.tekst,
            url: `${url}#post-${p.id}`,
            datePublished: p.createdAt,
            author: forfatter(p.forfatter, fallbackNavn),
            ...(p.billeder.length ? { image: p.billeder } : {}),
          })),
        }
      : {}),
  };
}
