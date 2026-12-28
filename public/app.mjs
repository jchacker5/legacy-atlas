import {caseFile} from './local.mjs';
import {study} from './study.mjs';
import {birthClaims,birthLabel,timelineEvents,archiveData,comparison} from './review.mjs';
import {sample,records,initials,generations,parseGedcom} from './data.mjs';
const $=id=>document.getElementById(id), el=(tag,cls,txt)=>{let n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);return n};
const makeButton=(cls,txt,fn)=>{const n=el('button',cls,txt);n.type='button';n.addEventListener('click',fn);return n};
let people=sample, sources=records, imported=false, root='p1', selected='p4', view='wheel', detailTab='story', scale=1;
const labels={wheel:'Ancestry wheel',tree:'Family tree',ribbons:'Lineage ribbons',timeline:'Timeline',records:'Source library',places:'Places',summary:'Family story'};
const palette=['#8e9e89','#b09979','#a7a98d','#91a59c','#b2a188','#8b9aaf'];
const person=id=>people.find(p=>p.id===id);const record=id=>sources.find(r=>r.id===id);
function select(id){if(!person(id))return;selected=id;detailTab='story';renderProfile();if(view==='tree'||view==='ribbons'||view==='wheel')document.querySelectorAll('.node').forEach(n=>{n.classList.toggle('selected',n.dataset.id===selected);n.setAttribute('aria-pressed',String(n.dataset.id===selected))})}
function infoTitle(title,subtitle){let h=el('div');h.append(el('h2',null,title),el('p',null,subtitle));return h}
function modal(title,body,action){let target=$('modalBody');target.replaceChildren(infoTitle(title,body));if(action)target.append(action);$('modal').showModal();}
function openRecord(r){

 const b=el('div');b.append(el('span','pill',imported?'Imported record':'Fictional sample · '+r.confidence),el('h2',null,r.title),el('p',null,r.year+' · '+r.place+' · '+r.language),el('h3',null,'Transcription / record note'),el('p',null,r.excerpt));
 if(r.locator)b.append(el('p','chip',r.locator));
 if(r.confidence==='birth year disputed')b.append(el('p',null,'The two records give different birth years. Neither year has been accepted.'));
 if(r.translation)b.append(el('h3',null,'English translation'),el('p',null,r.translation));b.append(el('p','chip','This is an illustrative record, not a verified historical document.'));$('modalBody').replaceChildren(b);$('modal').showModal()}
function recordCard(r){let b=makeButton('record-card','',()=>openRecord(r));let t=el('span','record-thumb','▤');let d=el('span');d.append(el('b',null,r.title),el('small',null,r.year+' · '+r.kind+' · '+r.confidence));b.append(t,d);return b}

