// Sprog-løs-værn for FORUM-oversættelsen (P42, 27-11-2026) + gist-værn (P47d,
// 29-11-2026). REN: ingen HTTP, ingen node-moduler - LT-kaldet injiceres, så
// kernen kan testes isoleret (scripts/p47d-forum-test.mjs).
//
// P42. Fundet (U1-live-tjek 27-11): velkomst-tråden i Præsentér dig slutter med
// "... ombord. 🚗" og kom ud på engelsk som "... Welcome aboard. PACKAGE LEAFLET".
// Samme hallucination som trin 2.9 løste i RAPPORTEN: LibreTranslate/Argos
// sætnings-splitter selv inputtet, og en sætning UDEN sprog (emoji, tal, tegn)
// får modellen til at gengive sit træningskorpus (EU-indlægssedler). Fix: split
// indlægget i enheder (linjer + sætningsgrænser), lad enheder uden ét bogstav stå
// ORDRET og send kun sprog-stykkerne til LT. Sammenhængende sprog-enheder flettes
// til ÉT stykke med deres originale skilletegn, så LT beholder konteksten.
//
// P47d (fundet under P45-seedet 28-11, kendte gist-artefakter):
//  1. Emoji i en sprog-linje faldt ud ("Hej 7GT-ejere 👋" -> "Hi 7GT owners").
//     Emoji i KANTEN af en enhed pilles af og står ordret uden for LT-inputtet;
//     emoji INDE i en enhed erstattes af et token og sættes tilbage efter
//     oversættelsen.
//  2. Kort BEVAR-liste: "km" blev til "miles", knapnavnet "Mig med" til "Me with".
//     km/kW/kWh står ordret, km/t får den faste enhed pr. sprog, og knapnavnet
//     ("mig med"/"jag med"/"me too" i citationstegn, eller "Mig med" med stort
//     midt i en sætning) får ordbogens knap-tekst på målsproget.
//  3. Listestreger tabtes enkelte steder i sv: har oversættelsen samme antal
//     linjer som originalen, genskabes originalens liste-markør ("- ", "• ", "1. ")
//     linje for linje.
// Token-format: ord-lignende "ZQX0", "ZQX1" ... - IKKE rapportens [[n]]. Målt
// live 29-11 på svensk (LT pivoterer da->en->sv = to modelpas): "[[1]]" og "{1}"
// forsvandt helt i navneords-position ("hvor mange [[1]] har du kørt" -> "hur
// många har du kört"), "<1>" blev til "<1 >", mens "ZQX1" overlevede i alle tre
// udsatte positioner (navneord, efter tal, efter "trykke") på både sv og en.
// Et token der ikke overlever motoren -> stykket oversættes igen UDEN tokens
// (P42-adfærd), så et skadet token aldrig vises. Forummet er fortsat RÅ GIST:
// ingen ordliste, `source=auto`. Et indlæg uden emoji/BEVAR-ord giver præcis samme
// LT-input som før (kun listestreg-genskabelsen kører på svaret).

import { harSprogIndhold } from '@/lib/rapport-ordliste';
import { fedTilTokens, fedTilbage, fjernFed } from '@/lib/forum-format';
import { autolinkSegmenter } from '@/lib/forum-links';

// Cache-version for `forum_post_translations.kilde_hash`. Foldes ind i hashen, så
// et bump giver cache-miss på ALLE rækker uden migration. Bump ved enhver ændring
// af forum-pipelinens output. f3 = P47d (emoji-tokens, BEVAR, listestreger),
// f4 = P47d-rettelsen samme dag (ZQXn-tokens i stedet for [[n]]): f3 nåede at
// cache den svenske 7GT-oversættelse med "miles"/"Me with" under live-testen.
// f5 = P80 (**fed** som tokens), f6 = P80-rettelsen samme aften (links som tokens).
export const FORUM_OVERSAET_VERSION = 'f6';

export type ForumStykke = { tekst: string; sprog: boolean };

// Enhedsgrænse = whitespace efter sætnings-tegnsætning, ELLER et whitespace-løb
// med mindst ét linjeskift. Kræver whitespace efter tegnet, så 3.0.4 / 15:30 /
// 2.5 kW ikke knækkes.
const GRAENSE_RE = /(?<=[.!?…:;])[^\S\n]+|[^\S\n]*\n\s*/g;

