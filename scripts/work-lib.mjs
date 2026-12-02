// Gedeelde hulpfuncties voor het vertaalwerk: bronsegmenten, alineanummering per foliozijde en Nederlandse sectietitels.
import fs from 'node:fs';
import {sourceSegments,plainSource,ROMAN} from './source-segments.mjs';
export const root=new URL('../',import.meta.url).pathname;
export function loadPages() {
  const pages=[];
  for(const file of fs.readdirSync(root+'data/sources').filter(f=>/^containers-\d+\.json$/.test(f)).sort()) {
    const data=JSON.parse(fs.readFileSync(root+'data/sources/'+file,'utf8'));
    for(const page of data.query.pages) {
      const rev=page.revisions?.[0];
      if(rev) pages.push({file:'data/sources/'+file,page,rev,content:rev.slots.main.content});
    }
  }
  return pages;
}
const TITLES={'תוספתא':'Tosefta','מתניתין':'Matnitin','סתרי תורה':'Sitre Tora','מדרש הנעלם':'Midrasj ha-Ne’elam','רעיא מהימנא':'Raja Mehemna','רע"מ':'Raja Mehemna','רזא דרזין':'Raza de-Razin','ד"א':'Davar acher'};
export function sectionTitle(kind) {
  if(kind==='hoofdtekst') return 'Hoofdtekst';
  if(TITLES[kind]) return TITLES[kind];
  if(/רע"מ|רעיא מהימנא/.test(kind)) return 'Raja Mehemna';
  return 'Hoofdtekst · '+kind;
}
// Per foliozijde: lijst van {id:'12a.3', segment, paragraph, kind, text} in bronvolgorde.
export function folioParagraphs(segments) {
  const byFolio=new Map();
  for(const s of segments) {
    const key=s.volume+'/'+s.folio;
    if(!byFolio.has(key)) byFolio.set(key,{volume:s.volume,folio:s.folio,items:[]});
    const entry=byFolio.get(key);
    s.paragraphs.forEach((raw,i)=>entry.items.push({n:entry.items.length+1,segment:s,paragraph:i+1,kind:s.kind,raw,text:plainSource(raw)}));
  }
  return [...byFolio.values()].sort((a,b)=>a.volume-b.volume||parseInt(a.folio)-parseInt(b.folio)||a.folio.localeCompare(b.folio));
}
export function loadTranslations() {
  const dir=root+'data/translations/';
  return fs.readdirSync(dir).filter(f=>f.endsWith('.json')).sort().map(f=>JSON.parse(fs.readFileSync(dir+f,'utf8')));
}
export {sourceSegments,plainSource,ROMAN};
