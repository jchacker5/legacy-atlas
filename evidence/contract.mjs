// Legacy.ai private fictional-only research contract, not a production auth adapter.
// No external IO or account creation; caller must supply server-verified auth context.
import { createHash } from 'node:crypto';
const hash = (v) => createHash('sha256').update(v).digest('hex');
const stable = (v) => JSON.stringify(v);
const text = (v,n,label) => {
  if(typeof v!=='string'||!v.trim()||v.length>n) throw Error('invalid '+label);
  return v.trim();
};
const ID=/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;
const id=(v)=>{if(typeof v!=='string'||!ID.test(v)) throw Error('invalid identifier');return v};
const freezeCopy = (v)=>structuredClone(v);
const kinds=new Set(['register','letter','directory','census','photo-caption','other']);
const predicates=new Set(['name','birth-year','death-year','birth-place','parent']);
const MAX={sourceChars:40000,persons:500,sources:1000,claims:5000,jobs:500,proposals:500,maxClaimsPerJob:20,maxAttempts:3};
export function createFixtureContract({workspaces}){
  // Only an independently trusted server adapter can establish these memberships.
  const ownerByWorkspace=new Map();
  for(const w of workspaces){
    const key=id(w.id);
    if(ownerByWorkspace.has(key))throw Error('duplicate workspace');
    ownerByWorkspace.set(key,id(w.ownerId));
  }
  const graphs=new Map([...ownerByWorkspace.keys()].map(w=>[w,{people:new Map(),sources:new Map(),claims:new Map(),jobs:new Map(),proposals:new Map(),merges:new Map()}]));
  function scoped(ctx){
    const w=id(ctx?.workspaceId), actor=id(ctx?.actorId);
    if(ownerByWorkspace.get(w)!==actor) throw Error('unauthorized');
    return {w,actor,g:graphs.get(w)};
  }
  function limit(map,max){if(map.size>=max)throw Error('workspace limit')}
  function requirePerson(g,p){if(!g.people.has(id(p)))throw Error('unknown person');return p}
  function requireSource(g,s){const v=g.sources.get(id(s));if(!v)throw Error('unknown source');return v}
  function citation(g,c){
    const source=requireSource(g,c?.sourceId);
    const locator=text(c?.locator,150,'citation locator');
    const quote=text(c?.quote,1000,'citation quote');
    // Source already carries its page/entry locator. No citation to unobserved location.
    if(locator!==source.locator||!source.transcript.includes(quote))throw Error('unverified citation');
    return {sourceId:source.id,locator,quote,sourceSha256:source.transcriptSha256};
  }
  function person(ctx,{personId,displayName}){
    const {g}=scoped(ctx); const pid=id(personId),name=text(displayName,100,'display name');
    const previous=g.people.get(pid);
    if(previous){if(previous.displayName!==name)throw Error('person id collision');return freezeCopy(previous)}
    limit(g.people,MAX.persons);
    const value={id:pid,displayName:name,displayNameStatus:'candidate-label-not-fact'};
    g.people.set(pid,value);return freezeCopy(value);
  }
  function source(ctx,input){
    const {w,g}=scoped(ctx);
    if(input?.fictional!==true)throw Error('fixture only');
    if(!kinds.has(input.kind))throw Error('invalid source kind');
    const title=text(input.title,180,'source title'),locator=text(input.locator,150,'source locator');
    const recordKey=id(input.recordKey);
    text(input.transcript,MAX.sourceChars,'source transcript');
    const transcript=input.transcript;
    const transcriptSha256=hash(transcript),sid=hash(stable([w,input.kind,recordKey,locator,transcriptSha256]));
    if(g.sources.has(sid))return freezeCopy(g.sources.get(sid));
    limit(g.sources,MAX.sources);
    const value={id:sid,kind:input.kind,recordKey,title,locator,transcript,transcriptSha256,fictional:true};
    g.sources.set(sid,value);return freezeCopy(value);
  }
  function claimInput(g,raw){
    const subjectId=requirePerson(g,raw?.subjectId),predicate=raw?.predicate;
    if(!predicates.has(predicate))throw Error('invalid predicate');
    let value=raw.value;
    if(predicate==='parent'){
      value=requirePerson(g,value);if(value===subjectId)throw Error('self relationship');
    }else if(predicate==='birth-year'||predicate==='death-year'){
      if(!Number.isInteger(value)||value<1||value>2100)throw Error('invalid year');
    }else value=text(value,120,'claim value');
    if(!Array.isArray(raw.citations)||raw.citations.length<1||raw.citations.length>5)throw Error('citations required');
    const cs=raw.citations.map(c=>citation(g,c));
    const citations=[...new Map(cs.map(c=>[stable(c),c])).values()].sort((a,b)=>stable(a).localeCompare(stable(b)));
    return {subjectId,predicate,value,citations};
  }
  function job(ctx,{sourceId,extractorVersion,requestId,maxClaims=10}){
    const {w,g}=scoped(ctx);requireSource(g,sourceId);
    id(requestId);text(extractorVersion,80,'extractor version');
    if(!Number.isInteger(maxClaims)||maxClaims<1||maxClaims>MAX.maxClaimsPerJob)throw Error('job budget');
    const jid=hash(stable([w,requestId]));
    const spec={sourceId,extractorVersion:extractorVersion.trim(),maxClaims};
    const existing=g.jobs.get(jid);
    if(existing){if(stable(existing.spec)!==stable(spec))throw Error('request id collision');return freezeCopy(existing)}
    limit(g.jobs,MAX.jobs);
    const j={id:jid,spec,state:'queued',attempts:0,receipt:null,payloadHash:null};
    g.jobs.set(jid,j);return freezeCopy(j);
  }
  function cancel(ctx,jobId){
    const {g}=scoped(ctx),j=g.jobs.get(id(jobId));
    if(!j)throw Error('unknown job');
    if(j.state==='completed')throw Error('completed job immutable');
    j.state='cancelled';return freezeCopy(j);
  }
  function submit(ctx,jobId,rawClaims){
    const {w,g}=scoped(ctx),j=g.jobs.get(id(jobId));
    if(!j)throw Error('unknown job');
    // Bound count before canonicalizing, and normalize only known fields.
    if(j.state==='cancelled'||j.state==='failed')throw Error('job not runnable');
    if(j.state==='completed'){
      if(!Array.isArray(rawClaims)||rawClaims.length>j.spec.maxClaims)throw Error('job budget');
      const normalized=rawClaims.map(x=>claimInput(g,x));
      if(hash(stable(normalized))!==j.payloadHash)throw Error('completed payload differs');
      return freezeCopy(j.receipt);
    }
    if(j.attempts>=MAX.maxAttempts)throw Error('attempt budget');
    j.attempts++;
    try{
      if(!Array.isArray(rawClaims)||rawClaims.length>j.spec.maxClaims)throw Error('job budget');
      const normalized=rawClaims.map(x=>claimInput(g,x));
      for(const c of normalized)if(!c.citations.some(s=>s.sourceId===j.spec.sourceId))throw Error('job source not cited');
      const payloadHash=hash(stable(normalized));
      // Entire batch validated before modifying stored claims.
      const pending=new Map();
      for(const c of normalized){
        const cid=hash(stable([w,c.subjectId,c.predicate,c.value]));
        const previous=pending.get(cid)??g.claims.get(cid);
        const distinct=[...new Map([...(previous?.citations??[]),...c.citations].map(s=>[stable(s),s])).values()].sort((a,b)=>stable(a).localeCompare(stable(b)));
        if(distinct.length>20)throw Error('claim citation budget');
        pending.set(cid,{id:cid,subjectId:c.subjectId,predicate:c.predicate,value:c.value,citations:distinct,status:'unreviewed'});
      }
      if(g.claims.size+[...pending.keys()].filter(k=>!g.claims.has(k)).length>MAX.claims)throw Error('workspace limit');
      for(const [k,v] of pending)g.claims.set(k,v);
      j.payloadHash=payloadHash;j.state='completed';
      j.receipt={jobId:j.id,claimIds:[...pending.keys()].sort(),acceptedCount:normalized.length,uniqueClaims:pending.size,paidCalls:0,externalRequests:0};
      return freezeCopy(j.receipt);
    }catch(error){if(j.attempts>=MAX.maxAttempts)j.state='failed';throw error;}
  }
  function claims(ctx){
    const {g}=scoped(ctx), rows=[...g.claims.values()];
    return rows.map(r=>{
      // A different parent can be a second parent, not automatically a contradiction.
      const competing=r.predicate!=='parent'&&rows.some(s=>s.subjectId===r.subjectId&&s.predicate===r.predicate&&s.value!==r.value);
      return freezeCopy({...r,status:competing?'conflicting':'unreviewed'});
    });
  }
  function proposeIdentity(ctx,{leftId,rightId,citations,rationale}){
    const {w,g}=scoped(ctx),a=requirePerson(g,leftId),b=requirePerson(g,rightId);
    if(a===b)throw Error('same person');
    if(!Array.isArray(citations)||citations.length<2||citations.length>5)throw Error('two citations required');
    const cs=citations.map(c=>citation(g,c));
    if(new Set(cs.map(c=>requireSource(g,c.sourceId).recordKey)).size<2)throw Error('two distinct record keys required');
    const pair=[a,b].sort(), reason=text(rationale,500,'rationale');
    const pid=hash(stable([w,pair]));
    if(g.proposals.has(pid))throw Error('proposal already exists');
    limit(g.proposals,MAX.proposals);
    const p={id:pid,pair,citations:cs,rationale:reason,status:'uncertain'};
    g.proposals.set(pid,p);return freezeCopy(p);
  }
  function reviewIdentity(ctx,{proposalId,decision,rationale}){
    const {actor,g}=scoped(ctx),p=g.proposals.get(id(proposalId));
    if(!p)throw Error('unknown proposal');
    if(p.status!=='uncertain')throw Error('proposal already reviewed');
    if(!['accepted','rejected'].includes(decision))throw Error('invalid decision');
    const review={reviewer:actor,rationale:text(rationale,500,'review rationale')};
    p.status=decision;p.review=review;
    // Non-destructive equivalence assertion; source people and competing claims stay intact.
    if(decision==='accepted')g.merges.set(p.id,{proposalId:p.id,pair:[...p.pair],review});
    return freezeCopy(p);
  }
  function snapshot(ctx){
    const {g}=scoped(ctx);
    // Source transcript never appears in the graph listing; retrieve via a separate scoped intake/editor later.
    return freezeCopy({people:[...g.people.values()],sources:[...g.sources.values()].map(({transcript,...s})=>s),claims:claims(ctx),jobs:[...g.jobs.values()],identityCandidates:[...g.proposals.values()],reviewedEquivalences:[...g.merges.values()]});
  }
  return Object.freeze({person,source,job,cancel,submit,claims,proposeIdentity,reviewIdentity,snapshot});
}