// Én emoji-klynge: flag (to regionale indikatorer), keycap (1️⃣), eller et
// piktogram med variant-selektor/hudfarve og evt. ZWJ-sekvens (👨‍👩‍👧, 👍🏽).
const EMOJI =
  '(?:\\p{Regional_Indicator}{2}|[0-9#*]\\uFE0F?\\u20E3|\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})*(?:\\u200D\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})*)*)';
const EMOJI_RE = new RegExp(EMOJI, 'gu');
const KANT_FOR_RE = new RegExp(`^(?:\\s*${EMOJI})+\\s*`, 'u'); // i18n-ok (regex)
const KANT_BAG_RE = new RegExp(`\\s*(?:${EMOJI}\\s*)+$`, 'u'); // i18n-ok (regex)

// Pil emoji af kanterne: enhed = foran + kerne + bag. Kun for sprog-enheder
// (foran/bag indeholder aldrig bogstaver, så kernen har stadig sprog).
function pilKanter(e: string): { foran: string; kerne: string; bag: string } {
  const foran = e.match(KANT_FOR_RE)?.[0] ?? '';
  const rest = e.slice(foran.length);
  const bag = rest.match(KANT_BAG_RE)?.[0] ?? '';
  return { foran, kerne: rest.slice(0, rest.length - bag.length), bag };
}

// Del body i stykker: sprog-stykker (sammenhængende enheder med bogstaver, inkl.
// deres indre skilletegn) og ordrette stykker (sprog-løse enheder, emoji i kanten
// af en enhed, og skilletegnene omkring dem).
// Invariant: stykkerne.map(s => s.tekst).join('') === body.
export function delForumIndlaeg(body: string): ForumStykke[] {
  if (!body) return [];
  // 1) Enheder + skilletegn: body = e0 + s0 + e1 + s1 + ... + en
  const enheder: string[] = [];
  const skille: string[] = [];
  let sidst = 0;
  for (const m of body.matchAll(GRAENSE_RE)) {
    const i = m.index ?? 0;
    enheder.push(body.slice(sidst, i));
    skille.push(m[0]);
    sidst = i + m[0].length;
  }
  enheder.push(body.slice(sidst));

  const dele = enheder.map((e) =>
    harSprogIndhold(e) ? { sprog: true, ...pilKanter(e) } : { sprog: false, foran: '', kerne: e, bag: '' },
  );

  // 2) Flet: et skilletegn bliver en del af sprog-stykket KUN når begge naboer
  //    er sprog-kerner der rører det direkte (ingen afpillet emoji imellem).
  const ud: ForumStykke[] = [];
  const tilfoej = (tekst: string, sprog: boolean) => {
    if (!tekst) return;
    const forrige = ud[ud.length - 1];
    if (forrige && forrige.sprog === sprog) forrige.tekst += tekst;
    else ud.push({ tekst, sprog });
  };
  dele.forEach((d, i) => {
    tilfoej(d.foran, false);
    tilfoej(d.kerne, d.sprog);
    tilfoej(d.bag, false);
    if (i < skille.length) {
      const n = dele[i + 1];
      const binder = d.sprog && !d.bag && !!n && n.sprog && !n.foran;
      tilfoej(skille[i], binder);
    }
  });
  return ud;
}

// --- BEVAR-listen (P47d) -----------------------------------------------------
// "Mig med"-knappens tekst pr. sprog = `migMed` i lib/i18n/{da,sv,en}.ts (testet
// i scripts/p47d-forum-test.mjs, så de ikke glider fra hinanden).
export const MIG_MED: Record<string, string> = { da: 'mig med', sv: 'jag med', en: 'me too', nb: 'meg også' }; // i18n-ok (spejl af ordbogen, testet)
// km/t er dansk og norsk; sv og en skriver km/h.
const KM_T: Record<string, string> = { da: 'km/t', sv: 'km/h', en: 'km/h', nb: 'km/t' };

