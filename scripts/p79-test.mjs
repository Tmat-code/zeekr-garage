#!/usr/bin/env node
// P79: påmindelses-linjen i bekræft-mailen + arbejderens PAAMINDELSE-indstilling.
// Renderer med den rigtige Go html/template (som GoTrue). Sammenligner også med
// skabelonen fra git HEAD~ (før P79): uden flaget skal mailen være byte-identisk.
// Kræver `go` + git. Kør: node scripts/p79-test.mjs [git-ref-før]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

process.env.P59_TEST = '1'; // arbejderen må ikke starte sin løkke
const ROD = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const jiti = createRequire(import.meta.url)('jiti')(new URL(import.meta.url).pathname, {
  alias: { '@': ROD },
  cache: false,
  requireCache: false,
});
const { goSkabelon } = jiti(path.join(ROD, 'lib/mail-skabelon.ts'));
const { ORDBOGER, ALLE_SPROG } = jiti(path.join(ROD, 'lib/i18n/index.ts'));
const { parsePaamindelse, maaFaaPaamindelse } = await import(path.join(ROD, 'video-worker/worker.mjs'));

let ok = 0;
let fejl = 0;
const tjek = (navn, b, info = '') => (b ? ok++ : (fejl++, console.log(`FEJL  ${navn} ${info}`)));

// --- Skabelonen før P79 (fra git) ---------------------------------------
const foerRef = process.argv[2] || 'HEAD';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'zg-p79-'));
const FOER = path.join(TMP, 'foer');
fs.mkdirSync(path.join(FOER, 'lib/i18n'), { recursive: true });
for (const f of ['lib/mail-skabelon.ts', ...['index', 'da', 'sv', 'en', 'nb', 'indhold', 'format', 'privatliv', 'sprog'].map((n) => `lib/i18n/${n}.ts`)]) {
  try {
    fs.writeFileSync(path.join(FOER, f), execFileSync('git', ['-C', ROD, 'show', `${foerRef}:${f}`]));
  } catch {
    /* fil fandtes ikke dengang */
  }
}
const jitiFoer = createRequire(import.meta.url)('jiti')(path.join(FOER, 'x.mjs'), {
  alias: { '@': FOER },
  cache: false,
  requireCache: false,
});
fs.writeFileSync(path.join(TMP, 'foer.body'), jitiFoer(path.join(FOER, 'lib/mail-skabelon.ts')).goSkabelon('bekraeft'));
fs.writeFileSync(path.join(TMP, 'efter.body'), goSkabelon('bekraeft'));
for (const t of ['nulstil', 'mailskift']) fs.writeFileSync(path.join(TMP, `${t}.body`), goSkabelon(t));

const GO = `package main
import ("bytes"; "encoding/json"; "html/template"; "os"; "path/filepath")
func main() {
	dir := os.Args[1]
	cases := map[string]map[string]interface{}{}
	for _, s := range []string{"da", "sv", "en", "nb", "nn", ""} {
		for _, p := range []string{"ja", "nej", "falsk", "streng"} {
			d := map[string]interface{}{}
			if s != "" { d["sprog"] = s }
			switch p {
			case "ja": d["paamindelse"] = true
			case "falsk": d["paamindelse"] = false
			case "streng": d["paamindelse"] = "true"
			}
			cases[s+"/"+p] = d
		}
	}
	cases["nil/nej"] = nil
	ud := map[string]string{}
	for _, f := range []string{"foer", "efter", "nulstil", "mailskift"} {
		b, _ := os.ReadFile(filepath.Join(dir, f+".body"))
		tpl, err := template.New(f).Parse(string(b))
		if err != nil { ud[f+"/PARSEFEJL"] = err.Error(); continue }
		for n, data := range cases {
			var buf bytes.Buffer
			if err := tpl.Execute(&buf, map[string]interface{}{"SiteURL": "https://zeekr-garage.dk", "TokenHash": "abc123", "Data": data}); err != nil {
				ud[f+"|"+n] = "EXECFEJL: " + err.Error()
			} else { ud[f+"|"+n] = buf.String() }
		}
	}
	j, _ := json.Marshal(ud); os.Stdout.Write(j)
}
`;
fs.writeFileSync(path.join(TMP, 'main.go'), GO);
const res = JSON.parse(
  execFileSync('go', ['run', path.join(TMP, 'main.go'), TMP], { encoding: 'utf8', env: { ...process.env, GO111MODULE: 'off' } }),
);
for (const k of Object.keys(res)) tjek(`ingen parse/exec-fejl ${k}`, !/PARSEFEJL|EXECFEJL/.test(k + res[k]), res[k]);

