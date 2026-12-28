import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
import {setImmediate as tick} from 'node:timers/promises';
import {caseFile,topics,checkSelection,suggest} from '../public/local.mjs';

const html=readFileSync(new URL('../Legacy-Atlas-offline.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]+?)<\/script>/)[1];
const digest=s=>createHash('sha256').update(s).digest('hex');
console.log('Preview SHA-256',digest(html));
const context={};
runInNewContext(script.split('function birthClaims')[0]+';globalThis.fixture={sample,records,sampleConflicts}})();',context);
const {sample, records, sampleConflicts:claims}=structuredClone(context.fixture);
const person=sample.find(p=>p.id==='p4');
const evidence=caseFile(person,claims,records,false);
const mock=(reply='["s4","s5"]',state='available')=>{
  const calls=[];
  const model={
    async availability(options){calls.push(['check',options]);return state},
    async create(options){calls.push(['create',options]);return {
      async prompt(input,params){
        calls.push(['prompt',input,params]);
        return typeof reply==='function'?reply():reply;
      },
      destroy(){calls.push(['destroy'])}
    }}
  };
  return {isSecureContext:true,LanguageModel:model,
    navigator:{userAgentData:{mobile:false,brands:[{brand:'Google Chrome',version:'148'}]}},calls};
};
const signal=()=>new AbortController().signal;
test('bundle matches adapter, UI and styles, has a pinned script and no remote assets or transport',()=>{
  for(const name of ['local.mjs','study.mjs','study.css']){
    const body=readFileSync(new URL('../public/'+name,import.meta.url),'utf8').replace(/^import .*;$/gm,'').replace(/^export /gm,'');
    assert.ok(html.includes(body));
  }
  assert.ok(html.includes("script-src 'sha256-"+createHash('sha256').update(script).digest('base64')+"'"));
  assert.match(html,/connect-src 'none'/);
  assert.doesNotMatch(html,/\b(?:src|href)="(?!data:|#)|@import|url\(https?:|\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|EventSource|indexedDB)\b/);
});
test('the pinned Atlas sample supplies 15 people, 17 records, and both matching citations',()=>{
  assert.equal(sample.length,15);
  assert.equal(records.length,17);
  assert.equal(person.birth,null);
  assert.deepEqual(evidence.map(r=>r.value),[1924,1926]);
  for(const r of evidence){
    assert.equal(records.find(rec=>rec.id===r.id).excerpt,r.quote);
    assert.equal(claims.find(c=>c.value===r.value).citations[0].locator,r.locator);
  }
  assert.deepEqual(caseFile(person,[...claims].reverse(),records,false),evidence);
});
test('import collisions, unexpected records, altered claims and missing sources fail closed',()=>{
  for(const imported of [true,null,undefined,0])assert.equal(caseFile(person,claims,records,imported),null);
  for(const alter of [
    (p,c,r)=>p.birth=1924,(p,c,r)=>p.id='p5',(p,c,r)=>p.name='Not Arthur',
    (p,c,r)=>c[0].status='accepted',(p,c,r)=>c[0].citations[0].recordKey='s5',
    (p,c,r)=>c[0].citations[0].sourceSha256='x',(p,c,r)=>c[1].citations[0].quote='x',
    (p,c,r)=>c.pop(),(p,c,r)=>r[3].locator='unknown',(p,c,r)=>r[4].excerpt='injected text',
    (p,c,r)=>r.splice(3,1),(p,c,r)=>r.push(r[3])
  ]){const args=structuredClone([person,claims,records]);alter(...args);assert.equal(caseFile(...args,false),null)}
});
test('unsupported citations, markup, prose, wrong topic and picking a birth winner are rejected',()=>{
  for(const raw of ['["s4"]','["s5"]','["s4","s4"]','["s4","s5","s9"]','[4,5]','[]','{}','null',
    '["s4","s5","s5"]','["s4","s6"]','["s4","s5"] is true','<img>',' '.repeat(180)+'["s4","s5"]',
    '{"year":1924,"ids":["s4","s5"]}',undefined,['s4','s5']]) assert.equal(checkSelection(raw,'birth'),null);
  assert.equal(checkSelection('["s4"]','marriage'),null);
  assert.equal(checkSelection('["s5"]','work'),null);
  assert.deepEqual(checkSelection('["s5","s4"]','birth'),['s4','s5']);
});
test('no usable model, unapproved context, unverified evidence or pre-cancel means no model call',async()=>{
  for(const change of [x=>delete x.LanguageModel,x=>x.navigator.userAgentData.mobile=true,x=>x.isSecureContext=false,
    x=>x.navigator.userAgentData.brands[0].brand='Unknown',x=>x.navigator.userAgentData.brands[0].version='147']){
    const env=mock();change(env);
    assert.equal((await suggest('birth',evidence,signal(),env)).state,'unavailable');
    assert.deepEqual(env.calls,[]);
  }
  const env=mock();
  assert.equal((await suggest('birth',structuredClone(evidence),signal(),env)).state,'rejected');
  assert.equal((await suggest('birth',evidence,AbortSignal.abort(),env)).state,'cancelled');
  assert.deepEqual(env.calls,[]);
});
for(const state of ['downloadable','downloading','unavailable','unknown']){
  test('MOCK availability '+state+' never starts creation, download or prompt',async()=>{
    const env=mock('',state);
    const result=await suggest('birth',evidence,signal(),env);
    assert.equal(result.state,state==='unknown'?'unavailable':state);
    assert.deepEqual(env.calls.map(c=>c[0]),['check']);
  })
}
test('MOCK each topic uses only the approved excerpts and yields a review-only citation set',async()=>{
  for(const [key,topic] of Object.entries(topics)){
    const env=mock(JSON.stringify(topic.ids));
    assert.deepEqual(await suggest(key,evidence,signal(),env),{state:'draft',ids:topic.ids});
    assert.deepEqual(env.calls.map(c=>c[0]),['check','create','prompt','destroy']);
    const [,text,options]=env.calls[2];
    assert.equal(options.signal,env.calls[1][1].signal);
    assert.deepEqual(options.responseConstraint.items.enum,['s4','s5']);
    assert.deepEqual(JSON.parse(text.split('\n').at(-1)),evidence.map(({id,quote})=>({id,quote})));
    assert.ok(!text.includes('Eleanor'));
  }
});
test('MOCK unsupported reply and thrown error are contained, session destroyed',async()=>{
  for(const [reply,state] of [['["s5"]','rejected'],[()=>{throw Error('private')},'error']]){
    const env=mock(reply);assert.deepEqual(await suggest('birth',evidence,signal(),env),{state});
    assert.equal(env.calls.at(-1)[0],'destroy');
  }
});
test('MOCK timeout and user cancellation stop even a non-cooperative model',async()=>{
  for(const [manual,state] of [[true,'cancelled'],[false,'timeout']]){
    const c=new AbortController(),env=mock(()=>new Promise(()=>{}));
    const job=suggest('birth',evidence,c.signal,env,manual?500:15);
    await tick();
    if(manual)c.abort();
    assert.deepEqual(await job,{state});
    assert.equal(env.calls.at(-1)[0],'destroy');
    assert.equal(env.calls[2][2].signal.aborted,true);
  }
});
test('MOCK session created after cancellation gets destroyed without prompting',async()=>{
  let finish;
  const env=mock(), c=new AbortController();
  env.LanguageModel.create=()=>new Promise(r=>finish=r);
  const pending=suggest('birth',evidence,c.signal,env);
  await tick();c.abort();assert.equal((await pending).state,'cancelled');
  finish({destroy(){env.calls.push(['destroy'])}});await tick();
  assert.deepEqual(env.calls.map(c=>c[0]),['check','destroy']);
});

// Small DOM double for testing the exact bundled application in Node.
function mount(env={}){
  const ids=new Map(), document={getElementById:id=>ids.get(id),querySelectorAll:()=>[]};
  function element(tag){
    return {tag,children:[],style:{setProperty(){}},dataset:{},classList:{add(){},toggle(){}},
      setAttribute(k,v){this[k]=v},append(...nodes){this.children.push(...nodes)},
      replaceChildren(...nodes){this.children=nodes},focus(){document.activeElement=this},
      addEventListener(k,cb){this['on'+k]=cb},click(){this.onclick?.()},showModal(){this.open=true},close(){this.open=false;this.onclose?.()}};
  }
  for(const [,id] of html.matchAll(/ id="([^"]+)"/g))ids.set(id,element(id));
  Object.assign(document,{createElement:element,createElementNS:(_,tag)=>element(tag)});
  runInNewContext(script,{document,window:{innerWidth:1200},AbortController,setTimeout,clearTimeout,...env},{timeout:3000});
  assert.ok(!ids.get('study').open);
  one(ids.get('profile'),'study-open').onclick();
  return document.getElementById;
}
const all=n=>[n,...n.children.flatMap(all)];
const txt=n=>all(n).map(el=>el.textContent).join(' ');
const find=(n,cls)=>all(n).filter(el=>el.className?.split(' ').includes(cls));
const one=(n,cls)=>find(n,cls)[0];
test('DOM offline graph, reader, both dialogs, topics and fallback work with no API',async()=>{
  const get=mount(), panel=get('study');
  assert.equal(find(get('content'),'node').length,15);
  assert.equal(find(get('profile'),'cite').length,2);
  assert.equal(panel.open,true);
  const original=txt(one(panel,'ls-brief'));
  await one(panel,'ls-run').onclick();
  assert.match(txt(panel),/No ready model/);
  assert.equal(txt(one(panel,'ls-brief')),original);
  for(const [i,card] of find(panel,'ls-card').entries()){
    one(card,'ls-link').onclick();
    assert.equal(get('modal').open,true);
    for(const k of ['title','locator','quote']) assert.ok(txt(get('modalBody')).includes(evidence[i][k]));
    get('modal').close();
  }
  for(const [index,tab] of find(panel,'ls-tab').entries()){
    tab.onclick();
    assert.ok(txt(panel).includes(Object.values(topics)[index].note));
    assert.match(txt(panel),/Unresolved/);
    assert.equal(find(panel,'ls-card').length,2);
  }
  panel.close();
  one(get('profile'),'study-open').onclick();assert.equal(panel.open,true);
});
test('DOM imported same-ID sample cannot open the reader or use the model',async()=>{
  const env=mock(), get=mount(env), panel=get('study');
  const old=one(get('profile'),'study-open');
  panel.close();
  get('gedcom').files=[{size:70,text:async()=> '0 @p4@ INDI\n1 NAME Different /Demo/\n1 BIRT\n2 DATE 1980'}];
  await get('gedcom').onchange();
  assert.equal(find(get('profile'),'study-open').length,0);
  old.onclick();
  assert.equal(panel.open,false);
  assert.doesNotMatch(txt(get('profile')),/1924|1926/);
  assert.deepEqual(env.calls,[]);
});
test('DOM MOCK explicit action, citation draft, discard, no profile changes or auto-acceptance',async()=>{
  const env=mock(),get=mount(env),panel=get('study'),before=txt(get('profile'));
  assert.deepEqual(env.calls,[]);
  await one(panel,'ls-run').onclick();
  assert.match(txt(panel),/Local AI draft/);
  assert.equal(find(one(panel,'ls-status'),'ls-link').length,2);
  assert.doesNotMatch(txt(panel),/Accept draft/);
  find(panel,'ls-cancel')[1].onclick();
  assert.doesNotMatch(txt(panel),/Local AI draft/);
  assert.equal(txt(get('profile')),before);
});
test('DOM MOCK changing topics, pressing cancel or closing stops late answers',async()=>{
  for(const action of ['change','close','cancel']){
    let finish;
    const env=mock(()=>new Promise(r=>finish=r)),get=mount(env),panel=get('study');
    const job=one(panel,'ls-run').onclick();
    await tick();
    if(action==='change') find(panel,'ls-tab')[1].onclick();
    if(action==='close') panel.close();
    if(action==='cancel') one(panel,'ls-cancel').onclick();
    await job;
    finish('["s4","s5"]');await tick();
    assert.doesNotMatch(txt(panel),/Local AI draft/);
    if(action==='cancel')assert.match(txt(panel),/Cancelled/);
    assert.equal(env.calls.at(-1)[0],'destroy');
  }
});
test('DOM MOCK rejected answer is never rendered and neither timeline nor export accepts a winner',async()=>{
  const env=mock('<untrusted>1926 wins</untrusted>');
  let payload;
  class FakeBlob {constructor(parts){payload=JSON.parse(parts[0])}}
  Object.assign(env,{Blob:FakeBlob,URL:{createObjectURL(){return 'blob:example'},revokeObjectURL(){}}});
  const get=mount(env),panel=get('study');
  await one(panel,'ls-run').onclick();
  assert.match(txt(panel),/discarded/);
  assert.doesNotMatch(txt(panel),/untrusted|wins/);
  panel.close();
  get('views').onclick({target:{closest:()=>({dataset:{view:'timeline'}})}});
  assert.equal(find(get('content'),'event').length,27);
  assert.match(txt(get('content')),/1924 or 1926 · Birth disputed/);
  get('exportBtn').onclick();
  assert.equal(payload.people.find(p=>p.id==='p4').birth,null);
  assert.deepEqual(payload.conflictingClaims,claims);
});
