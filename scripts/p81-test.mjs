// P81: ret titlen på en tråd - statiske tjek (kører uden DB).
import fs from 'node:fs';
import path from 'node:path';
const ROD = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const laes = (f) => fs.readFileSync(path.join(ROD, f), 'utf8');
let ok = 0, fejl = 0;
const tjek = (navn, b) => (b ? ok++ : (fejl++, console.log('FEJL ', navn)));

const a = laes('app/forum/actions.ts');
const rt = a.slice(a.indexOf('export async function retTitel'), a.indexOf('export async function fjernIndlaeg'));
tjek('retTitel findes', rt.length > 0);
tjek('retTitel retter kun title', /\.update\(\{ title: t \}\)/.test(rt));
tjek('retTitel rører ikke slug', !/slug:/.test(rt));
tjek('retTitel: 3-160 tegn', /t\.length < 3/.test(rt) && /t\.length > 160/.test(rt));
tjek('retTitel: forfatter eller moderator', /author_id !== user\.id && !\(await erModerator\(\)\)/.test(rt));

const ui = laes('components/forum/ForumTraad.tsx');
tjek('titel-felt kun ved åbningsindlæg', /p\.isOpening && \(\s*<div>\s*<label/.test(ui));
tjek('titel gemmes før indlægget', ui.indexOf('retTitel(threadId') < ui.indexOf('return retIndlaeg('));

const f = laes('lib/forum-fejl.ts');
tjek('DB-værn -> ikkeTilladt', /p81_kun_titel_og_emne'\)\) return 'ikkeTilladt'/.test(f));

const m = laes('supabase/migrations/20261204190000_p81_traad_forfatter_vaern.sql');
tjek('værn: kun authenticated + ikke stab', /current_user <> 'authenticated' or public\.er_moderator\(\)/.test(m));
tjek('værn: kun title/emne/updated_at', /array\['title', 'emne', 'updated_at'\]/.test(m));
tjek('værn: before update', /before update on public\.forum_threads/.test(m));
const mb = laes('supabase/migrations/20261204191000_p81b_vaern_tsv.sql');
tjek('P81b: tsv (genereret søge-kolonne) ignoreres', /array\['title', 'emne', 'updated_at', 'tsv'\]/.test(mb));

const mc = laes('supabase/migrations/20261204192000_p81c_audit_tsv.sql');
tjek('P81c: tsv ignoreres ved fortryd', /'view_count', 'tsv'/.test(mc));

console.log(`\nP81: ${ok}/${ok + fejl} ok`);
process.exit(fejl ? 1 : 0);
