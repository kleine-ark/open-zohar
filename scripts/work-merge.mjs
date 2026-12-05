// Voegt afgeronde uitvoerbestanden (work/out/<deel>/<folio>.txt) samen tot vertaalbestanden per blok.
// Gebruik: node scripts/work-merge.mjs [--dry]  — alleen blokken waarvan alle foliobestanden aanwezig en geldig zijn.
import fs from 'node:fs';
import {normalize} from './work-normalize.mjs';
import {root,loadPages,folioParagraphs,sectionTitle,sourceSegments,ROMAN} from './work-lib.mjs';
const dry=process.argv.includes('--dry');
const blocks=JSON.parse(fs.readFileSync(root+'work/blocks.json','utf8'));
const folios=new Map(folioParagraphs(sourceSegments(loadPages())).map(f=>[f.volume+'/'+f.folio,f]));
const hebrew=/[֐-׿]/g;
export function parseOutput(text,folio) {
  const parts=text.split(/^=== /m).slice(1);
  const found=new Map();
  for(const part of parts) {
    const [head,...rest]=part.split('\n');
    const id=head.trim().split(/\s/)[0];
    const lines=rest.join('\n').split('\n');
    const nl=[],notes=[],unc=[];
    for(const line of lines) {
      const m=line.match(/^\s*-\s*(noot|twijfel)\s*:\s*(.*)$/i);
      if(m) (m[1].toLowerCase()==='noot'?notes:unc).push(m[2].trim());
      else if(line.trim()) nl.push(line.trim());
    }
    if(found.has(id)) throw Error('dubbele alinea '+id);
    found.set(id,{nl:normalize(nl.join(' ').replace(/\s+/g,' ').trim()),notes:notes.filter(Boolean),uncertainties:unc.filter(Boolean)});
  }
  const problems=[];
  const passages=[];
  let srcLen=0,nlLen=0,prevKind=null;
  for(const it of folio.items) {
    const key=folio.folio+'.'+it.n;
    let got=found.get(key);
    if(!it.text) got={nl:'(In de bron staat hier geen tekst.)',notes:[],uncertainties:[]};
    if(!got||!got.nl){problems.push('ontbreekt '+key);continue;}
    srcLen+=it.text.length;nlLen+=got.nl.length;
    if((got.nl.match(hebrew)||[]).length>60) problems.push('Hebreeuws in vertaling '+key);
    if(it.text.length>200&&got.nl.length/it.text.length<0.5) problems.push('te kort '+key+' ('+got.nl.length+'/'+it.text.length+')');
    if(/…\s*$|…$/.test(got.nl)&&false) problems.push('');
    const s=it.segment;
    const passage={id:String(it.n),nl:got.nl,notes:got.notes,uncertainties:got.uncertainties,sourceSegment:{file:s.file,pageId:s.pageId,revision:s.revision,section:s.section,occurrence:s.occurrence,paragraph:it.paragraph}};
    if(it.kind!==prevKind&&(prevKind!==null||it.kind!=='hoofdtekst')) passage.sectionTitle=sectionTitle(it.kind);
    prevKind=it.kind;
    passages.push(passage);
  }
  for(const id of found.keys()) if(!folio.items.some(it=>folio.folio+'.'+it.n===id)) problems.push('onbekende alinea '+id);
  if(srcLen&&nlLen/srcLen<0.9) problems.push('verhouding '+(nlLen/srcLen).toFixed(2));
  return {passages,problems,ratio:srcLen?nlLen/srcLen:0};
}
const report={merged:[],pending:[],bad:{}};
for(const b of blocks) {
  const file=root+'data/translations/zohar-'+ROMAN[b.volume].toLowerCase()+'-'+b.id.split('-')[1]+'.json';
  if(fs.existsSync(file)) {report.merged.push(b.id);continue;}
  const chapters=[];let ok=true;
  for(const f of b.folios) {
    const out=root+'work/out/'+ROMAN[b.volume]+'/'+f+'.txt';
    if(!fs.existsSync(out)){ok=false;continue;}
    const folio=folios.get(b.volume+'/'+f);
    let r;
    try{r=parseOutput(fs.readFileSync(out,'utf8'),folio);}catch(e){r={passages:[],problems:[e.message]};}
    if(r.problems.length){ok=false;report.bad[b.volume===1?'I':ROMAN[b.volume]+' '+f]=r.problems.slice(0,4);if(b.volume===1)report.bad['I '+f]=r.problems.slice(0,4);continue;}
    const hasMain=folio.items.some(i=>i.kind==='hoofdtekst');
    chapters.push({id:f,title:ROMAN[b.volume]+' '+f,volume:b.volume,completeFolio:true,...(hasMain?{}:{coverageNote:'Volledig bronfolio: de verworven grondtekst kent op deze zijde geen reguliere hoofdtekst, alleen de ingebedde sectie(s) die zijn vertaald; onafhankelijke vakredactie nog open.'}),passages:r.passages});
  }
  if(!ok){report.pending.push(b.id);continue;}
  if(!dry) fs.writeFileSync(file,JSON.stringify({version:1,status:'concept',license:'CC-BY-SA-4.0',volume:b.volume,chapters},null,2)+'\n');
  report.merged.push(b.id);
}
console.log(JSON.stringify({merged:report.merged.length,pending:report.pending.length,bad:report.bad},null,1));
