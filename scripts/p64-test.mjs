// hurtig enhedstest af samlRaekker-logikken (kopi via transpile)
import fs from 'node:fs'; import ts from 'typescript';
let s = fs.readFileSync(new URL('../components/LinksVisning.tsx', import.meta.url),'utf8');
s = s.slice(s.indexOf('function samlRaekker'), s.indexOf('export default'));
const js = ts.transpileModule(s,{compilerOptions:{target:99}}).outputText;
const samlRaekker = new Function(js + '; return samlRaekker;')();
const M=(s)=>({slug:s,name:'Zeekr '+s});
const L=(id,navn,kilde,m)=>({id,navn,kilde,url:'u'+id,modeller:m.map(M)});
const g={links:[L(1,'Officiel modelside','zeekr.eu',['9x']),L(2,'Officiel modelside','zeekr.eu',['7gt']),L(3,'Connected','zeekr.eu',[]),L(4,'Officiel modelside','zeekr.eu',['7x']),L(5,'Fælge','a',[]),L(6,'Fælge','a',[]),L(7,'Udstyr','e',['7gt','x']),L(8,'Tekniske','e',['7gt'])]};
const r=samlRaekker(g,new Map([['9x',0],['7x',1],['7gt',2]]));
const ud=r.map(x=>x.slags==='varianter'?x.navn+':'+x.varianter.map(v=>v.model.slug).join(','):x.navn);
const forv=['Officiel modelside:9x,7x,7gt','Connected','Fælge','Fælge','Udstyr','Tekniske'];
console.log(JSON.stringify(ud)===JSON.stringify(forv)?'OK':'FEJL '+JSON.stringify(ud));
