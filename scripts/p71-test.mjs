#!/usr/bin/env node
// P71: læsbare fejl fra forum-handlinger.
// Kør: node scripts/p71-test.mjs
//
// Tjekker (1) at ingen forum-action kaster en fejl ud til brugeren, (2) at hver
// fejl-nøgle har en tekst på da/sv/en, (3) at hver raise exception i forum-/
// moderations-RPC'erne + P50-triggeren + P59-video genkendes, og (4) at RLS ->
// "ikkeTilladt" og ukendt -> null (generisk tekst).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';

const ROD = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'zg-p71-'));
const tr = (rel, ud) => {
  let k = fs.readFileSync(path.join(ROD, rel), 'utf8');
  k = k.replace("from './video'", "from './video.mjs'");
  fs.writeFileSync(
    path.join(TMP, ud),
    ts.transpileModule(k, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText,
  );
};
tr('lib/video.ts', 'video.mjs');
tr('lib/forum-fejl.ts', 'ff.mjs');
const { FORUM_FEJL, forumFejlFraDb, forumFejlTekst, erForumFejl } = await import(path.join(TMP, 'ff.mjs'));
const { VIDEO_FEJL } = await import(path.join(TMP, 'video.mjs'));

let ok = 0;
let fejl = 0;
function lig(navn, a, b) {
  if (JSON.stringify(a) === JSON.stringify(b)) ok++;
  else {
    fejl++;
    console.log(`FEJL  ${navn}: fik ${JSON.stringify(a)}, forventede ${JSON.stringify(b)}`);
  }
}

// (1) ingen throw i forum-actions
const actions = fs.readFileSync(path.join(ROD, 'app/forum/actions.ts'), 'utf8');
lig('ingen throw i app/forum/actions.ts', (actions.match(/\bthrow\b/g) ?? []).length, 0);
const dele = actions.split('export async function ').slice(1);
for (const d of dele) {
  const navn = d.slice(0, d.indexOf('('));
  if (navn === 'oversaetForumIndlaeg') continue;
  const sig = d.slice(0, d.indexOf(' {\n'));
  lig(`${navn} giver ForumSvar`, /Promise<ForumSvar/.test(sig), true);
}
lig('antal handlinger tjekket', dele.length, 15); // P81: + retTitel

// klienterne fanger ikke længere e.message
for (const f of [
  'components/forum/NyTraadForm.tsx',
  'components/forum/ForumTraad.tsx',
  'components/forum/TraadModeration.tsx',
  'components/forum/EmneSkift.tsx',
  'components/forum/RapporterKnap.tsx',
]) {
  const s = fs.readFileSync(path.join(ROD, f), 'utf8');
  lig(`${f}: ingen e?.message`, /e\?\.message/.test(s), false);
}

// (2) tekster på alle sprog
const ordbog = {};
for (const sp of ['da', 'sv', 'en']) {
  const k = fs.readFileSync(path.join(ROD, `lib/i18n/${sp}.ts`), 'utf8');
  const forum = k.slice(k.indexOf('\n  forum: {'));
  for (const n of FORUM_FEJL) {
    lig(`${sp}: forum.${n} findes`, new RegExp(`\\n    ${n}: ['"\`]`).test(forum), true);
  }
  ordbog[sp] = k;
}
// lange tankestreger i de nye tekster
for (const sp of ['da', 'sv', 'en']) {
  const blok = ordbog[sp].slice(ordbog[sp].indexOf('// P71:'), ordbog[sp].indexOf('// P71:') + 600);
  lig(`${sp}: ingen lange tankestreger i P71-tekster`, /[—–]/.test(blok), false);
}

// (3) raises i SQL genkendes
const mig = path.join(ROD, 'supabase/migrations');
const raises = new Set();
for (const f of fs.readdirSync(mig)) {
  if (!/moderations_rpcer|rapport_notif|avatar|p50_forum_emner|p59_forum_videoer/.test(f)) continue;
  const s = fs.readFileSync(path.join(mig, f), 'utf8');
  for (const m of s.matchAll(/raise exception\s+'([^']+)'/g)) raises.add(m[1]);
}
lig('fandt raises', raises.size >= 15, true);
for (const r of raises) lig(`raise "${r}" genkendes`, forumFejlFraDb(r) !== null, true);

// (4) konkrete
lig('RLS', forumFejlFraDb('new row violates row-level security policy for table "forum_posts"'), 'ikkeTilladt');
lig('permission', forumFejlFraDb('permission denied for table forum_posts'), 'ikkeTilladt');
lig('emne', forumFejlFraDb('p50_emne_paakraevet: en traad i et modelforum skal have et emne'), 'emneMangler');
lig('video', forumFejlFraDb('video:har-allerede'), 'video:har-allerede');
lig('ukendt video', forumFejlFraDb('video:noget-andet'), null);
lig('tråd', forumFejlFraDb('Tråden findes ikke.'), 'traadFindesIkke');
lig('ukendt', forumFejlFraDb('duplicate key value'), null);
lig('tom', forumFejlFraDb(''), null);

// tekst-opslag
const t = {
  forum: Object.fromEntries(FORUM_FEJL.map((n) => [n, `F:${n}`])),
  video: { fejl: Object.fromEntries(VIDEO_FEJL.map((n) => [n, `V:${n}`])) },
  faellesFejl: { nogetGikGalt: 'G' },
};
lig('tekst forum', forumFejlTekst(t, 'ikkeTilladt'), 'F:ikkeTilladt');
lig('tekst video', forumFejlTekst(t, 'video:findes-ikke'), 'V:findes-ikke');
lig('tekst generisk', forumFejlTekst(t, 'nogetGikGalt'), 'G');
lig('erForumFejl ok', erForumFejl('video:upload') && erForumFejl('sigendeTitel'), true);
lig('erForumFejl nej', erForumFejl('video:x') || erForumFejl('Noget'), false);

console.log(`\nP71: ${ok}/${ok + fejl} ok`);
process.exit(fejl ? 1 : 0);
