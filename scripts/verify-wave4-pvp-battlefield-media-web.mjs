import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const directory=path.resolve(process.argv[2]);
assert.ok(directory.startsWith(path.join(root,'build/wave4-web')+path.sep));
const read=async ref=>JSON.parse(await fs.readFile(ref,'utf8'));
const service=await read(path.join(directory,'service.json'));
assert.match(service.origin,/^http:\/\/127\.0\.0\.1:\d+$/u);
assert.equal(service.liveEnabled,false);
const selectedOpening=process.argv[3];
if(selectedOpening)assert.match(selectedOpening,/^pvp-engineering-web-[a-z0-9-]+-skirmish\.public\.json$/u);
const opening=await read(path.join(directory,selectedOpening??'pvp-engineering-web-firebat-skirmish.public.json'));
if(selectedOpening)assert.equal(opening.abilityScope,service.newRoomAbilityScope);
assert.equal(opening.status,'passed_scoped_web');
assert.equal(opening.sourceHash,service.sourceHash);
const {roomId,stateHash,signedActions}=opening.results[0];
const seats=await read(path.join(directory,'rooms',roomId,roomId+'.seats.private.json'));
const api=service.origin+'/starcraft-tmg-level3/api/v1/rooms/'+roomId;
const views=[];
const browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});
try{
  for(const [seatKey,viewport] of [['player1',{width:1280,height:900}],['player2',{width:390,height:844}]]){
    const page=await browser.newPage({viewport});
    page.setDefaultTimeout(90000);
    try{
      await page.route('**/*',route=>{
        const url=new URL(route.request().url());
        return url.origin===service.origin||['blob:','data:'].includes(url.protocol)?route.continue():route.abort();
      });
      const headers={authorization:'Bearer '+seats[seatKey].seatToken};
      const getProjection=async()=>{
        const response=await page.request.get(api,{headers});
        assert.equal(response.ok(),true);
        const {result}=await response.json();
        assert.equal(result.projection.viewer.seatKey,seatKey);
        assert.equal(result.projection.room.stateRevision,signedActions);
        assert.equal(result.projection.room.stateHash,stateHash);
        return result.projection;
      };
      const before=await getProjection();
      const {releaseBinding}=before.matchBinding;
      const recovery=await page.request.post(api+'/recovery-tickets',{headers,data:{}});
      assert.equal(recovery.ok(),true);
      const {result:{recovery:{recoveryToken}}}=await recovery.json();
      const mediaRequest=page.waitForResponse(response=>new URL(response.url()).pathname==='/starcraft-tmg-level3/media/v1/release-units');
      const exchange=page.waitForResponse(response=>response.url()===api+'/recovery-exchange'&&response.request().method()==='POST');
      await page.goto(service.origin+'/room/'+roomId+'#recovery='+encodeURIComponent(recoveryToken));
      const recovered=await exchange;
      assert.equal(recovered.ok(),true);
      const {result:{credential}}=await recovered.json();
      assert.equal(credential.seatKey,seatKey);
      headers.authorization='Bearer '+credential.seatToken;
      await page.getByTestId('battlefield-map-contract-v1').waitFor();
      const manifest=await mediaRequest;
      assert.equal(manifest.ok(),true);
      assert.equal(manifest.request().headers().authorization,undefined);
      const sources=await manifest.json();
      assert.equal(sources.releaseId,releaseBinding.releaseId);
      assert.equal(sources.datasetHash,releaseBinding.normalizedDatasetHash);
      assert.equal(Object.keys(sources.units).length,11);
      assert.ok(['alarak','archon','infested_goliath','infested_siege_tank'].every(id=>!sources.units['army_units:'+id]));
      assert.equal(sources.units['army_units:firebat'].status,'reviewed_product_photo');
      const invalid=new URL(manifest.url());
      invalid.searchParams.set('datasetHash','0'.repeat(64));
      assert.equal((await page.request.get(invalid.href)).status(),404);
      await page.getByRole('button',{name:/^Firebat.* · player2$/u}).first().click();
      const label=page.getByTestId('battlefield-release-unit-media');
      await label.scrollIntoViewIfNeeded();
      assert.match(await label.innerText(),/官方商品照|Official product photo/u);
      await page.waitForFunction(expected=>[...document.images].some(image=>
        /official product photo|官方商品照/u.test(image.alt)
        &&new URL(image.src).pathname===expected&&image.complete&&image.naturalWidth>0),
      sources.units['army_units:firebat'].path);
      await page.screenshot({path:path.join(directory,'battlefield-firebat-'+seatKey+'.png')});
      await page.getByRole('button',{name:/^Slayer.* · player1$/u}).first().click();
      assert.match(await label.innerText(),/^(官方卡图未提供|Official card image unavailable)$/u);
      const after=await getProjection();
      assert.deepEqual(after.state,before.state);
      const replay=await page.request.get(api+'/replay',{headers});
      assert.equal(replay.ok(),true);
      const {result}=await replay.json();
      assert.equal(result.matchesCurrent,true);
      views.push({seatKey,viewportWidth:viewport.width,firebatPhotoLoaded:true,slayerSourceLabelVisible:true,
        stateHashUnchanged:true,replayMatchesCurrent:true});
    }finally{await page.close();}
  }
}finally{await browser.close();}
const report={
  schema:'starcraft_tmg_wave4_battlefield_media_web_v1',status:'passed_engineering_battlefield_media',
  directoryRef:path.relative(root,directory),roomId,signedActions,stateHash,views,
  ...(selectedOpening?{abilityScope:opening.abilityScope,sourceHash:opening.sourceHash}:{}),
  newUnitMediaSources:11,sourceHeldDefinitions:39,
  fullMatchAdmission:false,modelCalls:0,trainingTruth:false,
};
const evidenceDirectory=selectedOpening?directory:path.join(root,'docs/development/wave4/evidence');
await atomicWrite(path.join(evidenceDirectory,'pvp-battlefield-media-web.public.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
