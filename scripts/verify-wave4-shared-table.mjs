import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';

const [pin, searchOrigin, observerOrigin, observerId, output]=process.argv.slice(2);
for(const origin of [searchOrigin,observerOrigin])assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/u);
assert.match(observerId,/^authored-[0-9a-f]{40}$/u);
const manifest=JSON.parse(await fs.readFile(path.join(pin,'manifest.json'),'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
assert.equal(digest(JSON.stringify(Object.fromEntries(Object.entries(manifest).sort(([a],[b])=>a<b?-1:1)))),path.basename(pin));
const byHost={};
const entry='room/[roomId].html';
const entryContent=await fs.readFile(path.join(pin,'web',entry),'utf8');
const script=entryContent.match(/src="(\/_expo\/static\/js\/web\/[^"]+)"/u)?.[1];
assert.ok(script);
const media=Object.keys(manifest).find(p=>p.startsWith('assets/client/')&&p.endsWith('/marine-neutral.webp'));
const staticOnly=process.argv.includes('--assets-only');
const bundledImage=Object.keys(manifest).find(p=>p.startsWith('assets/')&&!p.startsWith('assets/client/')&&/\.(png|webp)$/u.test(p));
assert.ok(bundledImage);
for(const [name,origin] of Object.entries({search:searchOrigin,observer:observerOrigin})){
  const receipts=[];
  for(const [url,key] of [['/room/'+observerId,entry],[script,script.slice(1)],['/'+bundledImage,bundledImage],...(media?[['/'+media,media]]:[])]){
    const response=await fetch(origin+url);
    assert.equal(response.status,200,name+' '+url);
    const actual=digest(Buffer.from(await response.arrayBuffer()));
    assert.equal(actual,manifest[key],name+' '+key);
    receipts.push({file:key,sha256:actual});
  }
  byHost[name]=receipts;
}
const desk=await fetch(searchOrigin+'/desk');
assert.equal(desk.status,200);assert.match(await desk.text(),/player-search/u);
if(staticOnly){
  await fs.writeFile(output,JSON.stringify({buildSha256:path.basename(pin),consumers:byHost,searchDeskStatus:desk.status,
    scope:'Existing search desk and historical observer static routes; no historical database opened'},null,2)+'\n');
  process.exit(0);
}
const presentation=await (await fetch(observerOrigin+'/starcraft-tmg-level3/observer/v1/rooms/'+observerId+'/presentation')).json();
assert.ok(presentation.ok&&presentation.stateHash&&presentation.stateRevision>0);
const browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});
try{
  const page=await browser.newPage();
  await page.route('**/*',route=>new URL(route.request().url()).origin===observerOrigin?route.continue():route.abort());
  await page.goto(observerOrigin+'/room/'+observerId);
  await page.getByTestId('battlefield-map-contract-v1').waitFor({timeout:120000});
  const model=page.locator('g[id^="battlefield-model-"]');await model.first().waitFor({state:'visible'});
  const models=await model.count();
  await fs.writeFile(output,JSON.stringify({buildSha256:path.basename(pin),consumers:byHost,searchDeskStatus:desk.status,
    historicalObserver:{revision:presentation.stateRevision,stateHash:presentation.stateHash,visibleModels:models}},null,2)+'\n');
}finally{await browser.close();}
