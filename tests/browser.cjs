const { chromium }=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,headless:true});let page=await browser.newPage({viewport:{width:1440,height:900}});let errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',async r=>{let u=new URL(r.request().url());if(u.hostname!=='legacy.test'){requests.push(u.hostname);return r.abort()}let name=u.pathname==='/'?'index.html':u.pathname.slice(1);let p=path.join(__dirname,'../public',name);if(!fs.existsSync(p))return r.fulfill({status:404,body:'not found'});let ct=name.endsWith('.mjs')?'text/javascript':name.endsWith('.css')?'text/css':name.endsWith('.svg')?'image/svg+xml':'text/html';await r.fulfill({status:200,contentType:ct,body:fs.readFileSync(p)});});
await page.goto('http://legacy.test/');await page.waitForSelector('.node');assert.equal(await page.locator('.node').count(),15);
async function checkCitations() {
  const panel=page.getByRole('region',{name:'Conflicting birth years'});
  assert.equal(await panel.locator('.candidate').count(),2);
  for(const [year,title,locator] of [[1924,'City directory','Page 38, line 7'],[1926,'Marriage register','Volume 2, entry 41']]){
    await panel.getByRole('button',{name:'Open '+title+' for '+year}).click();
    assert.equal(await page.locator('#modal h2').innerText(),title);
    assert.ok((await page.locator('#modal').innerText()).includes(locator));
    await page.getByRole('button',{name:'Close dialog'}).click();
  }
}
await checkCitations();
await page.getByRole('button',{name:/Read evidence notes/}).click();
let study=page.locator('#study');
assert.ok(await study.isVisible());
assert.ok((await study.innerText()).includes('Birth year unresolved') || (await study.innerText()).includes('remains unresolved'));
await study.getByRole('button',{name:'Try local AI'}).click();
await study.getByText('No ready model here.',{exact:false}).waitFor();
assert.ok((await study.innerText()).includes('offline summary'));
await study.getByRole('button',{name:'Back to atlas'}).click();
assert.equal(await study.isVisible(),false);
await page.locator('.node[data-id=p11]').click();assert.equal(await page.locator('.profile-heading h3').innerText(),'Agnes Doyle');
await page.getByRole('button',{name:'Sources',exact:true}).click();await page.getByRole('button',{name:/Passenger manifest/}).click();assert.equal(await page.locator('#modal h2').innerText(),'Passenger manifest');await page.getByRole('button',{name:'Close dialog'}).click();
await page.locator('[data-view=ribbons]').click();assert.ok(await page.locator('path[stroke-width="11"]').count()>0);
await page.locator('[data-view=timeline]').click();assert.equal(await page.locator('.event').count(),27);
await page.locator('[data-view=records]').click();assert.equal(await page.locator('.view-list .record-card').count(),17);
await page.locator('[data-view=places]').click();assert.ok(await page.locator('.place-card').count()>3);
await page.locator('[data-view=summary]').click();assert.equal(await page.locator('.statbox').count(),4);
await page.locator('#search').fill('Clara');await page.locator('#searchResults button').click();assert.equal(await page.locator('.profile-heading h3').innerText(),'Clara Moreau');
const g='0 HEAD\n0 @I1@ INDI\n1 NAME Fiction /Test/\n1 BIRT\n2 DATE 1980\n0 @I2@ INDI\n1 NAME Parent /Test/\n1 BIRT\n2 DATE 1950\n0 @F1@ FAM\n1 WIFE @I2@\n1 CHIL @I1@\n0 TRLR';
await page.locator('#gedcom').setInputFiles({name:'test.ged',mimeType:'text/plain',buffer:Buffer.from(g)});await page.waitForFunction(()=>document.querySelector('#archiveTitle').textContent==='Local family archive');assert.equal(await page.locator('.node').count(),2);assert.equal(await page.locator('.study-open').count(),0);assert.equal(await page.locator('.profile-heading h3').innerText(),'Fiction Test');await page.locator('#resetBtn').click();await page.getByRole('button',{name:'Return to fictional sample'}).click();assert.equal(await page.locator('.node').count(),15);
await page.setViewportSize({width:390,height:844});await checkCitations();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);console.log('PASS: 15 people, profile, source dialog, ribbon, timeline, 17 records, places, summary, search, GEDCOM import, reset, mobile width, no runtime errors or external requests.');await browser.close();})().catch(e=>{console.error(e);process.exit(1)});
