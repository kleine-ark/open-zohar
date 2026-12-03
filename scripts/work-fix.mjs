// Herverdeelt alinea's die een agent in het bestand van een andere foliozijde schreef: node scripts/work-fix.mjs
import fs from 'node:fs';
import {root} from './work-lib.mjs';
const dirs=['I','II','III'];
for(const d of dirs) {
  const dir=root+'work/out/'+d+'/';
  if(!fs.existsSync(dir)) continue;
  const sections=new Map(); // folio -> Map(id -> {text,own})
  for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.txt'))) {
    const own=f.replace(/\.txt$/,'');
    for(const part of fs.readFileSync(dir+f,'utf8').split(/^=== /m).slice(1)) {
      const id=part.split('\n')[0].trim().split(/\s/)[0];
      const folio=id.split('.')[0];
      if(!sections.has(folio)) sections.set(folio,new Map());
      const m=sections.get(folio);
      if(!m.has(id)||(folio===own&&!m.get(id).own)) m.set(id,{text:part,own:folio===own});
    }
  }
  let moved=0;
  for(const [folio,m] of sections) {
    const body=[...m.entries()].sort((a,b)=>Number(a[0].split('.')[1])-Number(b[0].split('.')[1])).map(([,v])=>'=== '+v.text.trimEnd()+'\n').join('');
    const file=dir+folio+'.txt';
    const prev=fs.existsSync(file)?fs.readFileSync(file,'utf8'):'';
    if(prev!==body){fs.writeFileSync(file,body);moved++;}
  }
  console.log(d,'herschreven',moved);
}