function showStudy(){
  if(imported || selected!=='p4') return;
  const p=person(selected);
  const evidence=caseFile(p,birthClaims(p,imported),sources,imported);
  if(evidence) study($('study'),evidence,id=>openRecord(record(id)),el,makeButton);
}
function renderProfile(){
 const p=person(selected);if(!p)return;
 const out=$('profile');out.replaceChildren();
 const heading=el('div','profile-heading'), av=el('div','avatar',initials(p.name)),name=el('div');name.append(el('h3',null,p.name),el('p',null,birthLabel(p,imported)+' – '+(p.death||'')+' · '+(p.place||'Place unknown')));heading.append(av,name);out.append(heading);
 let tabs=el('nav','detail-tabs');for(const [t,label] of [['story','Story'],['family','Family'],['sources','Sources'],['notes','Notes']]){let n=makeButton(t===detailTab?'active':'',label,()=>{detailTab=t;renderProfile()});n.setAttribute('aria-current',t===detailTab?'page':'false');tabs.append(n)}out.append(tabs);
 const claims=birthClaims(p,imported);
 if(claims.length && (detailTab==='story'||detailTab==='sources')) {
   if(caseFile(p,claims,sources,imported)) out.append(makeButton('study-open','Read evidence notes  ↗', showStudy));
   out.append(comparison(claims,record,openRecord,el,makeButton));
 }
 if(detailTab==='story'){
  if(!claims.length)out.append(el('span','chip',imported?'Imported · relationships unverified':p.sources.some(s=>record(s)?.confidence==='unconfirmed')?'Evidence needs review':'Illustrative family record'));out.append(el('p',null,p.story));
  out.append(el('h4',null,'Source records'));for(const id of p.sources||[]){let r=record(id);if(r)out.append(recordCard(r))}
  if(!p.sources?.length)out.append(el('p',null,'No linked evidence yet.'));
  out.append(el('h4',null,'Life events'),el('p',null,(p.birth||claims.length)?'Born '+birthLabel(p,imported)+' — '+(p.place||'location unknown'):'Birth date not recorded'));
  if(p.death)out.append(el('p',null,'Died '+p.death));
 }else if(detailTab==='family'){
  out.append(el('h4',null,'Parents'));let parents=p.parents.map(person).filter(Boolean);if(!parents.length)out.append(el('p',null,'No parents recorded.'));parents.forEach(q=>out.append(makeButton('record-card',q.name+' · '+spanYears(q),()=>select(q.id))));
  out.append(el('h4',null,'Children'));let children=people.filter(q=>q.parents.includes(p.id));if(!children.length)out.append(el('p',null,'No children recorded.'));children.forEach(q=>out.append(makeButton('record-card',q.name+' · '+spanYears(q),()=>select(q.id))));
 }else if(detailTab==='sources'){out.append(el('h4',null,'Evidence references'));p.sources.forEach(s=>{const r=record(s);if(r)out.append(recordCard(r))});if(!p.sources.length)out.append(el('p',null,'No evidence records imported.'));}else{out.append(el('h4',null,'Research notes'),el('p',null,imported?'This entry was imported directly from a family file. No source discovery or identity validation has been performed.':'Sample evidence is fictional. Compare disputed dates in Sources. Unconfirmed records may refer to someone else.'));}
}
function spanYears(p){return (birthClaims(p,imported).length?'Disputed':birthLabel(p,imported))+' – '+(p.death||'')}
function renderWheel(){
 const rows=generations(people,root),total=rows.flat().length;
 if(rows.length>4||total>15){$('content').append(el('p','wheel-notice','This large ancestry is best explored in the classic tree.'));renderGraph();return}
 const W=740,H=630,cx=W/2,cy=H/2,ns='http://www.w3.org/2000/svg';
 const canvas=el('div','canvas wheel-canvas'),outer=el('div'),inner=el('div','canvas-inner wheel-inner');
 outer.style.cssText='position:relative;width:'+W*scale+'px;height:'+H*scale+'px';
 inner.style.cssText='width:'+W+'px;height:'+H+'px;transform:scale('+scale+')';
 const svg=document.createElementNS(ns,'svg');svg.setAttribute('width',W);svg.setAttribute('height',H);svg.setAttribute('aria-hidden','true');svg.classList.add('edge');
 const shape=(tag,attributes)=>{let n=document.createElementNS(ns,tag);for(let[k,v]of Object.entries(attributes))n.setAttribute(k,String(v));svg.append(n);return n};
 const positions=new Map(),step=rows.length>1?Math.min(80,236/(rows.length-1)):0;
 rows.forEach((row,d)=>{if(d)shape('circle',{cx,cy,r:d*step,fill:'none',stroke:'#BDB7A1','stroke-opacity':'.55','stroke-width':1,'stroke-dasharray':'2 5'});row.forEach((p,i)=>{let a=-Math.PI+2*Math.PI*(i+.5)/row.length;positions.set(p.id,{x:cx+Math.cos(a)*d*step,y:cy+Math.sin(a)*d*step,d,i})})});
 rows.forEach(row=>row.forEach(p=>{const u=positions.get(p.id);p.parents.forEach(id=>{let v=positions.get(id);if(!v)return;let col=palette[v.i%palette.length];shape('path',{d:'M '+u.x+' '+u.y+' Q '+(u.x+v.x)/2+' '+v.y+' '+v.x+' '+v.y,fill:'none',stroke:col,'stroke-width':7,'stroke-opacity':'.36','stroke-linecap':'round'});shape('path',{d:'M '+u.x+' '+u.y+' Q '+(u.x+v.x)/2+' '+v.y+' '+v.x+' '+v.y,fill:'none',stroke:col,'stroke-width':1.3,'stroke-opacity':'.95'})})}));
 inner.append(svg);
 rows.forEach(row=>row.forEach(p=>{const v=positions.get(p.id),b=makeButton('node wheel-node'+(p.id===selected?' selected':''),'',()=>select(p.id));b.dataset.id=p.id;b.setAttribute('aria-pressed',String(p.id===selected));b.style.left=v.x+'px';b.style.top=v.y+'px';b.style.setProperty('--branch',palette[v.i%palette.length]);const av=el('span','avatar',initials(p.name)),info=el('div');info.append(el('b',null,p.name),el('small',null,spanYears(p)));b.append(av,info);inner.append(b)}));
 const plate=el('div','wheel-caption','FAMILY ATLAS / '+rows.length+' GENERATIONS');inner.append(plate);outer.append(inner);canvas.append(outer);$('content').append(canvas);
 const control=el('div','graph-tools');control.append(makeButton('','−',()=>{scale=Math.max(.5,scale-.15);renderView()}),el('span',null,Math.round(scale*100)+'%'),makeButton('','+',()=>{scale=Math.min(1.6,scale+.15);renderView()}),makeButton('','Fit',()=>{scale=Math.max(.5,Math.min(1,canvas.clientWidth/W));renderView()}),makeButton('','Home',()=>{root=imported?importRoot:sample[0].id;scale=1;renderView();select(root)}));$('content').append(control);
 if(scale===1&&canvas.clientWidth<W)canvas.scrollLeft=Math.max(0,(W-canvas.clientWidth)/2);
}
function renderGraph(){
 const content=$('content');const rows=generations(people,root);
 const W=Math.max(630,rows.length*162+24),H=Math.max(480,Math.max(...rows.map(x=>x.length),1)*66+66);
 const canvas=el('div','canvas');const outer=el('div');outer.style.width=(W*scale)+'px';outer.style.height=(H*scale)+'px';outer.style.position='relative';
 const inner=el('div','canvas-inner');inner.style.width=W+'px';inner.style.height=H+'px';inner.style.transform='scale('+scale+')';
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.classList.add('edge');svg.setAttribute('width',W);svg.setAttribute('height',H);svg.setAttribute('aria-hidden','true');
 let positions=new Map();rows.forEach((row,d)=>{let x=20+d*162;const gen=el('div','gen-label',d===0?'STARTING PERSON':d===1?'PARENTS':d===2?'GRANDPARENTS':'GENERATION '+(d+1));gen.style.left=x+'px';gen.style.top='14px';inner.append(gen);row.forEach((p,i)=>positions.set(p.id,{x,y:Math.max(45,(H-row.length*66)/2)+i*66,d,i}))});
 rows.forEach(row=>row.forEach(p=>{let u=positions.get(p.id);for(let id of p.parents){let v=positions.get(id);if(!v)continue;let path=document.createElementNS(ns,'path'),start=u.x+132,finish=v.x,cy=u.y+27,ey=v.y+27,mid=(start+finish)/2;path.setAttribute('d', 'M '+start+' '+cy+' C '+mid+' '+cy+', '+mid+' '+ey+', '+finish+' '+ey);path.setAttribute('fill','none');path.setAttribute('stroke',palette[v.i%palette.length]);path.setAttribute('stroke-width',view==='ribbons'?'11':'1.3');path.setAttribute('stroke-opacity',view==='ribbons'?'.60':'.92');svg.append(path)}}));
 inner.prepend(svg);
 rows.forEach(row=>row.forEach(p=>{let pos=positions.get(p.id);let n=makeButton('node'+(p.id===selected?' selected':''),'',()=>select(p.id));n.dataset.id=p.id;n.setAttribute('aria-pressed',String(p.id===selected));n.style.left=pos.x+'px';n.style.top=pos.y+'px';let a=el('span','avatar',initials(p.name));a.style.background=palette[pos.i%palette.length]+'44';let info=el('div');info.append(el('b',null,p.name),el('small',null,spanYears(p)));n.append(a,info);inner.append(n)}));
 outer.append(inner);canvas.append(outer);content.append(canvas);
 let control=el('div','graph-tools');control.append(makeButton('','−',()=>{scale=Math.max(.5,scale-.15);renderView()}),el('span',null,Math.round(scale*100)+'%'),makeButton('','+',()=>{scale=Math.min(1.6,scale+.15);renderView()}),makeButton('','Fit',()=>{scale=Math.max(.5,Math.min(1,canvas.clientWidth/W));renderView()}),makeButton('','Home',()=>{root=imported?importRoot:sample[0].id;scale=1;renderView();select(root)}));content.append(control);
}
let importRoot='p1';
function renderList(){
 let box=el('div','view-list');$('content').append(box);
 if(view==='timeline'){
  box.append(el('h3',null,'Lives across time'));
  let ev=timelineEvents(people,imported);
  ev.forEach(e=>{let d=el('div','event');d.append(el('small',null,e.year+' · '+e.label+(e.disputed?' disputed':'')),makeButton('',e.p.name,()=>select(e.p.id)),el('small',null,e.label==='Birth'?(e.p.place||'Place unknown'):'Location not recorded'));box.append(d)});
  if(!ev.length)box.append(el('p',null,'No dated events recorded.'));
 }else if(view==='records'){
  box.append(el('h3',null,'Original source library'),el('p',null,imported?'This GEDCOM import does not contain independently verified records.':'Explore fictional record cards and illustrative transcriptions. Each connection has a source label.'));
  sources.forEach(r=>box.append(recordCard(r)));
 }else if(view==='places'){
  box.append(el('h3',null,'Places in the family atlas'),el('p',null,'Explore birthplaces recorded in the archive. Locations are listed rather than inferred from coordinates.'));
  let groups=new Map();people.forEach(p=>{let k=p.place||'Unknown place';(groups.has(k)?groups.get(k):groups.set(k,[]).get(k)).push(p)});
  for(let [name,ps] of groups){let card=el('div','place-card');card.append(el('span','symbol','◎'));let d=el('div');d.append(el('strong',null,name),el('small',null,ps.length+' '+(ps.length===1?'person':'people')));let links=el('div');ps.forEach(p=>links.append(makeButton('soft',p.name,()=>select(p.id))));d.append(links);card.append(d);box.append(card)}
 }else{
  box.append(el('h3',null,imported?'Your imported family archive':'The Vale family story'));
  let nums=el('div','statrow');for(let [n,label] of [[people.length,'People'],[generations(people,root).length,'Generations shown'],[sources.length,'Source records'],[new Set(people.map(p=>p.place).filter(Boolean)).size,'Recorded places']]){let d=el('div','statbox');d.append(el('strong',null,n),el('small',null,label));nums.append(d)}box.append(nums);
  box.append(el('h3',null,'A living history'),el('p',null,imported?'The imported relationships reflect your GEDCOM file only. Check original evidence before accepting matches. Data is held only in this page session.':'This fictional family traces a path from Québec and the Atlantic coast through four generations. The archive demonstrates connections, source cards and uncertain identity matches; no real people or historical records are represented.'));
 }
}
function renderView(){ $('viewTitle').textContent=labels[view];$('content').replaceChildren();for(const b of document.querySelectorAll('#views button')){b.classList.toggle('active',b.dataset.view===view);b.setAttribute('aria-current',b.dataset.view===view?'page':'false')}if(view==='wheel')renderWheel();else if(view==='tree'||view==='ribbons')renderGraph();else renderList(); }
function clearSearch(){
 $('search').value='';
 $('searchResults').replaceChildren();
 $('searchResults').hidden=true;
}
function resetSample(){people=sample;sources=records;imported=false;root='p1';selected='p4';view='wheel';detailTab='story';scale=1;$('archiveTitle').textContent='The Vale family';$('archiveMeta').textContent='15 people · 17 sample records';$('status').textContent='Sample archive · evidence is illustrative';clearSearch();renderView();renderProfile();}
$('views').addEventListener('click',e=>{const b=e.target.closest('button[data-view]');if(b){view=b.dataset.view;renderView()}});
$('search').addEventListener('input',()=>{let val=$('search').value.trim().toLowerCase(),out=$('searchResults');out.replaceChildren();if(!val){out.hidden=true;return}out.hidden=false;people.filter(p=>p.name.toLowerCase().includes(val)||String(p.birth||'').includes(val)||birthClaims(p,imported).some(c=>String(c.value).includes(val))).slice(0,8).forEach(p=>out.append(makeButton('',p.name+' · '+spanYears(p),()=>{select(p.id);out.hidden=true;$('search').value='';if(window.innerWidth<861)document.querySelector('.detail').scrollIntoView({block:'nearest'})})));if(!out.childElementCount)out.append(el('p',null,'No matches.'));});
$('search').addEventListener('keydown',e=>{if(e.key==='Escape')$('searchResults').hidden=true;if(e.key==='Enter')$('searchResults').querySelector('button')?.click()});
$('focusBtn').addEventListener('click',()=>{root=selected;view='tree';scale=1;renderView()});
$('resetBtn').addEventListener('click',()=>{if(imported)modal('Return to sample?', 'This clears the imported working session. Export first if you want to keep it.',makeButton('primary','Return to fictional sample',()=>{$('modal').close();resetSample()}));else resetSample()});
function privacy(){modal('Your family, your data.','This is a public preview using fictional data. GEDCOM files are parsed entirely within this page, never uploaded or sent to an AI provider. No account, telemetry, live research, paid checkout or persistent storage is enabled. Close or refresh the tab to clear imported data. Only import information you’re authorized to use.')}
$('privacyBtn').onclick=$('footerPrivacy').onclick=privacy;
$('aboutBtn').onclick=()=>modal('History, connected.','Explore the tree or flowing lineages, follow people through time, and review evidence in the source library. A future research service could discover and translate records with citations and human review; that part is not live yet. This preview supports exploring a sample and importing a local GEDCOM.',makeButton('primary','Explore sample archive',()=>{$('modal').close();resetSample()}));
function newArchive(){modal('Start your archive','Bring a GEDCOM from your family tree. This preview parses it in memory on your device (up to 500 people), without uploads, accounts or payments. Live research and translation are not active.',makeButton('primary','Choose GEDCOM on this device',()=>{$('modal').close();$('gedcom').click()}))}
$('newBtn').onclick=$('importBtn').onclick=newArchive;
$('gedcom').addEventListener('change',async()=>{let f=$('gedcom').files[0];if(!f)return;try{if(f.size>1000000)throw new Error('Choose a GEDCOM under 1 MB.');let parsed=parseGedcom(await f.text());clearSearch();people=parsed.people;root=importRoot=parsed.rootId;selected=root;sources=[];imported=true;view='wheel';detailTab='story';scale=1;$('archiveTitle').textContent='Local family archive';$('archiveMeta').textContent=people.length+' imported people';$('status').textContent='Local import · unverified · no upload';renderView();renderProfile()}catch(e){modal('Could not open this file',String(e.message||'Try a valid GEDCOM.'))}finally{$('gedcom').value=''}});
$('exportBtn').onclick=()=>{const b=new Blob([JSON.stringify(archiveData(people,sources,imported),null,2)],{type:'application/json'});let u=URL.createObjectURL(b),a=el('a');a.href=u;a.download='legacy-family-archive.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
resetSample();
