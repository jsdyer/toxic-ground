import {facts,tabular,href,node,primaryColumns} from './view.mjs';
import {knownSum,currency,stepStreak,annualTotals} from './model.mjs';
export const config={slug:'toxic-ground',defaultGroup:'NS',defaultQuery:'',center:[47,-82],zoom:4,allKind:'Every classification',allStatus:'Every site status',allOwner:'All custodians',extras:[['','Every site'],['trend','At least ten fiscal years'],['same','Same step in 5+ consecutive fiscal years'],['spending','Recorded spending above zero'],['unknown','Without a map position']]};
const stepLabels=['','Identify suspected site','Review site history','Initial testing','Classify site','Detailed testing','Reclassify site','Develop strategy','Implement strategy','Confirmatory sampling and reporting','Long-term monitoring'];
const amount=v=>v==null?'—':currency(v/100);
const totals=new WeakMap(),streaks=new WeakMap();
function total(r){
 if(!totals.has(r))totals.set(r,knownSum(r.years.flatMap(y=>y.slice(2,6))));
 return totals.get(r);
}
function streak(r){
 if(!streaks.has(r))streaks.set(r,stepStreak(r.years));
 return streaks.get(r);
}
export function qualifies(r,k){
 if(k==='trend')return new Set(r.years.map(y=>y[0]).filter(Boolean)).size>=10;
 if(k==='same')return streak(r)>=5;
 if(k==='spending')return total(r)>0;
 return k!=='unknown'||!r.geo;
}
export const extraTerms=r=>[...r.media.flat(),...r.strategy];
export function propertyLink({group,property}){
 if(!/^\d{5}$/.test(property)||property==='00000')return null;
 return 'https://coolcode.ca/federal-property-atlas/compare/?'+new URLSearchParams({region:group,property})+'#results';
}
export const spending=r=>total(r)===null?'No amount reported':amount(total(r));
export function details(r,d,info=d){
 facts(info,[['Federal site ID',r.id],['Custodian',r.owner],['Record modified',r.updated],['Reported expenditures across fiscal records',amount(total(r))],['Consecutive fiscal years reporting the latest step',stepStreak(r.years)||'Unavailable'],['Management strategies',r.strategy.join(' · ')]]);
 if(r.description)info.append(node('p',r.description));
 tabular(d,'Recorded contaminants and media',['Contaminant','Medium'],r.media);
 const annual=annualTotals(r.years);
 if(annual.length){
  d.append(node('h3','Reported spending by fiscal year'),node('p','Each bar combines the available amounts across organizations. The scale uses this site’s largest absolute annual total. Missing years are omitted. Step numbers refer to the highest completed step each organization reported.'));
  const chart=node('div','');chart.className='annual';
  const scale=Math.max(1,...annual.map(y=>Math.abs(y.total??0)));
  for(const y of annual){
   const row=node('div',''),track=node('span',''),fill=node('span','');
   fill.style.width=(Math.abs(y.total??0)/scale*100)+'%';
   track.className='track';track.append(fill);
   row.append(node('span',y.year),track,node('span',amount(y.total)+(y.partial?' *':'')),node('small',y.steps?'Step '+y.steps:'No step'));
   chart.append(row);
  }
  d.append(chart);
  if(annual.some(y=>y.partial))d.append(node('small','* At least one spending field was blank. The total includes the available figures.'));
 }
 const history=node('details');
 history.append(node('summary','Fiscal history · '+r.years.length+' rows'));d.append(history);
 tabular(history,'Fiscal history',['Fiscal year','Highest completed step','Assessment','Remediation','Care & maintenance','Monitoring','Reporting org.'],r.years.map(y=>[y[0],y[1]?(y[1]+' '+(stepLabels[Number(y[1])]||'')):'—',...y.slice(2,6).map(amount),y[6]]));
 const url=propertyLink(r);
 if(url){
  href(d,'Look up property '+r.property+' in Federal Property Atlas',url);
  d.append(node('small','Older site records may have no matching parcel in the current directory.'));
 }else if(r.property)d.append(node('p','The inventory gives '+r.property+' as the property number. This value cannot identify a directory parcel.'));
 href(d,'Read the federal ten-step framework','https://www.canada.ca/en/environment-climate-change/services/federal-contaminated-sites/publications/decision-making-framework-version-4-1.html');
}
export const columns=()=>[...primaryColumns,['Property number',r=>r.property],['Fiscal rows',r=>r.years.length],['Reported expenditures CAD',r=>{const v=total(r);return v===null?'':(v/100).toFixed(2)}],['Source record modified',r=>r.updated]];

export const sorts=[['','Site name'],['spending','Highest reported spending',(a,b)=>(total(b)??-1)-(total(a)??-1)],['streak','Longest repeated latest step',(a,b)=>streak(b)-streak(a)]];
