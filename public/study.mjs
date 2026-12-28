import {caseFile, topics, suggest} from './local.mjs';

const messages = {
  unavailable:'No ready model here. Use the offline summary, or try desktop Chrome with an installed model.',
  downloadable:'Chrome needs a model download. This preview skipped it.',
  downloading:'Chrome reports a download in progress. Try again once it finishes.',
  error:'The model could not complete the comparison. The offline summary is still available.',
  timeout:'Stopped after 20 seconds. You can keep reading the original sources.',
  cancelled:'Cancelled. The offline summary is unchanged.',
  rejected:'The reply failed the citation check and was discarded.'
};

export function study(dialog, evidence, openSource, el, button) {
  const node = (tag, cls, text) => el(tag,'ls-'+cls,text);
  const close = button('ls-close','Back to atlas',()=>{
    dialog.close();
    document.querySelector?.('.study-open')?.focus();
  });
  const mast = node('header','head');
  const brand = node('div','logo','✳  legacy.ai');
  mast.append(brand,node('span','label','Fictional archive'),close);
  const main = node('div','body');
  const left = node('div','left');
  const heading = node('h2','title','Arthur Vale');
  heading.id = 'ls-person';
  dialog.setAttribute('aria-labelledby',heading.id);
  const nav = node('div','topics');
  nav.setAttribute('role','group');
  nav.setAttribute('aria-label','Choose a research question');
  const brief = node('div','brief');
  brief.setAttribute('aria-live','polite');
  const status = node('div','status');
  status.setAttribute('role','status');
  const tools = node('section','tools');
  const controls = node('div','actions');
  const run = button('ls-run','Try local AI',start);
  const cancel = button('ls-cancel','Cancel',()=>controller?.abort());
  const clear = button('ls-cancel','Discard draft',()=>{choose(topic);run.focus();});
  controls.append(run,cancel,clear);
  tools.append(node('h3','toolTitle','Check the citations'),
    node('p','explainer','Ask an installed Chrome model to pick relevant excerpts for this question. Only these two fictional quotes are used. No uploads or API key.'),
    controls,status);
  left.append(node('div','label','Fictional Vale family   /   Evidence notes'),heading,nav,brief,tools);
  const right = node('div','right');
  const rail = node('div','rail');
  rail.append(node('h3','railTitle','Birth year'),node('span','flag','Unresolved'));
  right.append(rail,node('p','caption','Both records stay in view. Neither year is accepted.'));
  const cite = (item, label, cls) => {
    const link = button('ls-'+cls,label,()=>openSource(item.id));
    link.setAttribute('aria-label','Read '+item.title+' · '+item.locator);
    return link;
  };
  for(const [index,item] of evidence.entries()){
    const card = node('article','card');
    const strip = node('div','strip');
    strip.append(node('span','label','0'+(index+1)+'  /  '+item.title),node('span','year',String(item.year)));
    card.append(strip,node('strong','date',item.value),node('blockquote','quote','“'+item.quote+'”'),
      cite(item,item.locator+'  ↗','link'));
    right.append(card);
  }
  main.append(left,right);
  dialog.replaceChildren(mast,main);

  let topic, controller;
  const choices = new Map();
  for (const [key, entry] of Object.entries(topics)) {
    const b = button('ls-tab',entry.label,()=>choose(key));
    nav.append(b);
    choices.set(key,b);
  }
  function update(busy=false, draft=false) {
    run.hidden = busy || draft;
    cancel.hidden = !busy;
    clear.hidden = !draft;
  }
  function choose(key) {
    controller?.abort();
    controller = null;
    topic = key;
    update();
    status.replaceChildren();
    for(const [id,b] of choices) b.setAttribute('aria-pressed',String(id===topic));
    const entry = topics[topic];
    const links = node('div','links');
    for(const id of entry.ids) {
      const item = evidence.find(r=>r.id===id);
      links.append(cite(item,item.title+'  ↗','link'));
    }
    brief.replaceChildren(node('div','label','Offline summary'),node('h3','question',entry.question),
      node('p','note',entry.note),links);
    if(key!=='birth') brief.append(node('p','warning','Birth year unresolved · 1924 or 1926'));
  }
  async function start() {
    if(controller || !dialog.open || run.hidden) return;
    const task = new AbortController();
    controller = task;
    update(true);
    status.replaceChildren(node('p','notice','Checking the installed model…'));
    cancel.focus();
    const reply = await suggest(topic,evidence,task.signal);
    if(controller !== task || !dialog.open) return;
    controller = null;
    const focusAction = document.activeElement===cancel;
    if(task.signal.aborted) reply.state = 'cancelled';
    update(false,reply.state==='draft');
    if(reply.state==='draft') {
      status.replaceChildren(node('p','notice','Local AI draft · Review only. Nothing was saved.'));
      for(const id of reply.ids) {
        const item = evidence.find(r=>r.id===id);
        status.append(cite(item,item.title+'  ↗','link'));
      }
      status.append(node('p','warning','Birth year unresolved · 1924 or 1926'));
    } else status.replaceChildren(node('p','notice',messages[reply.state]));
    if(focusAction) (run.hidden ? clear : run).focus();
  }
  const dispose = () => { controller?.abort(); controller=null; };
  dialog.oncancel = dispose;
  dialog.onclose = () => {
    if(dialog.open) return;
    dispose();
    dialog.replaceChildren();
  };
  choose('birth');
  dialog.showModal();
}
