export const sample = [
{id:'p1',name:'Eleanor Vale',birth:1988,death:null,place:'Portland, Maine',parents:['p2','p3'],story:'The youngest branch of this fictional archive. Eleanor began collecting the letters, photographs and stories that her grandparents kept in a cedar chest.',sources:['s1']},
{id:'p2',name:'William Vale',birth:1957,death:null,place:'Boston, Massachusetts',parents:['p4','p5'],story:'William trained as a cabinetmaker and moved north in 1982. A family letter records the move.',sources:['s1','s2']},
{id:'p3',name:'Margaret Ellis',birth:1960,death:null,place:'Portland, Maine',parents:['p6','p7'],story:'Margaret grew up near the harbor, and passed down a collection of recipes and family photographs.',sources:['s3']},
{id:'p4',name:'Arthur Vale',birth:null,death:1998,place:'Boston, Massachusetts',parents:['p8','p9'],story:'Arthur maintained a small woodworking shop. A fictional 1948 directory links him to the neighborhood where his family settled.',sources:['s4','s5']},
{id:'p5',name:'Rose Martin',birth:1928,death:2004,place:'Providence, Rhode Island',parents:['p10','p11'],story:'Rose kept a handwritten journal, recording family milestones and journeys along the coast.',sources:['s6']},
{id:'p6',name:'Samuel Ellis',birth:1925,death:1987,place:'Portland, Maine',parents:['p12','p13'],story:'Samuel worked by the harbor. A fictional passenger register suggests a family visit overseas in 1952; the identity is not fully established.',sources:['s7']},
{id:'p7',name:'Grace Bennett',birth:1931,death:2012,place:'Salem, Massachusetts',parents:['p14','p15'],story:'Grace collected letters from relatives and preserved the family’s oral history.',sources:['s3','s8']},
{id:'p8',name:'Henry Vale',birth:1893,death:1961,place:'Québec City, Canada',parents:[],story:'A fictional birth register records Henry in Québec. Later documents place the family in Massachusetts.',sources:['s9','s10']},
{id:'p9',name:'Clara Moreau',birth:1897,death:1970,place:'Québec City, Canada',parents:[],story:'A fictional French-language register records Clara’s birth. The translation shown is a demonstration, not a historical record.',sources:['s11']},
{id:'p10',name:'Thomas Martin',birth:1899,death:1956,place:'Providence, Rhode Island',parents:[],story:'Thomas appears in the fictional family’s early twentieth-century records.',sources:['s12']},
{id:'p11',name:'Agnes Doyle',birth:1902,death:1980,place:'Cork, Ireland',parents:[],story:'A fictional passenger list records a traveler of the same name. The relationship needs further evidence.',sources:['s13']},
{id:'p12',name:'Isaac Ellis',birth:1890,death:1959,place:'Portland, Maine',parents:[],story:'Isaac’s fictional family record describes work on the coast.',sources:['s14']},
{id:'p13',name:'Lydia Shaw',birth:1895,death:1966,place:'Portland, Maine',parents:[],story:'The sample archive includes a letter attributed to Lydia.',sources:['s15']},
{id:'p14',name:'Edwin Bennett',birth:1900,death:1974,place:'Salem, Massachusetts',parents:[],story:'A fictional birth entry supplies Edwin’s approximate year.',sources:['s16']},
{id:'p15',name:'Alice Reed',birth:1905,death:1985,place:'Salem, Massachusetts',parents:[],story:'Her family’s location is recorded in a sample directory.',sources:['s17']},
]
const locators = {s4:'Page 38, line 7',s5:'Volume 2, entry 41'};
const entries = [
['Family letter','1982','Letter','Boston, Massachusetts','A letter describes the family’s move north.','English','supported'],
['Workshop photograph','1979','Photograph','Boston, Massachusetts','Caption identifies a workshop and year.','English','supported'],
['The cedar chest collection','1968','Photograph','Portland, Maine','Family photographs with handwritten captions.','English','supported'],
['City directory','1948','Directory','Boston, Massachusetts','Arthur Vale, cabinetmaker. Born in 1924.','English','birth year disputed'],
['Marriage register','1950','Register','Boston, Massachusetts','Arthur Vale, born in 1926, married Rose Martin.','English','birth year disputed'],
['Rose’s journal','1959','Letter','Providence, Rhode Island','A diary entry records a visit to family.','English','supported'],
['Passenger list','1952','Travel','Portland, Maine','Matching name; identity remains uncertain.','English','unconfirmed'],
['Postcard from Salem','1962','Letter','Salem, Massachusetts','A postal card references a family visit.','English','supported'],
['Birth register','1893','Register','Québec City, Canada','Sample record states birth year and place.','French','supported'],
['Arrival register','1918','Travel','Boston, Massachusetts','A fictional family name appears on an arrival page.','English','supported'],
['Registre de naissance','1897','Register','Québec City, Canada','Exemple fictif : naissance de Clara Moreau, 1897.','French','supported'],
['City census','1920','Census','Providence, Rhode Island','Sample listing includes Thomas Martin.','English','supported'],
['Passenger manifest','1921','Travel','Cork, Ireland','An Agnes Doyle appears; a household link is not proven.','English','unconfirmed'],
['Household census','1920','Census','Portland, Maine','A fictional household entry names Isaac Ellis.','English','supported'],
['Family correspondence','1927','Letter','Portland, Maine','A letter mentions a family gathering by the harbor.','English','supported'],
['Civil birth index','1900','Register','Salem, Massachusetts','An index entry records birth year.','English','supported'],
['City directory','1928','Directory','Salem, Massachusetts','Household address appears in a fictional directory.','English','supported']
];
export const records=entries.map((v,i)=>({id:'s'+(i+1),locator:locators['s'+(i+1)],title:v[0],year:Number(v[1]),kind:v[2],place:v[3],excerpt:v[4],language:v[5],confidence:v[6],translation:v[5]==='French'?(i===10?'Fictional example: birth of Clara Moreau, 1897.':'Sample record states birth year and place.'):null}));
export const initials = n => String(n||'?').trim().split(/\s+/).slice(0,2).map(s=>s[0]||'').join('').toUpperCase();
export function generations(people,rootId,max=7) {
 const by=new Map(people.map(p=>[p.id,p])); const visited=new Set();const rows=[];
 function visit(id,d){if(d>=max||visited.has(id)||!by.has(id))return;visited.add(id);(rows[d]??=[]).push(by.get(id));for(const par of by.get(id).parents||[])visit(par,d+1)}
 visit(rootId,0);return rows.filter(Boolean);
}
export function parseGedcom(text){
 if(typeof text!=='string'||text.length>1000000)throw new Error('Choose a GEDCOM under 1 MB.');
 const people=[],families=[];let current=null,event=null;
 for(const line of text.split(/\r?\n/)){
  const m=line.match(/^\s*(\d+)\s+(?:(@[^@\s]+@)\s+)?([A-Z0-9_]+)(?:\s+(.*))?$/);if(!m)continue;
  const [,level,id,tag,value='']=m;let d=Number(level);if(d===0){event=null;current=null;if(tag==='INDI'&&id){current={id,name:'Unknown person',birth:null,death:null,place:'',parents:[],story:'Imported GEDCOM entry. Verify relationships against original records.',sources:[]};people.push(current)}else if(tag==='FAM'&&id){current={parents:[],children:[]};families.push(current)}continue;}
  if(!current)continue;
  if(current.children){if(d===1&&(tag==='HUSB'||tag==='WIFE'))current.parents.push(value.trim());if(d===1&&tag==='CHIL')current.children.push(value.trim());continue}
  if(d===1){event=tag;if(tag==='NAME')current.name=value.replace(/\//g,'').trim().slice(0,100)||'Unknown person';}
  if(d===2&&tag==='DATE'&&(event==='BIRT'||event==='DEAT')){const year=value.match(/\b\d{4}\b/);if(year)current[event==='BIRT'?'birth':'death']=Number(year[0])}
  if(d===2&&tag==='PLAC'&&event==='BIRT')current.place=value.slice(0,120);
 }
 if(!people.length)throw new Error('No person records found in this GEDCOM.');
 if(people.length>500)throw new Error('Preview supports up to 500 people.');
 const ids=new Map();for(const p of people){if(ids.has(p.id))throw new Error('Duplicate person ID.');ids.set(p.id,p)}
 for(const f of families)for(const child of f.children){const p=ids.get(child);if(p)p.parents=[...new Set(f.parents.filter(x=>ids.has(x)&&x!==child))]}
 const ordered=people.filter(p=>p.parents.length).sort((a,b)=>(b.birth||0)-(a.birth||0));return {people,rootId:ordered[0]?.id||people[0].id};
}
