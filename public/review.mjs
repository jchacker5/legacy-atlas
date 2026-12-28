import {sampleConflicts} from './conflicts.mjs';

export function birthClaims(person, imported) {
  return imported ? [] : sampleConflicts.filter(c => c.subjectId === person.id);
}

export function birthLabel(person, imported) {
  const years = birthClaims(person, imported).map(c => c.value);
  return years.length ? years.join(' or ') : String(person.birth || 'Unknown');
}

export function timelineEvents(people, imported) {
  const events = [];
  for (const p of people) {
    const claims = birthClaims(p, imported);
    if (claims.length) {
      // One event with two alternatives. Earliest candidate controls order only.
      events.push({p,order:claims[0].value,year:birthLabel(p, imported),label:'Birth',disputed:true});
    } else if (p.birth) {
      events.push({p,order:p.birth,year:p.birth,label:'Birth'});
    }
    if (p.death) events.push({p,order:p.death,year:p.death,label:'Death'});
  }
  return events.sort((a,b) => a.order-b.order);
}

export function archiveData(people, records, imported) {
  const archive = {schema:'legacy-preview-v1',fictional:!imported,people,records};
  if (!imported) archive.conflictingClaims = sampleConflicts;
  return archive;
}

export function comparison(claims, record, openRecord, el, makeButton) {
  const panel = el('section','comparison');
  panel.setAttribute('aria-label','Conflicting birth years');
  panel.append(el('h4',null,'Birth year disputed'),
    el('p',null,'Two fictional records disagree. Neither year has been accepted.'));
  for (const claim of claims) {
    const row = el('div','candidate');
    row.append(el('strong',null,claim.value));
    for (const citation of claim.citations) {
      const source = record(citation.recordKey);
      const link = makeButton('cite',source.title,()=>openRecord(source));
      link.setAttribute('aria-label','Open '+source.title+' for '+claim.value);
      row.append(link,el('small',null,citation.locator),el('blockquote',null,'“'+citation.quote+'”'));
    }
    panel.append(row);
  }
  return panel;
}