const sprogFor = (s) => (['sv', 'en', 'nb'].includes(s) ? s : 'da');
const tekster = ALLE_SPROG.map((s) => ORDBOGER[s].mail.bekraeft.paamindelse);
tjek('påmindelse findes på alle sprog', tekster.every((t) => typeof t === 'string' && t.length > 40));
tjek('påmindelse nævner 7 på alle sprog', tekster.every((t) => /\b7\b/.test(t)));
tjek('ingen lange tankestreger', tekster.every((t) => !/[—–]/.test(t)));
tjek('ingen < > & (skabelonen escaper ikke)', tekster.every((t) => !/[<>&]/.test(t)));

for (const k of Object.keys(res)) {
  const [fil, kasus] = k.split('|');
  if (!kasus) continue;
  const [s, p] = kasus.split('/');
  const sp = s === 'nil' ? 'da' : sprogFor(s);
  const linje = ORDBOGER[sp].mail.bekraeft.paamindelse;
  const harLinje = res[k].includes(linje);
  const naermesteAndre = tekster.filter((t) => t !== linje).some((t) => res[k].includes(t));
  tjek(`${k}: ingen andet sprogs påmindelse`, !naermesteAndre);
  if (fil === 'efter') {
    const skal = p === 'ja' || p === 'streng';
    tjek(`${k}: påmindelse ${skal ? 'vises' : 'vises ikke'}`, harLinje === skal);
    if (skal) {
      tjek(`${k}: præcis én gang`, res[k].split(linje).length === 2);
      tjek(`${k}: link med token`, res[k].includes('token_hash=abc123') && res[k].includes('type=signup'));
      tjek(`${k}: resten = mailen før P79`, res[k].replace(/\n      <p style="margin:0 0 14px;padding[^\n]*<\/p>/, '') === res[`foer|${kasus}`]);
    } else {
      tjek(`${k}: byte-identisk med før P79`, res[k] === res[`foer|${kasus}`]);
    }
  } else if (fil !== 'foer') {
    tjek(`${k}: ingen påmindelse i ${fil}`, !harLinje);
  }
}

// --- Arbejderens indstilling ---------------------------------------------
const c = (v) => parsePaamindelse(v);
tjek('standard = fra', c(undefined).tilstand === 'fra' && c('').tilstand === 'fra' && c('fra').tilstand === 'fra');
tjek('vrøvl = fra', c('ja').tilstand === 'fra' && c('1').tilstand === 'fra');
tjek('til', c(' TIL ').tilstand === 'til');
const t = c('Pestell.Mathiasen+P79@gmail.com, ');
tjek('liste = kun', t.tilstand === 'kun' && t.kun.length === 1);
tjek('kun: testkontoen ja', maaFaaPaamindelse(t, 'pestell.mathiasen+p79@gmail.com'));
tjek('kun: store bogstaver ja', maaFaaPaamindelse(t, 'PESTELL.MATHIASEN+P79@GMAIL.COM'));
tjek('kun: andre nej', !maaFaaPaamindelse(t, 'pestell.mathiasen@gmail.com') && !maaFaaPaamindelse(t, 'x@y.dk'));
tjek('fra: ingen', !maaFaaPaamindelse(c('fra'), 'x@y.dk'));
tjek('til: alle', maaFaaPaamindelse(c('til'), 'x@y.dk'));

// --- Linjen ved Opret konto -------------------------------------------------
tjek('bekraeftSpam på alle sprog', ALLE_SPROG.every((s) => /spam|skräp|søppel/i.test(ORDBOGER[s].konto.bekraeftSpam)));
const lf = fs.readFileSync(path.join(ROD, 'components/LoginForm.tsx'), 'utf8');
tjek('vises kun ved Opret konto', /mode === 'opret' && <p[^>]*>\{k\.bekraeftSpam\}/.test(lf));

console.log(`${ok}/${ok + fejl} assertioner grønne.`);
process.exit(fejl ? 1 : 0);
