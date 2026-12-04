#!/usr/bin/env node
// P59b: tjek at "videoen kom ikke med"-delene hænger sammen.
//  - opretTraad og svar spørger videoUdfald (besked + log-linje)
//  - opretTraad sender ?video=mangler med, tråd-siden viser beskeden
//  - svar giver videoMangler tilbage, svar-feltet viser beskeden
//  - upload-komponenten spørger R2 (tjekVideoUpload) før den opgiver
//  - teksterne findes på da/sv/en uden lange tankestreger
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

const actions = laes('app/forum/actions.ts');
const traad = laes('components/forum/ForumTraad.tsx');
tjek(/videoUdfald\(sb, 'opretTraad'/.test(actions), 'opretTraad kalder ikke videoUdfald');
tjek(/videoUdfald\(sb, 'svar'/.test(actions), 'svar kalder ikke videoUdfald');
tjek(actions.includes("'?video=mangler'"), 'opretTraad sender ikke ?video=mangler');
// P71: svar giver ForumSvar<{ videoMangler }> og fejlen 'video:findes-ikke' tilbage.
tjek(/Promise<ForumSvar<\{ videoMangler: boolean \}>>/.test(actions), 'svar giver ikke videoMangler tilbage');
tjek(/const koblet = videoKlar && \(await koblVideo/.test(actions), 'en video der ikke er klar må ikke kaste ved ny tråd/svar');
tjek(actions.includes("fejlSvar('video:findes-ikke')") && traad.includes('forumFejlTekst(t, fejl.noegle)'), 'svar-feltet viser ikke den returnerede video-fejl');
tjek(actions.includes('[video] ${hvor}'), 'log-linjen mangler i videoUdfald');
tjek(/\.eq\('status', 'uploader'\)[\s\S]*?\.is\('post_id', null\)/.test(actions), 'hængende-tjekket mangler');

const side = laes('app/forum/[kategori]/[traad]/page.tsx');
tjek(side.includes("searchParams?.video === 'mangler'") && side.includes('<VideoManglerBesked'), 'tråd-siden viser ikke beskeden');

tjek(traad.includes('svarData.v?.videoMangler') && traad.includes('t.video.manglerSvar'), 'svar-feltet viser ikke beskeden');

const upload = laes('components/forum/VideoUpload.tsx');
tjek(upload.includes('tjekVideoUpload(id,'), 'upload spørger ikke R2 før den opgiver');
tjek(upload.includes("res.udfald !== 'afbrudt'"), '× må ikke udløse R2-tjek');
tjek(laes('lib/video-bidder.ts').includes('xhr.ontimeout'), 'timeout behandles ikke');

const va = laes('app/forum/video-actions.ts');
tjek(/export async function tjekVideoUpload/.test(va) && va.includes('[video] upload-tjek'), 'tjekVideoUpload/log mangler');
tjek(laes('lib/video-server.ts').includes("method: 'HEAD'"), 'HEAD mod R2 mangler');

for (const l of ['da', 'sv', 'en']) {
  const s = laes(`lib/i18n/${l}.ts`);
  for (const k of ['manglerTraad', 'manglerSvar', 'lukBesked']) tjek(new RegExp(`\\b${k}:`).test(s), `${l}: ${k} mangler`);
}
for (const p of [
  'app/forum/actions.ts',
  'app/forum/video-actions.ts',
  'lib/video-server.ts',
  'components/forum/VideoUpload.tsx',
  'components/forum/VideoManglerBesked.tsx',
]) {
  tjek(!/[–—]/.test(laes(p)), `lang tankestreg i ${p}`);
}
const da = laes('lib/i18n/da.ts');
tjek(da.includes("'Tråden er oprettet, men videoen kom ikke med. Prøv Ret - Tilføj video.'"), 'dansk tråd-tekst ændret');

console.log(`p59b-test: ${ok}/${ok + fejl} ok`);
process.exit(fejl ? 1 : 0);
