import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameLearningMethodsV1} from '../packages/strategy-skills/postgame-learning-methods-v1.mjs';
import {createVistaProductDevelopmentPortV1} from '../packages/strategy-skills/vista-product-development-port-v1.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createPostgameLearningProviderV1} from '../packages/strategy-skills/postgame-learning-provider-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {readSlice249ExecutionEvidenceV1} from './support/slice249-execution-evidence-v1.mjs';
import {createF6EngineeringDecisionFactoryV1} from './support/slice249-f6-engineering-decision-v1.mjs';
import {createSandboxInjectedProviderV1} from './support/slice249-injected-provider-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,providerInjections:0,nativeActions:0,metaInjections:0};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));let store,port,decisionStores=[];
try{
 const input=JSON.parse(await fs.readFile('build/ticket-23-slice-249-vista-engineering-v1/input.json')).input;
 const fixtureRoot=await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()});
 const original=path.resolve('build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-known-enemy-a1');
 const secret=JSON.parse(await fs.readFile(original+'/runner-private.json'));const db=new DatabaseSync(original+'/room.sqlite',{readOnly:true});
 const row=db.prepare('select room_id,aggregate_cipher from sc_rooms').get();db.close();
 const codec=createStarcraftTmgPrivatePayloadCodec({key:secret.storeEncryptionKeyBase64,keyId:JSON.parse(row.aggregate_cipher).keyId});
 const agg=codec.decode(row.aggregate_cipher,'room:'+row.room_id+':aggregate');
 let phase='read',fault=true,wire,sends=0,executionKey;
 const request={id:'boundary-frames-product',stage:'vista',scope:{experimentId:'boundary-frames',route:'RMV',ownerSeat:'player1'},baselineBundle:input.strategyBundle,opponentBundle:input.opponentBundle,
  configuration:{development:[{handle:'scene',label:'Actual Native boundary',ancestryGroup:input.source.ancestryGroup,canExplore:true}],roundLimit:2,
   evaluation:{subjectSeat:'player1',cases:[{id:'unused-heldout',source:{...input.source,ancestryGroup:'unopened-heldout'}}],seeds:['seed'],repetitions:1,controls:input.controls,horizon:input.horizon,criterion:{primary:'score',direction:'increase',minDelta:0,guards:[]}}}};
 const forbidden=async()=>{throw Error('EVALUATION_OR_REAL_MODEL_FORBIDDEN')};
 function makeMethods(){
  const factory=createSlice249ProductBranchFactoryV1({outputRoot:out+'/branches',fixtureRoot,
   decisionPortFactory:createF6EngineeringDecisionFactoryV1({report,decisionStores,queryMemory:false}),
   onBoundary:async({current,input})=>{report.nativeActions=current.stateRevision;executionKey=input.executionKey;await save();if(fault){fault=false;throw Error('INJECTED_AFTER_NATIVE_BEFORE_RESULT_FRAME')}}});
  const executor=createPostgameProductBranchExecutorV1({store,openBranch:factory});
  return createPostgameLearningMethodsV1({store,directory:out+'/methods',evaluationMatrix:{create:forbidden,step:forbidden},
   vistaMetaFactory:async()=>({async send(p){report.metaInjections++;
    if(phase==='read'){phase='probe';return {read:{handle:'scene'}}}
    if(phase==='probe'){phase='after';return {explore:{handle:'scene',hypothesis:'Verify actual pre/post board state and action; no claim of strategy improvement.'}}}
    const result=p.delivered.find(d=>d.kind==='explore').result;
    const frames=result.evidence.boundaryFrames;assert.equal(frames.before.stateRevision,0);assert.equal(frames.after.stateRevision,1);
    assert.notEqual(frames.before.stateHash,frames.after.stateHash);assert.equal(result.evidence.transitions.length,1);
    const options={roomId:row.room_id,matchBinding:agg.envelope.matchBinding,seatKey:'player1',dataDirectory:out+'/provider',credentialIngress:async()=>({credentialBytes:Buffer.from('injected-not-a-live-key')}),
     spawnProcess:createSandboxInjectedProviderV1({answer:async()=>{sends++;return {channels:{learning:{retain:{reason:'双图与Native已返回；本次是工程Pass，不声明学到了优势。'}}}}},onWire:b=>{wire=b}})};
    port=createPostgameLearningProviderV1({store,id:'frames-meta-visual',sessionOptions:options});
    const answer=await port.send(p);await port.close();port=null;
    const images=wire.messages.flatMap(m=>Array.isArray(m.content)?m.content.filter(c=>c.type==='image_url'):[]);
    assert.equal(images.length,2);assert.equal(images[0].image_url.url,'data:image/png;base64,'+frames.before.image.data);
    assert.equal(images[1].image_url.url,'data:image/png;base64,'+frames.after.image.data);
    await fs.writeFile(out+'/delivery-summary.json',JSON.stringify({before:{...frames.before,image:undefined},after:{...frames.after,image:undefined},visualInputs:images.length,action:result.evidence.transitions[0].observedFacts.decision},null,2));
    return answer;
   }}),vistaDevelopmentFactory:async()=>createVistaProductDevelopmentPortV1({sources:{scene:{ownerSeat:'player1',ancestryGroup:input.source.ancestryGroup,experiment:{...input,armName:'development'}}},executor,
    readHistory:async()=>({record:{source:input.source.ref,stateHash:input.source.stateHash}}),readExecutionEvidence:result=>readSlice249ExecutionEvidenceV1({store,result})})});
 }
 store=open({filename:out+'/review.sqlite'});
 assert.equal((await makeMethods().advance(request)).status,'running');
 await assert.rejects(makeMethods().advance(request),/INJECTED_AFTER_NATIVE_BEFORE_RESULT_FRAME/);
 let ex=await store.load(executionKey);assert.equal(ex.boundaryFrames.before.stateRevision,0);assert(!ex.boundaryFrames.after);assert.equal(report.nativeActions,1);
 report.checks.push('first frame saved before actual Native; injected interruption after accepted action leaves original request recoverable');await save();
 store.close();store=open({filename:out+'/review.sqlite'});
 assert.equal((await makeMethods().advance(request)).status,'running');assert.equal(report.nativeActions,1);assert.equal(report.metaInjections,2);
 ex=await store.load(executionKey);assert.equal(ex.result.status,'completed');assert.equal(ex.boundaryFrames.after.stateRevision,1);assert.equal(ex.nativeTransitions.length,1);
 report.checks.push('cold branch recovery captures post-action image, no repeated model/Native; accepted journal is returned');await save();
 const final=await makeMethods().advance(request);assert.equal(final.status,'complete');assert.deepEqual(final.bundle,input.strategyBundle);assert.equal(sends,1);
 report.checks.push('post-experiment Meta actual Provider wire receives both PNGs plus Native facts; method retain reaches parent successor');await save();
 const bad=structuredClone(ex);bad.boundaryFrames.after.stateHash=ex.boundaryFrames.before.stateHash;
 await assert.rejects(readSlice249ExecutionEvidenceV1({store:{load:async()=>bad},result:ex.result}),/POSTGAME_FRAME_STATE_MISMATCH/);
 store.close();store=open({filename:out+'/review.sqlite'});assert.deepEqual(await makeMethods().advance(request),final);assert.equal(sends,1);assert.equal(report.nativeActions,1);
 report.checks.push('wrong-state frame rejected; completed parent cold read does not recapture, buy or apply');
 report.frames={before:ex.boundaryFrames.before.ref,after:ex.boundaryFrames.after.ref};report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1}finally{await port?.close();for(const s of decisionStores)s.close();store?.close();await save();console.log(JSON.stringify(report))}
