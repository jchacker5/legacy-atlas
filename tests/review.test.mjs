import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {sample,records,parseGedcom} from '../public/data.mjs';
import {sampleConflicts} from '../public/conflicts.mjs';
import {archiveData,birthClaims,birthLabel,timelineEvents,comparison} from '../public/review.mjs';
import {buildFixture,birthConflicts,fixtureModule} from '../evidence/atlas-fixture.mjs';

const arthur = sample.find(p => p.id === 'p4');
const record = id => records.find(r => r.id === id);

test('checked-in module is exactly reproducible from the graph',()=>{
  assert.equal(fixtureModule(),readFileSync(new URL('../public/conflicts.mjs',import.meta.url),'utf8'));
  const graph = buildFixture();
  assert.equal(graph.jobs.length,2);
  assert.ok(graph.jobs.every(j => j.state==='completed' && j.attempts===1 &&
    j.receipt.paidCalls===0 && j.receipt.externalRequests===0));
});
test('each alternative points to its actual record, quote, locator and digest',()=>{
  assert.deepEqual(sampleConflicts.map(c=>c.value),[1924,1926]);
  for(const claim of sampleConflicts){
    assert.equal(claim.status,'conflicting');
    assert.equal(claim.citations.length,1);
    const [ref] = claim.citations, source = record(ref.recordKey);
    assert.ok(arthur.sources.includes(ref.recordKey));
    assert.equal(source.excerpt,ref.quote);
    assert.ok(ref.quote.includes(String(claim.value)));
    assert.equal(source.locator,ref.locator);
    assert.equal(source.confidence,'birth year disputed');
    assert.equal(createHash('sha256').update(source.excerpt).digest('hex'),ref.sourceSha256);
  }
});
test('projection refuses mismatched locators, digests, missing and non-fictional sources',()=>{
  for(const patch of [{locator:'different page'},{transcriptSha256:'changed'},{id:'other'},{fictional:false}]){
    const graph=buildFixture();
    Object.assign(graph.sources[0],patch);
    assert.throws(()=>birthConflicts(graph),/Inconsistent sample citation/);
  }
});
test('comparison is scoped to the subject and predicate and independent of input order',()=>{
  const graph = buildFixture();
  graph.claims.reverse();
  graph.claims.push({...graph.claims[0],predicate:'birth-place'},{...graph.claims[0],status:'unreviewed'});
  assert.deepEqual(birthConflicts(graph),sampleConflicts);
  assert.deepEqual(sample.filter(p=>birthClaims(p,false).length).map(p=>p.id),['p4']);
  assert.equal(arthur.birth,null);
  assert.equal(birthLabel(arthur,false),'1924 or 1926');
});
test('timeline retains one disputed birth, 27 total events and no asserted winner',()=>{
  const events=timelineEvents(sample,false);
  assert.equal(events.length,27);
  const disputed=events.filter(e=>e.p.id==='p4'&&e.label==='Birth');
  assert.equal(disputed.length,1);
  assert.equal(disputed[0].disputed,true);
  assert.equal(disputed[0].year,'1924 or 1926');
  assert.ok(events.every((e,i)=>!i||events[i-1].order<=e.order));
});
test('fictional export retains both claims without leaking graph internals',()=>{
  const archive=JSON.parse(JSON.stringify(archiveData(sample,records,false)));
  assert.equal(archive.fictional,true);
  assert.equal(archive.records.length,17);
  assert.equal(archive.people.length,15);
  assert.deepEqual(archive.conflictingClaims,sampleConflicts);
  assert.equal(archive.people.find(p=>p.id==='p4').birth,null);
  assert.doesNotMatch(JSON.stringify(archive),/workspaceId|actorId|requestId|transcriptSha256|payloadHash|fixture-owner/);
});
test('an imported file gets no fictional citations even with an overlapping id',()=>{
  const {people}=parseGedcom('0 @p4@ INDI\n1 NAME Demo /Example/\n1 BIRT\n2 DATE 1980');
  const imported={...people[0],id:'p4'};
  assert.equal(birthLabel(imported,true),'1980');
  assert.deepEqual(birthClaims(imported,true),[]);
  assert.equal(timelineEvents([imported],true)[0].year,1980);
  assert.deepEqual(archiveData([imported],[],true),{
    schema:'legacy-preview-v1',fictional:false,people:[imported],records:[]
  });
});
test('both comparison buttons open their own cited record using accessible labels',()=>{
  const opened=[];
  const el=(tag,cls,txt)=>({tag,cls,txt,attrs:{},children:[],
    setAttribute(k,v){this.attrs[k]=v},append(...items){this.children.push(...items)}});
  const button=(cls,txt,click)=>Object.assign(el('button',cls,txt),{click});
  const panel=comparison(sampleConflicts,record,r=>opened.push(r.id),el,button);
  assert.equal(panel.attrs['aria-label'],'Conflicting birth years');
  assert.match(panel.children[1].txt,/Neither year has been accepted/);
  const rows=panel.children.filter(item=>item.cls==='candidate');
  assert.equal(rows.length,2);
  for(const row of rows){
    const [year,link,page,quote]=row.children;
    link.click();
    const r=record(opened.at(-1));
    assert.equal(link.attrs['aria-label'],'Open '+r.title+' for '+year.txt);
    assert.equal(page.txt,r.locator);
    assert.equal(quote.txt,'“'+r.excerpt+'”');
  }
  assert.deepEqual(opened,['s4','s5']);
});