const CITAT_AAB = '["“„«»\'‘]';
const CITAT_LUK = '["”“»«\'’]';
// (a) knapnavnet i citationstegn, alle tre sprog, alle store/små bogstaver
//     ('"Mig med"', '"mig med"-stemmer', '"me too"'). Citationstegnene står
//     uden for tokenet.
const KNAP_CITAT_RE = new RegExp(`(?<=${CITAT_AAB})(?:mig med|jag med|me too)(?=${CITAT_LUK})`, 'giu'); // i18n-ok (regex)
// (b) "Mig med" med STORT M midt i en sætning (efter et bogstav/tal + mellemrum):
//     "tryk Mig med". Ved sætningsstart eller med lille m er det almindeligt dansk
//     ("Mig med en Zeekr", "tag mig med") og røres ikke.
const KNAP_STOR_RE = /(?<=[\p{L}\p{N},][^\S\n]+)Mig med(?![\p{L}\p{N}])/gu;
const KM_T_RE = /(?<![\p{L}\p{N}])km\/t(?![\p{L}\p{N}])/gu;
const ENHED_RE = /(?<![\p{L}\p{N}])(?:km|kWh|kW)(?![\p{L}\p{N}])/gu;

function token(i: number): string {
  return `ZQX${i}`;
}
// Tolerant: tåler mellemrum ("ZQX 1") og små bogstaver; (?!\d) så ZQX1 ikke tager
// ZQX10.
const TOKEN_RE = /ZQX\s?(\d+)(?!\d)/gi;

function genindsaet(tekst: string, erstatninger: string[]): string {
  return tekst.replace(TOKEN_RE, (m, n: string) => erstatninger[+n] ?? m);
}

// Skadet = et token står tilbage (ukendt index), eller en erstatning mangler
// (motoren tabte tokenet). Optælling, så to ens erstatninger (to gange "km") begge
// skal være der.
function erSkadet(resultat: string, erstatninger: string[]): boolean {
  if (/ZQX/i.test(resultat)) return true;
  const taeller = (hel: string, del: string) => (del ? hel.split(del).length - 1 : 0);
  const mangler = new Map<string, number>();
  for (const e of erstatninger) mangler.set(e, (mangler.get(e) ?? 0) + 1);
  for (const [e, n] of mangler) if (taeller(resultat, e) < n) return true;
  return false;
}

// Sprog-indhold uden vores tokens (ZQX er bogstaver, men intet at oversætte).
function harSprog(tekst: string): boolean {
  return harSprogIndhold(tekst.replace(TOKEN_RE, ''));
}

function knapTekst(fundet: string, maal: string): string {
  const t = MIG_MED[maal] ?? fundet;
  if (fundet === fundet.toUpperCase()) return t.toUpperCase();
  return /^\p{Lu}/u.test(fundet) ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}

// Erstat emoji + BEVAR-ord i ét sprog-stykke med tokens. Et stykke der i forvejen
// indeholder "ZQX" beskyttes ikke (ingen kollision med brugerens egen tekst).
export function beskytForum(tekst: string, maal: string): { tekst: string; erstatninger: string[] } {
  if (/ZQX/i.test(tekst)) return { tekst, erstatninger: [] };
  const erstatninger: string[] = [];
  const tag = (v: string) => {
    erstatninger.push(v);
    return token(erstatninger.length - 1);
  };
  // P80: **fed** -> "ZQXa indhold ZQXb" (markørerne bliver ** igen i fedTilbage).
  let ud = fedTilTokens(tekst, tag);
  // P80: links står ordret (motoren lavede "https: //x.dk/ forum" -> ikke klikbart).
  ud = autolinkSegmenter(ud)
    .map((seg) => (seg.t === 'url' ? tag(seg.s) : seg.s))
    .join('');
  ud = ud.replace(EMOJI_RE, (m) => tag(m));
  ud = ud.replace(KNAP_CITAT_RE, (m) => tag(knapTekst(m, maal)));
  ud = ud.replace(KNAP_STOR_RE, (m) => tag(knapTekst(m, maal)));
  ud = ud.replace(KM_T_RE, () => tag(KM_T[maal] ?? 'km/t'));
  ud = ud.replace(ENHED_RE, (m) => tag(m));
  if (!erstatninger.length) return { tekst, erstatninger };
  // Citationstegnene om knapnavnet står uden for tokenet ('"ZQX0"'): ord-tokens
  // behandles af motoren som et ord, så citationstegn om dem står som om ethvert
  // andet ord (rapportens fletTokens er til [[n]]-formatet).
  return { tekst: ud, erstatninger };
}

