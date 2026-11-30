import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const directory=path.resolve(process.argv[2]);
assert.ok(directory.startsWith(path.join(root,'build/wave4-web')+path.sep));
const {origin,sourceHash,liveEnabled,setups,newRoomAbilityScope}=JSON.parse(await fs.readFile(path.join(directory,'service.json'),'utf8'));
assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/u);
assert.equal(liveEnabled,false);
const scopedRelease=process.argv.includes('--scoped-release');
if(scopedRelease)assert.match(newRoomAbilityScope,/^scoped_native_abilities_v\d+$/u);
const sourceDirectory=path.join(root,'content/source-releases/wave4-20261127');
const previous=JSON.parse(await fs.readFile(path.join(sourceDirectory,'compatibility/wave3-dataset.json'),'utf8'));
const reviewedPhoto=JSON.parse(await fs.readFile(path.join(sourceDirectory,'firebat-product-20261128/unit-base-source.json'),'utf8')).productImage;
const setupUrl=origin+'/starcraft-tmg-level3/roster-planning/v1/match-setup';
const views=[];
let mediaCount, mediaBindings;
const browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});
try{
  const checks=[
    {scale:'Skirmish',viewport:{width:1280,height:900},race:'Terran',faction:'Terran Armed Forces',unit:'Firebat',unitId:'firebat'},
    {scale:'Standard',viewport:{width:390,height:844},race:'Zerg',faction:"Stukov's Forces",unit:'Infested Marine',unitId:'infested_marine'},
  ];
  if(scopedRelease)checks.push({scale:'Skirmish',viewport:{width:390,height:844},race:'Protoss',
    factionId:'tal_darim',unit:'Slayer',unitId:'slayer__stalker_'});
  for(const check of checks){
    const setup=setups.find(row=>row.scale===check.scale);
    const page=await browser.newPage({viewport:check.viewport});
    page.setDefaultTimeout(90000);
    try{
      await page.route('**/*',route=>{
        const url=new URL(route.request().url());
        return url.origin===origin||['blob:','data:'].includes(url.protocol)?route.continue():route.abort();
      });
      const response=await page.request.get(setupUrl,{headers:{'x-starcraft-match-setup':setup.id}});
      assert.equal(response.ok(),true);
      const {catalogue,setup:releaseSetup}=await response.json();
      if(scopedRelease)assert.equal(releaseSetup.releaseSelection.abilityScope,newRoomAbilityScope);
      assert.equal(catalogue.source.releaseSourceHash,sourceHash);
      const rows=[...catalogue.units,...catalogue.cards];
      assert.ok(!rows.some(row=>['alarak','archon','infested_goliath','infested_siege_tank'].includes(row.id)));
      assert.equal(catalogue.units.find(row=>row.id==='marine').releaseMedia,undefined);
      const media=rows.filter(row=>row.releaseMedia);
      const newRows=[[catalogue.units,'army_units'],[catalogue.cards,'tactical_cards']]
        .flatMap(([records,prefix])=>records.map(row=>({row,recordKey:prefix+':'+row.id})))
        .filter(({row,recordKey})=>!previous.recordsByKey[recordKey]&&!row.frontUrl);
      assert.deepEqual(media.map(row=>row.id),newRows.map(({row})=>row.id));
      const bindings=newRows.map(({row,recordKey})=>({recordKey,status:row.releaseMedia.status}));
      mediaBindings??=bindings;
      assert.deepEqual(bindings,mediaBindings);
      const photos=media.filter(row=>row.releaseMedia.status==='reviewed_product_photo');
      assert.deepEqual(photos.map(row=>row.id),['firebat']);
      const unavailable=media.filter(row=>row.releaseMedia.status==='source_unavailable');
      assert.ok(unavailable.some(row=>row.id==='reaver')&&unavailable.some(row=>row.id==='stukov_s_forces')
        &&unavailable.some(row=>row.id==='tal_darim'));
      assert.equal(media.length,photos.length+unavailable.length);
      mediaCount={reviewedProductPhotos:photos.length,unavailableCardImages:unavailable.length+photos.length};
      const {path:photoPath,byteHash}=photos[0].releaseMedia;
      assert.equal(byteHash,reviewedPhoto.byteHash);
      assert.match(photoPath,/^\/starcraft-tmg-level3\/media\/v1\/firebat-product-[a-f0-9]{64}\.png$/u);
      const photo=await page.request.get(origin+photoPath);
      assert.equal(photo.status(),200);
      assert.equal(photo.headers()['content-type'],'image/png');
      const bytes=await photo.body();
      assert.equal(bytes.length,reviewedPhoto.byteLength);
      assert.equal(createHash('sha256').update(bytes).digest('hex'),byteHash);
      await page.goto(origin+'/army?matchSetupId='+encodeURIComponent(setup.id),{waitUntil:'domcontentloaded'});
      await page.getByTestId('army-new-'+check.race).click();
      const factionId=check.factionId??(check.race==='Zerg'?'stukov_s_forces':null);
      if(factionId)await page.getByTestId('release-media-'+factionId).waitFor();
      const factionName=factionId?catalogue.cards.find(card=>card.id===factionId&&card.isFactionCard).name:check.faction;
      await page.getByText(factionName,{exact:true}).click();
      if(check.race==='Zerg'){
        const tacticalLabel=page.getByTestId('release-media-healing_pathogen');
        if(!await tacticalLabel.isVisible()){
          await page.getByRole('button',{name:/^2\. (Tactical Cards|战术卡)/u}).click();
        }
        await tacticalLabel.waitFor();
      }
      await page.getByText(/^(Roster|编队) \(0\)$/u).click();
      await page.getByText(/^\+ (Add Unit|添加单位)$/u).click();
      await page.getByPlaceholder(/^(Search units\.\.\.|搜索单位\.\.\.)$/u).fill(check.unit);
      const label=page.getByTestId('release-media-'+check.unitId);
      assert.match(await label.innerText(),/Official card image unavailable|官方卡图未提供|card image unavailable|卡图未提供/u);
      if(check.unitId==='firebat'){
        await page.getByRole('button',{name:/View official product photo · Firebat|查看官方商品照 · Firebat/u}).click();
        await page.waitForFunction(expected=>{
          return [...document.images].some(image=>image.alt==='Firebat'
            &&new URL(image.src).pathname===expected&&image.complete&&image.naturalWidth>0);
        },photoPath);
      }
      await page.screenshot({path:path.join(directory,check.unitId+'-media.png')});
      views.push({scale:check.scale,viewportWidth:check.viewport.width,unitId:check.unitId,
        sourceLabelVisible:true,reviewedPhotoExpanded:check.unitId==='firebat',
        ...(factionId?{factionSourceLabelVisible:true}:{}),...(check.race==='Zerg'?{tacticalSourceLabelVisible:true}:{})});
    }finally{await page.close();}
  }
}finally{await browser.close();}
const result={
  schema:'starcraft_tmg_wave4_pvp_media_web_v1',status:'passed_engineering_builder_media',
  directoryRef:path.relative(root,directory),sourceHash,...(scopedRelease?{abilityScope:newRoomAbilityScope}:{}),...mediaCount,mediaBindings,views,
  sourceHeldDefinitions:39,fullMatchAdmission:false,modelCalls:0,trainingTruth:false,
};
const evidenceDirectory=scopedRelease?directory:path.join(root,'docs/development/wave4/evidence');
await atomicWrite(path.join(evidenceDirectory,'pvp-builder-media-web.public.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));
