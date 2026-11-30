#!/usr/bin/env node
// P59: tjek at video-delene hænger sammen på tværs af filerne.
//  - hver fejlnøgle databasen kan give ('video:...') kendes af appen og har en
//    tekst på da/sv/en
//  - migrationen har grænserne (300 MB, 5/døgn, 8 GB), P54b-værnet og låste
//    arbejder-funktioner
//  - /privatliv nævner video + R2 på alle tre sprog
//  - ingen lange tankestreger i de nye filer
import fs from 'node:fs';
import path from 'node:path';

const ROD = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const laes = (p) => fs.readFileSync(path.join(ROD, p), 'utf8');
let ok = 0;
let fejl = 0;
function tjek(b, t) {
  if (b) ok++;
  else {
    fejl++;
    console.error('FEJL:', t);
  }
}

const mig = laes('supabase/migrations/20261130200000_p59_forum_videoer.sql');
const video = laes('lib/video.ts');
const kendte = [...video.matchAll(/^\s+'([a-z-]+)',$/gm)].map((m) => m[1]);
const fraDb = [...new Set([...mig.matchAll(/raise exception 'video:([a-z-]+)'/g)].map((m) => m[1]))];
tjek(fraDb.length >= 8, `forventede mindst 8 fejlnøgler i migrationen, fandt ${fraDb.length}`);
for (const k of fraDb) tjek(kendte.includes(k), `DB-nøglen video:${k} mangler i VIDEO_FEJL`);

for (const sprog of ['da', 'sv', 'en']) {
  const s = laes(`lib/i18n/${sprog}.ts`);
  const blok = s.slice(s.indexOf('\n  video: {'), s.indexOf('\n  },\n', s.indexOf('\n  video: {')));
  tjek(blok.length > 100, `${sprog}: video-namespacet mangler`);
  for (const k of kendte) {
    const n = /^[a-z]+$/.test(k) ? `${k}:` : `'${k}':`;
    tjek(blok.includes(n), `${sprog}: video.fejl mangler ${k}`);
  }
  tjek(!/[–—]/.test(blok), `${sprog}: lang tankestreg i video-teksterne`);
}

tjek(mig.includes('300 * 1024 * 1024'), 'loft 300 MB');
tjek(/v_antal >= 5/.test(mig), '5 pr. døgn');
tjek(mig.includes('8::bigint * 1024 * 1024 * 1024'), 'samlet loft 8 GB');
tjek((mig.match(/as restrictive/g) ?? []).length === 3, 'P54b-værnet (3 restrictive policies)');
tjek(/revoke all on function public\.video_tag_job\(\) from public, anon, authenticated/.test(mig), 'video_tag_job låst for klienter');
tjek(/grant execute on function public\.video_tag_job\(\) to service_role/.test(mig), 'video_tag_job til service_role');
tjek(/revoke all on function public\.video_oprydning\(\) from public, anon, authenticated/.test(mig), 'video_oprydning låst');
tjek(/unique index if not exists forum_videoer_post_uniq/.test(mig), '1 video pr. indlæg');
tjek(mig.includes('skal give: true | true | true | 0'), 'kontrol-linjen');

const w = laes('video-worker/worker.mjs');
for (const a of ["'-map_metadata', '-1'", "'-map_metadata:s:v', '-1'", "'-map_metadata:s:a', '-1'", "'-map_chapters', '-1'", "'-t', String(GRAENSER.maksSek)", 'zscale=t=linear', "'-movflags', '+faststart'"]) {
  tjek(w.includes(a), `arbejderen mangler ${a}`);
}
tjek(w.indexOf("`scale=w=") < w.indexOf('zscale=t=linear'), 'skalering før farveomregning');
tjek(laes('video-worker/Dockerfile').includes('/arbejde'), 'midlertidige filer i /arbejde (ikke /tmp)');

const pv = laes('lib/i18n/privatliv.ts');
for (const [ord, r2] of [['videoer', 'Cloudflare R2'], ['videor', 'Cloudflare R2'], ['videos', 'Cloudflare R2']]) {
  tjek(pv.includes(ord) && pv.includes(r2), `/privatliv mangler ${ord}`);
}
tjek((pv.match(/Cloudflare R2/g) ?? []).length === 3, 'R2 nævnt på alle tre sprog');
tjek((pv.match(/GPS/g) ?? []).length >= 6, 'GPS nævnt for billeder + video på alle tre sprog');

for (const f of [
  'supabase/migrations/20261130200000_p59_forum_videoer.sql',
  'app/forum/video-actions.ts',
  'components/forum/VideoUpload.tsx',
  'components/forum/VideoVisning.tsx',
  'components/admin/VideoForbrugPanel.tsx',
  'lib/video.ts',
  'lib/video-server.ts',
  'video-worker/worker.mjs',
  'video-worker/Dockerfile',
  'video-worker/README.md',
]) {
  tjek(!/[–—]/.test(laes(f)), `${f}: lang tankestreg fundet`);
}

console.log(`p59-test: ${ok}/${ok + fejl} ${fejl ? 'FEJL' : 'ok'}`);
process.exit(fejl ? 1 : 0);
