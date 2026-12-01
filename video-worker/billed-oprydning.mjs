// P61: automatisk oprydning af forældreløse billed-filer (kører i video-arbejderen).
// -----------------------------------------------------------------------------
// SAMME regler som den manuelle knap i Værkstedet (lib/storage-oprydning.ts):
//  - de fire billed-spor: forum, meld, avatar (profiles.avatar_path) og besked
//  - "forældreløs" = filen findes i bucketen, men ingen række peger på den
//  - kun filer ældre end 24 timer (en upload kan være på vej); ukendt alder = behold
//  - fjernet forum-indhold (is_removed) beholder sine rækker -> filerne røres ikke
// Filer listes og slettes via storage-API'et (ikke SQL), som i appen.
//
// Sikringer: (1) LOFT - findes der flere end `loft` filer i alt, slettes INTET,
// og status siger "stoppet"; (2) status gemmes som en lille json-fil i den
// private bucket 'drift' og vises i Værkstedet ved den manuelle knap.
// Ingen migration: bucketen oprettes af arbejderen selv, hvis den mangler.
//
// Modulet er rent (http-kaldet sprøjtes ind), så det kan testes mod en mock.

export const MIN_ALDER_TIMER = 24;
export const LOFT = 50;
export const KOERSELS_TIME = 4; // ca. kl. 04 dansk tid
export const DRIFT_BUCKET = 'drift';
export const STATUS_FIL = 'billed-oprydning.json';
const SIDE = 1000;

export const SPOR = [
  { bucket: 'forum', tabel: 'forum_post_images', kolonne: 'path' },
  { bucket: 'meld', tabel: 'issue_images', kolonne: 'path' },
  { bucket: 'avatar', tabel: 'profiles', kolonne: 'avatar_path' },
  { bucket: 'besked', tabel: 'message_images', kolonne: 'path' },
];

