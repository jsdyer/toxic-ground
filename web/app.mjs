import {folded,selectRows,quote} from './model.mjs';
import {config, details, columns, qualifies, extraTerms, sorts, spending} from './project.mjs?v=sites2';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const v=document.createElement(tag);if(text!==undefined)v.textContent=text;if(cls)v.className=cls;return v};
export {el};
function link(label,url){const a=el('a',label);a.href=url;return a}
export {link};
const map=L.map('map',{preferCanvas:true,scrollWheelZoom:false,zoomControl:true,maxZoom:18}).setView([49,-95],3);
const areas=L.layerGroup().addTo(map), marks=L.layerGroup().addTo(map);
const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'});
map.attributionControl.addAttribution('<a href="https://www.naturalearthdata.com/">Natural Earth</a>');
fetch('./basemap.json').then(r=>r.json()).then(data=>{
 const shape=L.geoJSON(data,{interactive:false,style:f=>({color:'#97ad9b',weight:1,fillColor:f.properties.country==='Canada'?'#dae1cc':'#e7e5d8',fillOpacity:1})});areas.addLayer(shape);shape.bringToBack();
}).catch(()=>{$('mapnote').textContent='The regional outline could not load. Street map and record lists are still available.'});
tiles.on('tileerror',()=>{$('mapnote').textContent='Some street tiles are unavailable. The regional outlines and record points remain available.'});
$('streets').onchange=()=>{if($('streets').checked){tiles.addTo(map);map.removeLayer(areas)}else{map.removeLayer(tiles);areas.addTo(map);areas.eachLayer(s=>s.bringToBack())}};
let records=[], filtered=[],selected=null,start=0,manifest, generation=0;
const defaultOrder=(a,b)=>a.title.localeCompare(b.title)||a.id.localeCompare(b.id);
const perPage=24;
const filters=['query','place','medium','kind','status','owner','extra','order'];
const workspace=document.querySelector('.workspace');
function reveal(){
 workspace.classList.add('selected');
 $('detail').focus({preventScroll:true});
 $('detail').scrollIntoView({block:'start'});
}
function reset(){
 for(const id of filters)$(id).value='';
 selected=null;
}
function shortcut(label,values){
 const b=el('button',label);
 b.onclick=()=>{reset();for(const [k,v] of Object.entries(values))$(k).value=v;render();showList();};
 $('shortcuts').append(b);
}
function shortcuts(){
 $('shortcuts').replaceChildren(el('strong','Start a new search here'));
 const places=new Map();
 for(const r of records)if(r.place)places.set(r.place,(places.get(r.place)||0)+1);
 for(const [place,n] of [...places].sort((a,b)=>b[1]-a[1]).slice(0,3))shortcut(place+' · '+n,{place});
 shortcut('Largest reported totals',{order:'spending',extra:'spending'});
 shortcut('Same step for 5+ years',{extra:'same',order:'streak'});
 if(records.some(r=>!r.geo))shortcut('Missing coordinates',{extra:'unknown'});
}
function options(id,list,first){
 const input=$(id);const current=input.value;
 input.replaceChildren(new Option(first,''),...Array.from(new Set(list.filter(Boolean))).sort((a,b)=>a.localeCompare(b)).map(x=>new Option(x,x)));
 if([...input.options].some(x=>x.value===current))input.value=current;
}
function gridMarkers(){
 marks.clearLayers();const bins=new Map(),bounds=map.getBounds().pad(.1), zoom=map.getZoom();
 for(const r of filtered){
  if(!r.geo||!bounds.contains(r.geo))continue;
  const p=map.project(r.geo,zoom),cell=zoom<12?44:20,key=Math.floor(p.x/cell)+','+Math.floor(p.y/cell);
  if(!bins.has(key))bins.set(key,[]);bins.get(key).push(r);
 }
 for(const group of bins.values()){
  const first=group[0],cluster=group.length>1, marker=L.circleMarker(first.geo,{radius:cluster?Math.min(18,8+Math.log2(group.length)*1.7):6,weight:2,color:'#fffdf4',fillColor:cluster?'#28554e':'#ac4c23',fillOpacity:.94}).addTo(marks);
  marker.bindTooltip(el('span',cluster?group.length+' records':first.title));
  marker.on('click',()=>{
   if(cluster&&zoom<17){map.fitBounds(group.map(x=>x.geo),{padding:[40,40],maxZoom:zoom+3});return}
   if(cluster){
    const div=el('div');div.append(el('strong',group.length+' records here'));const box=el('div',undefined,'map-group');div.append(box);
    for(const row of group){const b=el('button',row.title);b.onclick=()=>{map.closePopup();pick(row,false);reveal()};box.append(b)}marker.bindPopup(div).openPopup();
   } else {pick(first,false);reveal();}
  });
 }
}
map.on('moveend zoomend',gridMarkers);
function frame(){
 const pts=filtered.filter(x=>x.geo).map(x=>x.geo);
 if(pts.length)map.fitBounds(pts,{padding:[24,24],maxZoom:12});
 else map.setView(config.center,config.zoom);
 gridMarkers();
}
// Load the public marine index once. No site ID is sent to filter it.
const placeKey=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'").toLowerCase().trim().replace(/\s+/g,' ');
let marineIndex;
async function marineLinks(row,box){
 if(!row.place || !['BC','NL','NS','NB','ON','QC','NU'].includes(row.group))return;
 try {
  marineIndex??=read('/spillledger/data/places.json');
  const index=await marineIndex;
  const key=placeKey(row.place);
  const matches=index.incidents.filter(r=>r.region===row.group &&
   (placeKey(r.place)===key || placeKey(r.place.split(',').at(-1))===key));
  if(!matches.length)return;
  const params=new URLSearchParams({region:row.group,place:row.place,site:row.id});
  box.className='marine-context';
  box.append(el('h3','Marine claims in the same area'),
    el('p','Spill Ledger records compensation cases, including preventive responses. The place name alone cannot connect a case to this site, identify a contaminant source or reconcile spending.'),
    link('Compare records for '+row.place+' →','/spillledger/shared-places/?'+params));
  const list=el('ul');
  for(const r of matches){
   const li=el('li');
   li.append(link(r.name+' · '+r.date,'/spillledger/?incident='+encodeURIComponent(r.key)+'#detail'),
     document.createTextNode(' · '+r.place+(placeKey(r.place)===key?' (full place label)':' (last part of the location)')));
   list.append(li);
  }
  box.append(list,el('small',index.report+' Fund report · checked '+index.retrieved+' UTC'));
 } catch { /* The independent marine archive may be offline. Keep the site usable. */ }
}
function showList(){
 const first=$('recordlist').querySelector('button');
 if(first){first.focus({preventScroll:true});$('list').scrollIntoView({block:'start'});}
 else $('query').focus();
}
function find(){
 if(filtered.length===1)reveal();
 else showList();
}
$('find').onclick=find;
$('query').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)find()};
function pick(row,move=true){
 selected=row;$('detail').replaceChildren();
 if(row){const d=$('detail');const h=el('h2',row.title);d.append(el('p',row.kind+' · '+row.status,'eyebrow'),h,el('p',[row.place,row.province].filter(Boolean).join(', '),'subtitle'));const actions=el('div',undefined,'record-actions');
  actions.append(link('Link to this site','./?region='+row.group+'&id='+encodeURIComponent(row.id)+'#detail'),link('Regional guide','./regions/'+row.group.toLowerCase()+'/'));
  if(row.place)actions.append(link('More in '+row.place,'./?region='+row.group+'&place='+encodeURIComponent(row.place)+'#filters'));
  actions.append(link('Federal source dataset',manifest.sources[0].url),link('Back to results','#list'));
  const total=el('div',undefined,'spending');
  total.append(el('span','Reported spending · CAD'),el('strong',spending(row)));
  if(row.years.some(y=>y.slice(2,6).some(v=>v==null)))total.append(el('small','Some amounts are unreported.'));
  const info=el('details'),marine=el('div');
  info.append(el('summary','Site description & management'));
  if(row.geo){
   const view=link('Show on map','#map');
   view.onclick=()=>{map.setView(row.geo,Math.max(12,map.getZoom()));gridMarkers()};
   actions.prepend(view);
  }
  d.append(total,el('small','Site '+row.id+' · Inventory retrieved '+manifest.retrieved),
    el('p','A federal record alone cannot establish exposure.','hint'),actions,info);
  details(row,d,info);
  d.append(marine,link('Search again','#filters'));
  void marineLinks(row,marine);
  if(move&&row.geo){map.setView(row.geo,Math.max(12,map.getZoom()));gridMarkers()}
 }else{
  $('detail').append(el('p','No matches. Try a shorter name or reset the filters.'));
  if($('region').value!=='all'&&$('query').value.trim()){
   const all=el('button','Search all Canada for “'+$('query').value.trim()+'”');
   all.onclick=()=>{
    const value=$('query').value;
    reset();$('query').value=value;$('region').value='all';
    $('query').focus();region().catch(fail);
   };
   $('detail').append(all);
  }
 }
 drawList();const u=new URL(location.href);if(row)u.searchParams.set('id',row.id);else u.searchParams.delete('id');for(const id of filters){const key=id==='query'?'q':id,val=$(id).value;if(val)u.searchParams.set(key,val);else u.searchParams.delete(key)}history.replaceState(null,'',u);
}
function drawList(){
 const wrap=$('recordlist');wrap.replaceChildren();
 for(const row of filtered.slice(start,start+perPage)){
  const li=el('li'),btn=el('button');btn.type='button';btn.className=row.id===selected?.id?'active':'';
  btn.setAttribute('aria-pressed',String(row.id===selected?.id));btn.append(el('strong',row.title),el('small',[row.place,row.province].filter(Boolean).join(' · ')));btn.append(el('small',row.status+' · '+spending(row),'list-status'));btn.onclick=()=>{pick(row);reveal()};li.append(btn);wrap.append(li)
 }
 $('paging').textContent=filtered.length?(start+1)+'–'+Math.min(start+perPage,filtered.length)+' of '+filtered.length.toLocaleString('en-CA'):'0 results';
 $('prev').disabled=start===0;$('next').disabled=start+perPage>=filtered.length;
}
function render(fit=true,preferred){
 const old=selected?.id;
 filtered=selectRows(records,$('query').value,$('kind').value,$('status').value,$('owner').value,r=>(!$('place').value||r.place===$('place').value)&&(!$('medium').value||r.media.some(pair=>pair[1]===$('medium').value))&&qualifies(r,$('extra').value));
 const order=sorts.find(x=>x[0]===$('order').value);
 if(order?.[2])filtered.sort((a,b)=>order[2](a,b)||defaultOrder(a,b));
 start=0;
 const choice=preferred?filtered.find(r=>r.id===preferred):filtered.find(r=>r.id===old)||filtered[0];
 if(choice){start=Math.floor(filtered.indexOf(choice)/perPage)*perPage;}
 $('count').textContent=filtered.length.toLocaleString('en-CA')+' matching records · '+filtered.filter(x=>x.geo).length.toLocaleString('en-CA')+' mapped';
 workspace.classList.toggle('selected',Boolean(preferred)||filtered.length<=1);
 const active=filters.slice(1).map($).filter(x=>x.value).map(x=>x.selectedOptions[0].textContent);
 $('active').textContent=active.length?' · '+active.join(' · '):'';
 $('find').disabled=!filtered.length;
 pick(choice,false);if(preferred&&!choice)$('detail').replaceChildren(el('h2','Record unavailable'),el('p','This record ID is absent from the selected region or current filters. Clear filters or select a listed record.'));if(fit)frame();if(preferred&&choice?.geo&&location.hash==='#detail')map.setView(choice.geo,12);$('export').disabled=!filtered.length;
}
async function read(file){const r=await fetch(file);if(!r.ok)throw Error('Record file failed');return r.json()}
async function region(preferred, initial){
 const version=++generation; const g=$('region').value;
 $('count').textContent=g==='all'?'Loading all 13 regions…':'Loading regional records…';
 $('find').disabled=$('export').disabled=true;
 $('shortcuts').replaceChildren();
 records=[];filtered=[];marks.clearLayers();$('recordlist').replaceChildren();$('detail').replaceChildren();
 const groups=g==='all'?manifest.groups:[g];
 let data;
 try{data=(await Promise.all(groups.map(k=>read('./data/'+k+'.json')))).flat();}
 catch(error){if(version===generation)throw error;return;}
 if(version!==generation)return;
 records=data.map(r=>({...r,search:folded([r.title,r.province,r.place,r.address,r.id,r.property,r.kind,r.status,r.owner,...extraTerms(r)].join(' '))})).sort((a,b)=>a.title.localeCompare(b.title)||a.id.localeCompare(b.id));
 options('place',records.map(r=>r.place),'Every place');
 options('medium',records.flatMap(r=>r.media.map(pair=>pair[1])),'Every medium');
 shortcuts();
 options('kind',records.map(r=>r.kind),config.allKind);options('owner',records.map(r=>r.owner),config.allOwner);options('status',records.map(r=>r.status),config.allStatus);
 if(initial)for(const k of filters.slice(1)){const val=initial.get(k);if([...$(k).options].some(o=>o.value===val))$(k).value=val}
 if(initial&&filters.slice(1).some(id=>$(id).value))$('refine').open=true;
 const u=new URL(location.href);u.searchParams.set('region',g);history.replaceState(null,'',u);render(true,preferred);
}
function fail(){ records=[];render();$('count').textContent='The record file could not load. Reload this page to try again.'; }
$('region').onchange=()=>{reset();region().catch(fail)};
$('query').oninput=()=>render();
for(const id of filters.slice(1))$(id).onchange=()=>{selected=null;render()};
$('clear').onclick=()=>{reset();render();$('refine').open=false;$('query').focus()};
$('prev').onclick=()=>{start=Math.max(0,start-perPage);drawList()};$('next').onclick=()=>{start+=perPage;drawList()};
$('frame').onclick=frame;
$('export').onclick=()=>{
 const fields=columns(), text=[fields.map(f=>quote(f[0])),...filtered.map(r=>fields.map(f=>quote(f[1](r))))].map(row=>row.join(',')).join('\r\n');
 const href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));const a=link('Download',href);a.download=config.slug+'-'+$('region').value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(href),3000)
};
async function startApp(){
 manifest=await read('./data/status.json');
 const qs=new URLSearchParams(location.search);
 $('region').add(new Option('All Canada','all'));
 for(const g of manifest.groups)$('region').add(new Option(manifest.regions[g].name,g));
 $('region').value=['all',...manifest.groups].includes(qs.get('region'))?qs.get('region'):config.defaultGroup;
 $('order').replaceChildren(...sorts.map(([v,l])=>new Option(l,v)));
 $('extra').replaceChildren(...config.extras.map(([v,l])=>new Option(l,v)));
 $('retrieved').textContent='Retrieved '+manifest.retrieved+' · '+manifest.count.toLocaleString('en-CA')+' federal sites · '+manifest.mapped.toLocaleString('en-CA')+' mapped · fiscal records from '+manifest.firstFiscal+' to '+manifest.lastFiscal;
 const excluded=Object.values(manifest.excluded||{}).reduce((n,v)=>n+v,0);
 $('coverage').textContent=excluded.toLocaleString('en-CA')+' source records without a recognized Canadian province or territory are outside this selection. Sites without coordinates still appear in the list and CSV.';
 for(const s of manifest.sources)$('sources').append(link(s.name,s.url),link('Download the official inventory (ZIP)',s.download));
 $('query').value=qs.has('q')?qs.get('q'):(qs.has('id')?'':config.defaultQuery);
 await region(qs.get('id')||(!qs.size?'38433001':null),qs);
 if(!qs.size&&selected)$('detail').prepend(el('small','Example site','example-label'));
 if(location.hash==='#detail')reveal();
 else if(['#filters','#map','#list'].includes(location.hash))$(location.hash.slice(1)).scrollIntoView();
}
startApp().catch(fail);