// --- Listestreger (P47d) -----------------------------------------------------
const LISTE_ORIG_RE = /^[^\S\n]*(?:[-•*\u2013]|\d{1,2}[.)])[^\S\n]+/;
// I oversættelsen: en markør tæller kun med efterfølgende mellemrum, så "3.0.4"
// eller "60-130" i starten af en linje ikke spises.
const LISTE_OVERSAT_RE = /^[^\S\n]*(?:(?:[-•*\u2013\u2014]|\d{1,2}[.)])[^\S\n]+)?/;

// Samme antal linjer -> originalens markør linje for linje. Ellers (motoren har
// slået linjer sammen/delt dem) står oversættelsen som den er.
export function genskabListestreger(original: string, oversat: string): string {
  if (!original.includes('\n') && !LISTE_ORIG_RE.test(original)) return oversat;
  const o = original.split('\n');
  const t = oversat.split('\n');
  if (o.length !== t.length) return oversat;
  return t
    .map((linje, i) => {
      const m = o[i].match(LISTE_ORIG_RE);
      if (!m) return linje;
      return m[0] + linje.replace(LISTE_OVERSAT_RE, '');
    })
    .join('\n');
}

// Motor-kald: får KUN sprog-stykkerne (mindst ét), returnerer dem oversat i samme
// rækkefølge + LT's detekterede kildesprog.
export type ForumKald = (tekster: string[]) => Promise<{ oversat: string[]; kilde: string | null }>;

function medKanter(original: string, o: string): string {
  // LT trimmer; bevar stykkets egne kant-mellemrum (defensivt).
  const foran = original.match(/^\s*/)?.[0] ?? '';
  const bag = original.match(/\s*$/)?.[0] ?? '';
  return foran + o.trim() + bag;
}

// Oversæt et forum-indlæg med værnene. Ingen sprog-stykker -> intet kald, body
// returneres uændret. En motor der taber et element -> originalen på den plads
// (gist: hellere uoversat end tomt). Et skadet token -> stykket oversættes igen
// uden tokens i ét ekstra kald (fejler det, står originalen).
export async function oversaetForumTekst(
  body: string,
  kald: ForumKald,
  maal: string,
): Promise<{ oversat: string; kilde: string | null; kaldt: boolean }> {
  const stykker = delForumIndlaeg(body);
  const ud = stykker.map((s) => s.tekst);
  const beskyttet = stykker.map((s) => (s.sprog ? beskytForum(s.tekst, maal) : null));

  // Et sprog-stykke der KUN bestod af BEVAR-ord/emoji ("Mig med.") har intet
  // sprog tilbage efter beskyttelsen -> løses lokalt, uden motoren.
  const sendIdx: number[] = [];
  beskyttet.forEach((b, i) => {
    if (!b) return;
    if (harSprog(b.tekst)) sendIdx.push(i);
    else ud[i] = fedTilbage(genindsaet(b.tekst, b.erstatninger));
  });
  if (sendIdx.length === 0) {
    const r = ud.join('');
    return { oversat: r, kilde: null, kaldt: false };
  }

  const r = await kald(sendIdx.map((i) => beskyttet[i]!.tekst));
  const igen: number[] = [];
  sendIdx.forEach((i, k) => {
    const o = r.oversat[k];
    if (typeof o !== 'string' || !o.trim()) return; // originalen står
    const b = beskyttet[i]!;
    const res = genindsaet(o.trim(), b.erstatninger);
    if (b.erstatninger.length && erSkadet(res, b.erstatninger)) igen.push(i);
    else ud[i] = genskabListestreger(stykker[i].tekst, medKanter(stykker[i].tekst, fedTilbage(res)));
  });

  if (igen.length) {
    try {
      // Uden tokens: ** fjernes (fed tabes hellere end at motoren roder med stjernerne).
      const r2 = await kald(igen.map((i) => fjernFed(stykker[i].tekst)));
      igen.forEach((i, k) => {
        const o = r2.oversat[k];
        if (typeof o === 'string' && o.trim()) {
          ud[i] = genskabListestreger(stykker[i].tekst, medKanter(stykker[i].tekst, o));
        }
      });
    } catch {
      // originalen står for de skadede stykker
    }
  }
  return { oversat: ud.join(''), kilde: r.kilde, kaldt: true };
}
