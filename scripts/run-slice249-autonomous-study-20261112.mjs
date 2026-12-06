import fs from 'node:fs/promises';import path from 'node:path';import {DatabaseSync} from 'node:sqlite';
import {createSlice249LearningProductHostV1} from './support/slice249-learning-product-host-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {readStarcraftTmgDeepSeekCredentialFromKeychainV1} from '../packages/secure-provider-runtime/keychain-credential-ingress-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=path.resolve(process.argv[2]),game=process.argv[3],route=process.argv[4];
if(!['daelaam','daybreak'].includes(game)||!['RW','RS','RMV'].includes(route))throw Error('REGISTERED_GAME_ROUTE_REQUIRED');
const factReviewFile=process.argv.find(a=>a.startsWith('--fact-review-file='))?.slice('--fact-review-file='.length)||'fact-review.json';
const factReviewMode=process.argv.includes('--fact-review')||process.argv.some(a=>a.startsWith('--fact-review-file='));
if(factReviewMode&&route!=='RW')throw Error('WIKI_FACT_REVIEW_ROUTE_REQUIRED');
const evaluationFile=process.argv.find(a=>a.startsWith('--evaluate='))?.slice('--evaluate='.length);
if(evaluationFile&&factReviewMode)throw Error('SEPARATE_FACT_REVIEW_AND_EVALUATION');
const dir=root+'/live/'+game+'-'+route;await fs.mkdir(dir,{recursive:true});let host;
const write=(name,value)=>fs.writeFile(dir+'/'+name,JSON.stringify(value,null,2));
try{
 const registeredEvaluationOpportunities=evaluationFile?[JSON.parse(await fs.readFile(path.resolve(dir,evaluationFile),'utf8'))]:[];
 const registeredFactReviews=factReviewMode?[JSON.parse(await fs.readFile(path.resolve(dir,factReviewFile),'utf8'))]:[];
 const definitionFile=process.argv.find(a=>a.startsWith('--definition-file='))?.slice('--definition-file='.length);
 const definition=JSON.parse(await fs.readFile(definitionFile?path.resolve(root,'registered',definitionFile):root+'/registered/definition-'+game+'-'+route+'.json','utf8'));
 if(!definition.id?.startsWith('autonomous-'+game+'-'+route+'-'))throw Error('REGISTERED_DEFINITION_GAME_ROUTE_MISMATCH');
 const battleData=JSON.parse(await fs.readFile('output/pdf/2026-11-11-battle-reports/战报核对数据.json','utf8'));
 const original=Object.entries(battleData.battles).find(([k])=>k.toLowerCase()===game)[1].sourceDirectory;
 const owner=JSON.parse(await fs.readFile(original+'/runner-private.json','utf8'));
 const db=new DatabaseSync(original+'/room.sqlite',{readOnly:true});db.exec('PRAGMA busy_timeout=5000');const row=db.prepare('select room_id,aggregate_cipher from sc_rooms').get();db.close();
 const codec=createStarcraftTmgPrivatePayloadCodec({key:owner.storeEncryptionKeyBase64,keyId:JSON.parse(row.aggregate_cipher).keyId});
 const aggregate=codec.decode(row.aggregate_cipher,'room:'+row.room_id+':aggregate');
 if(process.argv.includes('--binding-only')){await write('binding-check.json',{status:'passed',sourceReadOnly:true,definitionId:definition.id,definitionFile:definitionFile||'definition-'+game+'-'+route+'.json',featureScales:definition.training?.player1?.memento2?.featureScales||null,roomBindingPresent:Boolean(row.room_id&&aggregate.envelope.matchBinding),realModelCalls:0,nativeActions:0});process.exit(0);}
 host=await createSlice249LearningProductHostV1({directory:dir+'/host',fixtureRoot:await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()}),registeredDefinitions:[definition],registeredFactReviews,registeredEvaluationOpportunities,
  bindingsBySeat:Object.fromEntries(['player1','player2'].map(s=>[s,{roomId:row.room_id,matchBinding:aggregate.envelope.matchBinding}])),
  credentialIngress:()=>readStarcraftTmgDeepSeekCredentialFromKeychainV1(),authorize:()=>true,
  experimentQuotaStopFile:path.resolve('build/r1-battle-matrix-e242-AcuVPu/ds-quota-stop.json')});
 let r=await host.product.start({id:definition.id,definitionId:definition.id,route});
 if(factReviewMode)r=await host.product.reviseWikiCandidate({id:definition.id,reviewId:registeredFactReviews[0].id});
 if(r.status==='paused'&&process.argv.includes('--resume'))r=await host.product.resume(definition.id);
 // The method runtime owns repetition, saved replies, and bounded semantic recovery.
 // This driver stops at the first candidate/evaluation boundary for factual review.
 // It cannot publish or manufacture a favourable result.
 while(r.status==='running'&&(evaluationFile?['methods','evaluation'].includes(r.phase):factReviewMode?r.phase==='wiki_fact_revision':r.phase==='methods'&&r.stageIndex<(route==='RMV'?2:1))){
  await write('progress.json',{...host.product.status(r),pid:process.pid,at:new Date().toISOString(),processRunning:true});
  await fs.writeFile(dir+'/heartbeat.json',JSON.stringify({pid:process.pid,stage:r.stageIndex,pending:r.pending,at:new Date().toISOString()}));
  r=await host.product.advance(definition.id);
 }
 await write(evaluationFile?'evaluation-result.json':factReviewMode?'fact-revision-result.json':'result.json',{...host.product.status(r),stoppedAt:r.status==='running'?'candidate_fact_review_boundary':'method_stop',processRunning:false,originalStudiesUntouched:true,automaticPublication:false,at:new Date().toISOString()});
 console.log(JSON.stringify({id:definition.id,status:r.status,stage:r.stageIndex,phase:r.phase,modelEffectivenessProven:false}));
}catch(e){await write('stop.json',{code:e.code||e.message,stack:e.stack,processRunning:false,at:new Date().toISOString()});process.exitCode=1;console.error(e.code||e.message)}
finally{await host?.close()}