// Lille klient mod Supabase (storage + PostgREST) med service-nøglen.
export function lavKlient({ url, noegle, fetchFn = fetch }) {
  const base = url.replace(/\/+$/, '');
  async function kald(sti, { method = 'GET', body, headers = {}, raa = false } = {}) {
    const res = await fetchFn(`${base}${sti}`, {
      method,
      headers: {
        apikey: noegle,
        Authorization: `Bearer ${noegle}`,
        ...(body !== undefined && typeof body !== 'string' ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
    });
    const tekst = await res.text();
    if (raa) return { status: res.status, ok: res.ok, tekst };
    if (!res.ok) throw new Error(`${method} ${sti.split('?')[0]}: ${res.status} ${tekst.slice(0, 200)}`);
    return tekst ? JSON.parse(tekst) : null;
  }
  return { kald };
}

const enc = (s) => s.split('/').map(encodeURIComponent).join('/');

async function listPrefix(k, bucket, prefix) {
  const filer = [];
  const mapper = [];
  let offset = 0;
  for (;;) {
    const batch =
      (await k.kald(`/storage/v1/object/list/${encodeURIComponent(bucket)}`, {
        method: 'POST',
        body: { prefix: prefix || '', limit: SIDE, offset, sortBy: { column: 'name', order: 'asc' } },
      })) ?? [];
    for (const e of batch) {
      const fuld = prefix ? `${prefix}/${e.name}` : e.name;
      const erMappe = e.id === null || e.id === undefined;
      if (erMappe) mapper.push(fuld);
      else filer.push({ path: fuld, createdAt: e.created_at ?? null });
    }
    if (batch.length < SIDE) break;
    offset += SIDE;
  }
  return { filer, mapper };
}

async function alleObjekter(k, bucket) {
  const resultat = [];
  const set = new Set();
  const besoegt = new Set();
  const koe = [''];
  let vagt = 0;
  while (koe.length) {
    if (++vagt > 20000) break;
    const prefix = koe.shift();
    if (besoegt.has(prefix)) continue;
    besoegt.add(prefix);
    const { filer, mapper } = await listPrefix(k, bucket, prefix);
    for (const f of filer) {
      if (!set.has(f.path)) {
        set.add(f.path);
        resultat.push(f);
      }
    }
    for (const m of mapper) if (!besoegt.has(m)) koe.push(m);
  }
  return resultat;
}

async function refereredePaths(k, tabel, kolonne) {
  const set = new Set();
  let fra = 0;
  for (;;) {
    const batch = (await k.kald(`/rest/v1/${tabel}?select=${kolonne}&offset=${fra}&limit=${SIDE}`)) ?? [];
    for (const r of batch) {
      const p = r[kolonne];
      if (typeof p === 'string') set.add(p);
    }
    if (batch.length < SIDE) break;
    fra += SIDE;
  }
  return set;
}

export async function findForaeldreloese(k, spor, { minAlderTimer = MIN_ALDER_TIMER, nu = Date.now() } = {}) {
  const objekter = await alleObjekter(k, spor.bucket);
  const ref = await refereredePaths(k, spor.tabel, spor.kolonne);
  const graense = nu - minAlderTimer * 60 * 60 * 1000;
  return objekter
    .filter((o) => !ref.has(o.path))
    .filter((o) => {
      if (!o.createdAt) return false; // ukendt alder -> behold
      const t = new Date(o.createdAt).getTime();
      return !Number.isNaN(t) && t < graense;
    })
    .map((o) => o.path);
}

async function fjernFiler(k, bucket, paths) {
  let n = 0;
  for (let i = 0; i < paths.length; i += 100) {
    const del = paths.slice(i, i + 100);
    const data = await k.kald(`/storage/v1/object/${encodeURIComponent(bucket)}`, {
      method: 'DELETE',
      body: { prefixes: del },
    });
    n += (data ?? []).length;
  }
  return n;
}

// Én kørsel: find ALT først, tjek loftet, slet så (eller slet intet).
export async function koerOprydning(k, { loft = LOFT, minAlderTimer = MIN_ALDER_TIMER, nu = Date.now() } = {}) {
  const fundne = {};
  for (const s of SPOR) fundne[s.bucket] = await findForaeldreloese(k, s, { minAlderTimer, nu });
  const pr = Object.fromEntries(SPOR.map((s) => [s.bucket, fundne[s.bucket].length]));
  const fundet = Object.values(pr).reduce((a, b) => a + b, 0);
  const alle = SPOR.flatMap((s) => fundne[s.bucket].map((p) => `${s.bucket}/${p}`));
  if (fundet > loft) {
    return { udfald: 'stoppet', fundet, fjernet: 0, pr, loft, minAlderTimer, filer: alle.slice(0, 100) };
  }
  let fjernet = 0;
  for (const s of SPOR) if (fundne[s.bucket].length) fjernet += await fjernFiler(k, s.bucket, fundne[s.bucket]);
  return { udfald: 'ok', fundet, fjernet, pr, loft, minAlderTimer, filer: alle.slice(0, 100) };
}

// Dansk dato + time (uafhængigt af serverens tidszone).
export function cphNu(d = new Date()) {
  try {
    const dele = Object.fromEntries(
      new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Copenhagen',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        hourCycle: 'h23',
      })
        .formatToParts(d)
        .map((p) => [p.type, p.value]),
    );
    return { dato: `${dele.year}-${dele.month}-${dele.day}`, time: Number(dele.hour) };
  } catch {
    const t = new Date(d.getTime() + 60 * 60 * 1000); // nød-fallback: UTC+1
    return { dato: t.toISOString().slice(0, 10), time: t.getUTCHours() };
  }
}

// Skal der køres nu? Én gang pr. dansk døgn, fra kl. KOERSELS_TIME. Er
// arbejderen nede kl. 04, indhentes kørslen, når den kommer op igen.
export function skalKoere(nu, sidsteDato, time = KOERSELS_TIME) {
  return nu.time >= time && sidsteDato !== nu.dato;
}

// Status-filen i den private 'drift'-bucket.
export async function hentStatus(k) {
  const r = await k.kald(`/storage/v1/object/${DRIFT_BUCKET}/${enc(STATUS_FIL)}`, { raa: true });
  if (!r.ok) return null;
  try {
    return JSON.parse(r.tekst);
  } catch {
    return null;
  }
}

export async function gemStatus(k, status) {
  const skriv = () =>
    k.kald(`/storage/v1/object/${DRIFT_BUCKET}/${enc(STATUS_FIL)}`, {
      method: 'POST',
      body: JSON.stringify(status),
      headers: { 'Content-Type': 'application/json', 'x-upsert': 'true', 'cache-control': 'no-cache' },
      raa: true,
    });
  let r = await skriv();
  if (!r.ok && /bucket not found|not_found|404/i.test(`${r.status} ${r.tekst}`)) {
    // Første gang: opret den private bucket (ingen policies = kun service-rollen).
    await k.kald('/storage/v1/bucket', {
      method: 'POST',
      body: { id: DRIFT_BUCKET, name: DRIFT_BUCKET, public: false },
      raa: true,
    });
    r = await skriv();
  }
  if (!r.ok) throw new Error(`status ikke gemt: ${r.status} ${r.tekst.slice(0, 200)}`);
}
