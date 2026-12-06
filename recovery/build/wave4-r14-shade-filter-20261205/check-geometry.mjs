import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,writeFileSync} from 'node:fs';
import {createStarcraftTmgPrivatePayloadCodec as codec} from 'file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/room-store/room-store-v1.mjs';
import {getOfficialModelBaseGeometryProfileV1 as profileFor} from 'file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/source-data/official-model-base-geometry-data-bundle-v1.mjs';
import {createOfficialPhysicalFootprintV1 as body,createOfficialBattlefieldTokenPhysicalFootprintV1 as tokenBody,evaluateOfficialPhysicalFootprintRelationV1 as relation} from 'file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
const room='../../rooms/authored-6566d3efeddae8554fd77568557bb0e7b629223c',read=p=>JSON.parse(readFileSync(p));
const h=read(room+'/host.private.json'),db=new DatabaseSync(room+'/room.sqlite',{readOnly:true});
const row=db.prepare('SELECT aggregate_cipher,initial_envelope_cipher FROM sc_rooms WHERE room_id=?').get(h.roomId);db.close();
const dec=codec({key:h.storeKey,keyId:h.roomId+'-store'});
const game=dec.decode(row.aggregate_cipher,'room:'+h.roomId+':aggregate');
const initial=dec.decode(row.initial_envelope_cipher,'room:'+h.roomId+':initial-envelope');
const {state,matchBinding,stateHash}=game.envelope;
assert.equal(stateHash,read('../r6-turret-placement/board-r14.public.json').stateHash);
import {registerHooks} from 'node:module';
const url='file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/online-agent-session/legal-asset-placement-search-v1.mjs';
const beforeSource=readFileSync(new URL('./snapshots/7cf9c01e47a14ab077db6929dd5824c46d7300f0/packages/online-agent-session/legal-asset-placement-search-v1.mjs',new URL('../r14-shade-payment/',import.meta.url)),'utf8');let oldCheck;
const hook=registerHooks({load(url2,ctx,next){const v=next(url2,ctx);return url===url2?{...v,source:(process.env.SHADE_PROBE_SOURCE?readFileSync(process.env.SHADE_PROBE_SOURCE,'utf8'):String(v.source))+'\nexport {candidateGenerator,placementContract,candidatePrefilterFailure};'}:v;}});
const {candidateGenerator,placementContract,candidatePrefilterFailure}=await import(url);hook.deregister();
const {decodeStarcraftTmgLiveDecisionRecordV1:decodeDecision}=await import('file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/online-agent-session/sqlite-live-decision-store-v1.mjs');
const store=new DatabaseSync(room+'/player2/live-decisions.sqlite',{readOnly:true});const record=decodeDecision(store.prepare('select record_json from sc_live_decision_records').get().record_json);store.close();
const c=record.decisions[read('../r14-shade-payment/decision-player2-r14.public.json').choiceKey],domain=c.actionIndex.find(v=>v.id===c.plannerResult.recommendedCandidateId).action,r=c.plannerResult.assetPlacementSearchRequest,contract=placementContract(domain,state);
const gen=candidateGenerator(state,domain,r,contract);const models=state.pieces.find(p=>p.id===domain.pieceId).models.filter(m=>m.isOnField&&!m.isDestroyed);
const radius=contract.physicalProfile.baseDiameterMm/25.4*500,limit=domain.constraints.whollyWithinMilliInches;

const {prepareOfficialTokenLeadingOriginPlacementV1:prepare}=await import('file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/product-composition/official-battlefield-asset-family-adapter-v1.mjs');
const expected=read('../r14-shade-payment/search-geometry-diagnostic.public.json');
assert.equal(c.choiceKey,read('../r14-shade-payment/stop-r14.public.json').pendingChoice);
assert.deepEqual(r.preferredAnchor,{xMilliInches:9000,yMilliInches:6000});
const {writeFileSync:write}=await import('node:fs');const {createHash}=await import('node:crypto');const {performance}=await import('node:perf_hooks');
const oldUrl='file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/online-agent-session/legal-asset-placement-search-v1.mjs?original-filter';
const extension=registerHooks({resolve(spec,ctx,next){if(spec==='original-filter')return {url:oldUrl,shortCircuit:true};return next(spec,ctx);},load(u,ctx,next){if(u===oldUrl)return {format:'module',source:beforeSource+'\nexport {candidatePrefilterFailure as oldCheck};',shortCircuit:true};return next(u,ctx);}});
({oldCheck}=await import('original-filter'));extension.deregister();
const started=performance.now();let oldMisses=0,legal=0,illegal=0;const fixed={},prefix=[];for(const [i,p] of gen.candidates.entries()){
 let native=null;try{prepare(state,domain.pieceId,p.coordinate,'shade',true);}catch(e){native=e.message.split(':')[0];}
 const old=oldCheck(state,domain,contract,p),now=candidatePrefilterFailure(state,domain,contract,p);
 assert.equal(now,native,'i='+i+' '+JSON.stringify(p.coordinate));
 if(native)illegal++;else legal++;
 if(i<expected.sweepSize){if(native&&!old){oldMisses++;fixed[native]=(fixed[native]||0)+1;}if(!native)prefix.push(p.coordinate);}
}
assert.equal(oldMisses,203);assert.equal(prefix.length,96);assert.equal(gen.candidates.length,1619);
const proof={room:h.roomId,stateHash,originalChoice:c.choiceKey,anchor:r.preferredAnchor,fixed,oldMisses,firstPool:prefix.length,legal,illegal,all:gen.candidates.length,falseReject:0,falseAccept:0,exhaustiveOver:'all generated points for retained request',milliseconds:Math.round(performance.now()-started),orderedPoolHash:createHash('sha256').update(JSON.stringify(prefix)).digest('hex')};write(process.argv[2]||'geometry.public.json',JSON.stringify(proof,null,2));console.log(JSON.stringify(proof));