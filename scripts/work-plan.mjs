// Maakt vertaalblokken voor de nog onvertaalde foliozijden: node scripts/work-plan.mjs [maxFolios] [maxChars]
import fs from 'node:fs';
import {root,loadPages,loadTranslations,folioParagraphs,sectionTitle,sourceSegments,ROMAN} from './work-lib.mjs';
const maxFolios=Number(process.argv[2]||10), maxChars=Number(process.argv[3]||26000);
const done=new Set();
for(const tr of loadTranslations()) for(const ch of tr.chapters) done.add((ch.volume||tr.volume||1)+'/'+ch.id);
const folios=folioParagraphs(sourceSegments(loadPages())).filter(f=>!done.has(f.volume+'/'+f.folio));
const blocks=[];
let current=null;
for(const f of folios) {
  const size=f.items.reduce((n,i)=>n+i.text.length,0);
  if(!current||current.volume!==f.volume||current.folios.length>=maxFolios||current.chars+size>maxChars) {
    current={volume:f.volume,folios:[],chars:0};blocks.push(current);
  }
  current.folios.push(f);current.chars+=size;
}
fs.mkdirSync(root+'work/tasks',{recursive:true});
const index=[];
blocks.forEach((b,i)=>{
  const id=ROMAN[b.volume]+'-'+String(i+1).padStart(3,'0');
  const first=b.folios[0].folio,last=b.folios.at(-1).folio;
  let out='BLOK '+id+' — Zohar '+ROMAN[b.volume]+', foliozijden '+first+'–'+last+'\n';
  for(const f of b.folios) {
    out+='\n#### FOLIO '+f.folio+' → schrijf naar work/out/'+ROMAN[b.volume]+'/'+f.folio+'.txt\n';
    for(const it of f.items) out+='=== '+f.folio+'.'+it.n+' | '+sectionTitle(it.kind)+'\n'+it.text+'\n';
  }
  fs.writeFileSync(root+'work/tasks/'+id+'.txt',out);
  index.push({id,volume:b.volume,folios:b.folios.map(f=>f.folio),chars:b.chars,paragraphs:b.folios.reduce((n,f)=>n+f.items.length,0)});
});
fs.writeFileSync(root+'work/blocks.json',JSON.stringify(index,null,1));
const per={};for(const b of index){per[b.volume]=(per[b.volume]||0)+1;}
console.log('folios',folios.length,'blokken',index.length,per,'tekens',index.reduce((n,b)=>n+b.chars,0));
