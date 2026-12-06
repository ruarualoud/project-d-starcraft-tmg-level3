import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {resumeSlice249FixtureV1} from './support/slice249-resume-fixture-v1.mjs';
import {createActiveSandboxRoomPortV1} from '../packages/strategy-skills/active-sandbox-room-port-v1.mjs';
import {freezeActiveSandboxExperiencesV1} from '../packages/strategy-skills/active-sandbox-experience-v1.mjs';
import {createActiveSandboxExplorationV1} from '../packages/strategy-skills/active-sandbox-exploration-v1.mjs';
import {createActiveSandboxAgentDriverV1} from '../packages/strategy-skills/active-sandbox-agent-driver-v1.mjs';
import {createActiveSandboxProviderSessionV1} from '../packages/strategy-skills/active-sandbox-provider-session-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {renderActiveSandboxBoardFrameV1} from '../packages/strategy-skills/active-sandbox-board-frame-v1.mjs';
import {readStarcraftTmgDeepSeekCredentialFromKeychainV1} from '../packages/secure-provider-runtime/keychain-credential-ingress-v1.mjs';
const [source,live,configFile,out,trialConfigurationFile]=process.argv.slice(2);
const trialConfiguration=trialConfigurationFile?JSON.parse(await fs.readFile(trialConfigurationFile,'utf8')):{};
const id=trialConfiguration.id||'sandbox-fight-pilot';
const report={status:'running',realModelCalls:0,steps:[],originalRoomWrites:0,trainingTruth:false,strategyImprovementProven:false};
let roomStore,store,browser;const sessions=new Map();
const json=async p=>JSON.parse(await fs.readFile(p,'utf8'));
await fs.mkdir(out,{recursive:true,mode:0o700});
const previous=await json(out+'/result.json').catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
if(previous){const ref='attempt-'+Date.now()+'.json';await fs.writeFile(out+'/'+ref,JSON.stringify(previous,null,2));report.steps=previous.steps||[];report.previousAttempts=[...(previous.previousAttempts||[]),ref];}
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
try{
 assert.equal((await json(trialConfiguration.engineeringEvidenceFile||'build/ticket-23-slice-249-fight-handoff-v1/result.json')).status,'passed');
 if(!await fs.access(out+'/room.sqlite').then(()=>true,()=>false))await fs.copyFile(live+'/room.sqlite',out+'/room.sqlite');
 const r=await resumeSlice249FixtureV1({source,live,configFile,roomFile:out+'/room.sqlite'});roomStore=r.roomStore;
 const port=createActiveSandboxRoomPortV1({roomRuntime:r.fixture.roomRuntime,rulesRuntime:r.fixture.rulesRuntime,bindings:r.bindings,sourceRoomIds:[r.owner.roomId]});
 const oldDb=new DatabaseSync(live+'/exploration.sqlite',{readOnly:true});const old=JSON.parse(oldDb.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get('sandbox-agent-pilot').record_json);oldDb.close();
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1080,height:760}});
 const framePort={async capture(o){const {svg}=renderActiveSandboxBoardFrameV1(o);const ref=o.branchId+'-r'+o.stateRevision+'-'+o.seat+'.png';
 await page.setContent('<body style="margin:0">'+svg+'</body>');await page.screenshot({path:out+'/'+ref});const bytes=await fs.readFile(out+'/'+ref);
 return {ref,stateHash:o.stateHash,seat:o.seat,mimeType:'image/png',sha256:createHash('sha256').update(bytes).digest('hex')};},async read(f){return fs.readFile(out+'/'+f.ref);}};
 store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});
 const sandbox=createActiveSandboxExplorationV1({store,roomPort:port,framePort});
 let experienceCollectionsBySeat=null;
 if(trialConfiguration.experienceSource){
   const {directory,reviewId}=trialConfiguration.experienceSource;
   assert(directory&&reviewId,'Explicit saved experience source required');
   const db=new DatabaseSync(directory+'/exploration.sqlite',{readOnly:true});
   let sourceState;try{const row=db.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get(reviewId);assert(row,'Experience source not found');sourceState=JSON.parse(row.record_json);}finally{db.close();}
   experienceCollectionsBySeat=await freezeActiveSandboxExperiencesV1({store,sourceState,
     sourceRef:directory+'/exploration.sqlite#'+reviewId,generationId:id});
   report.experienceSource={directory,reviewId,collections:experienceCollectionsBySeat};
 }
 if(!await store.load(id))await sandbox.create({id,source:{...old.source,continuationAfterSavedActions:2},branches:old.branches,bundlesBySeat:old.bundlesBySeat,
   maxActionsPerTrial:trialConfiguration.maxActionsPerTrial??1,
   designTiming:trialConfiguration.designTiming||'trial_start_v1',
   experimentContract:trialConfiguration.experimentContract||null,experienceCollectionsBySeat,
   ...(trialConfiguration.completionPolicy?{completionPolicy:trialConfiguration.completionPolicy}:{})});
 async function sessionForSeat(seat,trial){const key=trial+'-'+seat;if(sessions.has(key))return sessions.get(key);
 const aggregate=await roomStore.loadRoom(old.branches[trial].branchId);
 const session=await createActiveSandboxProviderSessionV1({roomId:aggregate.roomId,seatKey:seat,matchBinding:aggregate.envelope.matchBinding,
 dataDirectory:out+'/providers/'+key,credentialIngress:readStarcraftTmgDeepSeekCredentialFromKeychainV1,
 experimentQuotaStopFile:path.resolve('build/r1-battle-matrix-e242-AcuVPu/ds-quota-stop.json')});sessions.set(key,session);return session;}
 const driver=createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat});
 while((await sandbox.read(id)).status!=='complete'){const step=await driver.step(id);report.steps.push({role:step.role,seat:step.seat,trial:step.trialIndex,status:step.status,operationId:step.operationId});await save();console.log(JSON.stringify(report.steps.at(-1)));}
 report.status='passed';
}catch(e){report.status='stopped';report.error={code:e.code||null,message:e.message,stack:e.stack};}
finally{
 if(store){const state=await store.load(id);if(state){await fs.writeFile(out+'/candidate-memories.json',JSON.stringify(state.candidateMemories,null,2));await fs.writeFile(out+'/native-events.json',JSON.stringify(state.events,null,2));report.newNativeActions=state.events.length;}
 const cursor=await store.load(id+':driver');report.requests=[];for(const ref of [...new Set([...(cursor?.completed||[]),cursor?.pending].filter(Boolean))]){const op=await store.load(ref);if(!op)continue;
 const n=report.requests.length;await fs.writeFile(out+'/request-'+n+'.json',JSON.stringify({...op.artifact,visualInputs:op.artifact?.visualInputs?.map(v=>({...v,data:'[PNG saved separately]'}))},null,2));
 if(op.providerResult)await fs.writeFile(out+'/reply-'+n+'.json',JSON.stringify(op.providerResult,null,2));
 report.requests.push({ref,role:op.role,seat:op.seat,trial:op.trialIndex,status:op.status,model:op.providerProfile?.model,usage:op.providerResult?.usageReceipt,providerEvidence:op.providerResult?.providerEvidence});}
 report.realModelCalls=report.requests.filter(r=>r.status!=='prepared').length;store.close();}
 for(const session of sessions.values())await session.close();await browser?.close();roomStore?.close();await save();console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
