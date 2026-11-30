import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {atomicWrite} from './lib/development-context.mjs';
import {resolveStarcraftTmgBattlefieldUnitMediaV1} from '../packages/client-domain/battlefield-media-catalog-v1.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const directory=path.resolve(process.argv[2]);
assert.ok(directory.startsWith(path.join(root,'build/wave4-web')+path.sep));
const read=async ref=>JSON.parse(await fs.readFile(ref,'utf8'));
const service=await read(path.join(directory,'service.json'));
assert.match(service.origin,/^http:\/\/127\.0\.0\.1:\d+$/u);
assert.equal(service.liveEnabled,false);
const selectedOpening=process.argv[3];
if(selectedOpening)assert.match(selectedOpening,/^pvp-engineering-web-[a-z0-9-]+-skirmish\.public\.json$/u);
const builderEvidence=process.argv.find(arg=>arg.startsWith('--builder-evidence='))?.slice('--builder-evidence='.length);
if(builderEvidence)assert.ok(selectedOpening&&/^pvp-builder-media-web-v\d+\.public\.json$/u.test(builderEvidence));
const opening=await read(path.join(directory,selectedOpening??'pvp-engineering-web-firebat-skirmish.public.json'));
if(selectedOpening)assert.equal(opening.abilityScope,service.newRoomAbilityScope);
assert.ok(['passed_scoped_web','verified_signed_media_checkpoint'].includes(opening.status));
assert.equal(opening.sourceHash,service.sourceHash);
const {roomId,stateHash,signedActions,roachlingSummon,deployments}=opening.results[0];
const firebatSeat=deployments?.find(row=>row.recordKey==='army_units:firebat')?.side??(roachlingSummon?'player1':'player2');
const slayerSeat=deployments?.find(row=>row.recordKey==='army_units:slayer__stalker_')?.side??(deployments?null:'player1');
const inheritedUnits=roachlingSummon?[
  {recordKey:'army_units:corpser__roach_',label:/^Corpser.* · player2$/u,
    modelIds:[roachlingSummon.parentPieceId+'-model-1']},
  {recordKey:'army_units:roachling',label:/^Roachling.* · player2$/u,modelIds:roachlingSummon.modelIds},
]:[];
let builderUnitMedia;
if(roachlingSummon){
  assert.equal(roachlingSummon.revision,signedActions);
  assert.equal(roachlingSummon.modelIds.length,3);
}
if(builderEvidence||roachlingSummon){
  const builder=await read(path.join(root,'docs/development/wave4/evidence',
    builderEvidence??'pvp-builder-media-web-v22.public.json'));
  assert.equal(builder.status,'passed_engineering_builder_media');
  assert.equal(builder.sourceHash,opening.sourceHash);
  assert.equal(builder.abilityScope,opening.abilityScope);
  builderUnitMedia=builder.mediaBindings.filter(row=>row.recordKey.startsWith('army_units:'));
}
const checkLocalBgm=Boolean(builderEvidence||roachlingSummon);
const seats=await read(path.join(directory,'rooms',roomId,roomId+'.seats.private.json'));
const api=service.origin+'/starcraft-tmg-level3/api/v1/rooms/'+roomId;
const views=[];
async function verifyLocalSelectionVoice(page,selectedVoicePaths){
  await page.getByRole('button',{name:/^(开启语音|Enable voice)$/u}).click();
  await page.waitForFunction(expected=>window.wave4MediaAudio.some(element=>
    expected.includes(new URL(element.src).pathname)&&element.currentTime>0),selectedVoicePaths);
  await page.getByRole('button',{name:/^(关闭语音|Mute voice)$/u}).click();
}
async function verifyLocalBgm(page){
  const [picker]=await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button',{name:/^(选择 BGM|Choose BGM)$/u}).click(),
  ]);
  await picker.setFiles(path.join(root,'assets/client/battlefield/voice/development-internal/goliath/TerranGoliathWhat01SC1.ogg'));
  await page.getByRole('button',{name:/^(播放 BGM|Play BGM)$/u}).click();
  await page.waitForFunction(()=>window.wave4MediaAudio.some(element=>
    element.src.startsWith('blob:')&&element.loop&&element.currentTime>0&&!element.paused));
  await page.getByRole('button',{name:/^(暂停 BGM|Pause BGM)$/u}).click();
  await page.waitForFunction(()=>window.wave4MediaAudio.find(element=>element.src.startsWith('blob:'))?.paused===true);
}
const browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});
try{
  for(const [seatKey,viewport] of [['player1',{width:1280,height:900}],['player2',{width:390,height:844}]]){
    const page=await browser.newPage({viewport});
    page.setDefaultTimeout(90000);
    try{
      if(checkLocalBgm)await page.addInitScript(()=>{
        window.wave4MediaAudio=[];
        const original=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(...args){
          if(!window.wave4MediaAudio.includes(this))window.wave4MediaAudio.push(this);
          return Reflect.apply(original,this,args);
        };
      });
      await page.route('**/*',route=>{
        const url=new URL(route.request().url());
        return url.origin===service.origin||['blob:','data:'].includes(url.protocol)?route.continue():route.abort();
      });
      const headers={authorization:'Bearer '+seats[seatKey].seatToken};
      const roomRequest={headers,timeout:240000};
      const getProjection=async()=>{
        const response=await page.request.get(api,roomRequest);
        assert.equal(response.ok(),true);
        const {result}=await response.json();
        assert.equal(result.projection.viewer.seatKey,seatKey);
        assert.equal(result.projection.room.stateRevision,signedActions);
        assert.equal(result.projection.room.stateHash,stateHash);
        return result.projection;
      };
      const before=await getProjection();
      const {releaseBinding}=before.matchBinding;
      const recovery=await page.request.post(api+'/recovery-tickets',{...roomRequest,data:{}});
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
      if(builderUnitMedia)assert.deepEqual(
        Object.fromEntries(Object.entries(sources.units).map(([recordKey,media])=>[recordKey,media.status])),
        Object.fromEntries(builderUnitMedia.map(({recordKey,status})=>[recordKey,status])));
      const invalid=new URL(manifest.url());
      invalid.searchParams.set('datasetHash','0'.repeat(64));
      assert.equal((await page.request.get(invalid.href)).status(),404);
      await page.getByRole('button',{name:new RegExp('^Firebat.* · '+firebatSeat+'$','u')}).first().click();
      const label=page.getByTestId('battlefield-release-unit-media');
      await label.scrollIntoViewIfNeeded();
      assert.match(await label.innerText(),/官方商品照|Official product photo/u);
      await page.waitForFunction(expected=>[...document.images].some(image=>
        /official product photo|官方商品照/u.test(image.alt)
        &&new URL(image.src).pathname===expected&&image.complete&&image.naturalWidth>0),
      sources.units['army_units:firebat'].path);
      await page.screenshot({path:path.join(directory,'battlefield-firebat-'+seatKey+'.png')});
      const displayedInheritedUnits=[];
      for(const {recordKey,label:unitLabel,modelIds} of inheritedUnits){
        const media=resolveStarcraftTmgBattlefieldUnitMediaV1(recordKey,{releaseChannel:'public_user_authorized'});
        assert.equal(media.communicationChannel,'roach');
        for(const modelId of modelIds){
          const token=page.locator('image[id="battlefield-model-portrait-'+modelId+'"]');
          const imagePath=await token.getAttribute('href')??await token.getAttribute('xlink:href');
          assert.ok(imagePath);
          assert.equal(new URL(imagePath,service.origin).pathname,media.identityPortraitPath);
        }
        const identity=await page.request.get(service.origin+media.identityPortraitPath);
        assert.equal(identity.ok(),true);
        assert.ok((await identity.body()).length>0);
        await page.getByRole('button',{name:unitLabel}).first().click();
        await page.getByText(/^(共用通讯形象|Shared comms).*roach$/u).first().waitFor();
        await page.waitForFunction(expected=>[...document.images].some(image=>
          /communication portrait$/u.test(image.alt)
          &&new URL(image.src).pathname===expected&&image.complete&&image.naturalWidth>0),
        media.activePortraitPath);
        displayedInheritedUnits.push({recordKey,boardIdentityPath:media.identityPortraitPath,models:modelIds.length,
          communicationChannel:media.communicationChannel});
      }
      if(roachlingSummon){
        const roachlingMedia=resolveStarcraftTmgBattlefieldUnitMediaV1('army_units:roachling',{releaseChannel:'public_user_authorized'});
        await verifyLocalSelectionVoice(page,roachlingMedia.voice.selected);
      }else if(slayerSeat){
        await page.getByRole('button',{name:new RegExp('^Slayer.* · '+slayerSeat+'$','u')}).first().click();
        assert.match(await label.innerText(),/^(官方卡图未提供|Official card image unavailable)$/u);
      }
      if(checkLocalBgm)await verifyLocalBgm(page);
      const after=await getProjection();
      assert.deepEqual(after.state,before.state);
      const replay=await page.request.get(api+'/replay',roomRequest);
      assert.equal(replay.ok(),true);
      const {result}=await replay.json();
      assert.equal(result.matchesCurrent,true);
      views.push({seatKey,viewportWidth:viewport.width,firebatPhotoLoaded:true,
        ...(roachlingSummon?{inheritedUnitMedia:displayedInheritedUnits,selectionVoicePlayed:true}
          :slayerSeat?{slayerSourceLabelVisible:true}:{}),
        ...(checkLocalBgm?{localBgmLoopAndPauseVerified:true}:{}),
        stateHashUnchanged:true,replayMatchesCurrent:true});
    }finally{await page.close();}
  }
}finally{await browser.close();}
const report={
  schema:'starcraft_tmg_wave4_battlefield_media_web_v1',status:'passed_engineering_battlefield_media',
  directoryRef:path.relative(root,directory),roomId,signedActions,stateHash,views,
  ...(selectedOpening?{abilityScope:opening.abilityScope,sourceHash:opening.sourceHash}:{}),
  ...(roachlingSummon?{summonedPieceId:roachlingSummon.createdPieceId}:{}),
  ...(builderUnitMedia?{builderUnitMediaStatusMatched:true}:{}),
  ...(builderEvidence?{builderEvidenceRef:'docs/development/wave4/evidence/'+builderEvidence}:{}),
  newUnitMediaSources:11,sourceHeldDefinitions:39,
  fullMatchAdmission:false,modelCalls:0,trainingTruth:false,
};
const evidenceDirectory=selectedOpening?directory:path.join(root,'docs/development/wave4/evidence');
await atomicWrite(path.join(evidenceDirectory,'pvp-battlefield-media-web.public.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
