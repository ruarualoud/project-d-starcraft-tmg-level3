import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import {DatabaseSync} from 'node:sqlite';
import {setTimeout as wait} from 'node:timers/promises';
import {createStarcraftTmgPrivatePayloadCodec} from '../../../../packages/room-store/room-store-v1.mjs';

const base=new URL('../',import.meta.url), out=new URL('./',import.meta.url);
const launchPath=new URL('observer.public.json',new URL('rooms/authored-2e06ce5dea965b596e78ba81c980e78957d044ed/',base));
const launch=JSON.parse(await fs.readFile(launchPath,'utf8'));
const room=new URL('rooms/'+launch.roomId+'/',base);
const priv=JSON.parse(await fs.readFile(new URL('host.private.json',room),'utf8'));
const codec=createStarcraftTmgPrivatePayloadCodec({key:priv.storeKey,keyId:priv.roomId+'-store'});
const db=new DatabaseSync(new URL('room.sqlite',room).pathname,{readOnly:true});
const require=createRequire('/Users/rualoud/Downloads/codex_project/project-d/package.json');
const browser=await require('playwright').chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1800,height:1400},deviceScaleFactor:1});
page.setDefaultTimeout(10000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
let boundOrigin=null,last=null,initialCaptured=false;
const events=[];
async function connect(){
  const current=JSON.parse(await fs.readFile(launchPath,'utf8'));
  if(current.roomId!==priv.roomId)throw Error('OBSERVER_ORIGINAL_ROOM_CHANGED');
  const origin=new URL(current.joinUrl).origin;
  if(origin!==boundOrigin){
    console.log(JSON.stringify({stage:'opening_existing_page',origin}));
    await page.goto(origin+'/apps/starcraft-tmg-battle-lab/index.html?observer=1',{waitUntil:'domcontentloaded',timeout:15000});
    boundOrigin=origin;
  }
  await page.locator('[data-room-id]').fill(priv.roomId);
  await page.locator('[data-seat-token]').fill('');
  await page.locator('[data-command="bind"]').click({timeout:5000});
  console.log(JSON.stringify({stage:'existing_page_bind_submitted'}));
}
async function waitForRevision(target){
  await page.waitForFunction(revision=>{
    const value=document.querySelector('[data-state-revision]')?.textContent??'';
    const n=Number(value.match(/\d+/)?.[0]);return Number.isFinite(n)&&n>=revision;
  },target,{timeout:15000});
}
async function capture(stem,metadata){
  const panel=new URL(stem+'.png',out).pathname;
  await page.locator('.battle-panel').screenshot({path:panel,timeout:10000});
  await page.screenshot({path:new URL(stem+'-full.png',out).pathname,fullPage:true,timeout:10000});
  const event={...metadata,url:page.url(),roomId:priv.roomId,
    visibleRevision:await page.locator('[data-state-revision]').textContent(),
    visibleModels:await page.locator('[data-model-count]').textContent(),screenshot:panel,
    screenshotKind:'actual_existing_battle_lab_page',pageErrors:[...errors],observedAt:new Date().toISOString(),trainingTruth:false};
  events.push(event);await fs.writeFile(new URL('real-page-screenshots.public.json',out),JSON.stringify(events,null,2));
  console.log(JSON.stringify(event));
}
try{for(;;){
  const meta=db.prepare('SELECT state_revision FROM sc_rooms').get();
  if(!initialCaptured||meta.state_revision!==last?.revision){
    const agg=codec.decode(db.prepare('SELECT aggregate_cipher FROM sc_rooms').get().aggregate_cipher,'room:'+priv.roomId+':aggregate');
    const state=agg.envelope.state,current={revision:agg.stateRevision,round:state.round,phase:state.phase,stateHash:agg.envelope.stateHash,scores:state.scores,terminal:Boolean(state.terminal||state.gameOver)};
    const boundary=last&&(last.round!==current.round||last.phase!==current.phase||current.terminal);
    try{
      if(!initialCaptured)await connect();else await page.locator('[data-command="refresh"]').click({timeout:5000});
      await waitForRevision(current.revision);
      if(!initialCaptured){await capture('original-room-real-page-r'+current.revision,{...current,kind:'initial_actual_page'});initialCaptured=true;}
      if(boundary)await capture('round-'+last.round+'-'+last.phase+'-actual-through-r'+current.revision,{...current,kind:'phase_completed',completedRound:last.round,completedPhase:last.phase});
      last=current;
      if(current.terminal)break;
    }catch(error){console.log(JSON.stringify({kind:'actual_page_pending',revision:current.revision,error:error.message.slice(0,240),pageErrors:errors.slice(-3),body:(await page.locator('body').innerText().catch(()=>'' )).slice(0,700)}));}
  }
  await wait(5000);
}}finally{db.close();await browser.close();}
