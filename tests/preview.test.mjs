import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {buildPreview} from '../preview.mjs';

const html = readFileSync(new URL('../Legacy-Atlas-offline.html',import.meta.url),'utf8');
test('offline preview matches the source and has no external asset paths',()=>{
  assert.equal(html,buildPreview());
  assert.doesNotMatch(html,/\b(?:src|href)="(?!data:|#)|@import|url\(https?:/);
  assert.equal((html.match(/<script>/g) || []).length,1);
});

// A small DOM double exercises the actual bundled app handlers without a browser.
// Layout, keyboard navigation and native dialog behavior still require Chromium.
function openPreview() {
  const ids=new Map();
  function element(tag){
    return {tag,children:[],style:{setProperty(){}},dataset:{},classList:{add(){},toggle(){}},
      setAttribute(key,value){this[key]=value},
      append(...items){this.children.push(...items)},
      replaceChildren(...items){this.children=items},
      addEventListener(name,fn){this['on'+name]=fn},
      showModal(){this.open=true},close(){this.open=false}};
  }
  for(const [,id] of html.matchAll(/ id="([^"]+)"/g))ids.set(id,element(id));
  const get=id=>ids.get(id);
  const document={getElementById:get,createElement:element,createElementNS:(_,tag)=>element(tag),
    querySelectorAll:()=>[]};
  runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document,window:{innerWidth:1200}},{timeout:2000});
  return get;
}
const all = n=>[n,...n.children.flatMap(all)];
const content = n=>all(n).map(item=>item.textContent).join(' ');
const matches = (n,cls)=>all(n).filter(el=>el.className?.split(' ').includes(cls));
test('bundled app loads 15 nodes, opens both dialogs and finds both years',()=>{
  const get=openPreview();
  assert.equal(matches(get('content'),'node').length,15);
  const links=matches(get('profile'),'cite');
  assert.equal(links.length,2);
  for(const [i,year,locator] of [[0,'1924','Page 38, line 7'],[1,'1926','Volume 2, entry 41']]){
    links[i].onclick();
    assert.ok(get('modal').open);
    assert.ok(content(get('modalBody')).includes(locator));
    assert.ok(content(get('modalBody')).includes(year));
    get('modal').close();
    get('search').value=year;
    get('search').oninput();
    assert.match(content(get('searchResults')),/Arthur Vale/);
  }
  for(const [view,cls,count] of [['timeline','event',27],['records','record-card',17],['places','place-card',6],['summary','statbox',4]]){
    get('views').onclick({target:{closest:()=>({dataset:{view}})}});
    assert.equal(matches(get('content'),cls).length,count);
    if(view==='timeline')assert.match(content(get('content')),/1924 or 1926 · Birth disputed/);
  }
});
test('bundled app switches from sample to fictional import and back',async()=>{
  const get=openPreview();
  get('search').value='1926';
  get('search').oninput();
  assert.match(content(get('searchResults')),/Arthur Vale/);
  get('gedcom').files=[{size:50,text:async()=> '0 @p4@ INDI\n1 NAME Demo /Example/\n1 BIRT\n2 DATE 1980'}];
  await get('gedcom').onchange();
  assert.equal(get('search').value,'');
  assert.equal(get('searchResults').hidden,true);
  assert.equal(get('searchResults').children.length,0);
  assert.match(content(get('profile')),/Demo Example/);
  assert.doesNotMatch(content(get('profile')),/1924|1926|disputed/);
  assert.equal(matches(get('profile'),'cite').length,0);
  get('resetBtn').onclick();
  matches(get('modalBody'),'primary')[0].onclick();
  assert.equal(matches(get('profile'),'cite').length,2);
});
