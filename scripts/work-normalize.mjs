// Vaste begrippen in de agentvertalingen herstellen (zie work/INSTRUCTIE.md): node scripts/work-normalize.mjs
import fs from 'node:fs';
import {root} from './work-lib.mjs';
export const RULES=[
  [/\bHEER\b/g,'JHWH'],
  [/\bhemelgewelf\b/g,'firmament'],[/\bHemelgewelf\b/g,'Firmament'],
  [/gezegd zij Hij/g,'gezegend zij Hij'],[/Gezegd zij Hij/g,'Gezegend zij Hij'],
  [/\bRabbi Jose\b/g,'Rabbi Josi'],[/\bRabbi Jochanan ben\b/g,'Rabbi Jochanan ben'],
  [/\bRabbi Sjemoën\b/g,'Rabbi Sjimon'],[/\bRabbi Simon\b/g,'Rabbi Sjimon'],[/\bRabbi Shimon\b/g,'Rabbi Sjimon'],
  [/\bRabbi Yehuda\b/g,'Rabbi Jehoeda'],[/\bRabbi Judah\b/g,'Rabbi Jehoeda'],[/\bRabbi Jehuda\b/g,'Rabbi Jehoeda'],
  [/\bShechina\b/g,'Sjechina'],[/\bSjechinah\b/g,'Sjechina']
];
export const normalize=text=>RULES.reduce((t,[re,to])=>t.replace(re,to),text);
if(process.argv[1]===new URL(import.meta.url).pathname) {
  let changed=0,files=0;
  for(const f of fs.readdirSync(root+'data/translations').filter(f=>/^zohar-(i|ii|iii)-\d{3}\.json$/.test(f))) {
    const p=root+'data/translations/'+f;
    const d=JSON.parse(fs.readFileSync(p,'utf8'));
    let touched=false;
    for(const ch of d.chapters) for(const ps of ch.passages) {
      const n=normalize(ps.nl);
      if(n!==ps.nl){ps.nl=n;changed++;touched=true;}
    }
    if(touched){fs.writeFileSync(p,JSON.stringify(d,null,2)+'\n');files++;}
  }
  console.log(JSON.stringify({passagesChanged:changed,files}));
}
