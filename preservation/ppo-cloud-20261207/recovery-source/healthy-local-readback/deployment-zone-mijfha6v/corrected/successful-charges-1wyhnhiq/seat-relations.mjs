import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createInterface} from 'node:readline';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const [root,work,restored,old288,old289]=process.argv.slice(2),load=f=>import(pathToFileURL(path.join(root,f))),read=f=>fs.readFile(f,'utf8').then(JSON.parse);
const {createWave3EngineeringStorageCodecV1,openWave3EngineeringStoreV1}=await load('scripts/support/wave3-room-boundary-fixture-v1.mjs');
const {projectStarcraftTmgStateForViewerV3:project}=await load('packages/room-runtime/in-memory-room-v1.mjs');
const {knowledgeAtEnvelope,actionSummary}=await load('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {verifyPpoSeatKnowledge}=await load('scripts/support/starcraft-ppo-seat-visibility-audit.mjs');
const {enumerateOfficialSelectedRosterMeleeActionsV1:melee}=await load('packages/product-composition/official-selected-roster-melee-action-runtime-v1.mjs');
const {createMovementRelationProjector:projector,completeMovementDecision}=await load('packages/ppo/movement-relations-v1.mjs');
const {encodeVisibleDecision}=await load('packages/ppo/decision-port-v1.mjs');
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const verified=await read(path.join(work,'verification.public.json')),src=await read(path.join(restored,'restored.public.json'));
const policy=await read(path.join(src.restoredRoom,'behavior-checkpoint.json')),freeze=policy.freeze,room=src.room;
const dataset=await read(path.join(root,'content/source-releases/wave4-20261127/dataset.json'));assert.equal(dataset.datasetHash,freeze.datasetHash);
const jobs=new Map();for await(const line of createInterface({input:createReadStream(path.join(src.restoredRoom,'samples.ndjson')),crlfDelay:Infinity})){const s=JSON.parse(line);if([258,288].includes(s.stateRevision))jobs.set(s.stateRevision,s);}
async function envelope(n) {
 let env,receipt;
 if(n<288){receipt=await read(path.join(work,'archive-head-'+n+'.private.json'));env=createWave3EngineeringStorageCodecV1().decode(receipt.cipher,'room:'+room+':aggregate').envelope;}
 else{receipt=await read(n===288?old288:old289);const store=openWave3EngineeringStoreV1({directory:receipt.restoredRoom,filename:'room.sqlite',readOnly:true});try{({envelope:env}=await store.loadOwnedRoom(room));}finally{store.close();}}
 assert.equal(env.stateRevision,n);assert.equal(env.roomId,room);assert.equal(env.stateHash,receipt.stateHash);assert.equal(env.journalHeadHash,receipt.receiptHash);return env;
}
function view(env,seat){const roomProjection={state:project(env.state,seat),viewer:{seatKey:seat},room:{stateHash:env.stateHash,stateRevision:env.stateRevision}};
 const knowledge=knowledgeAtEnvelope(env,roomProjection,dataset,freeze.candidateVersion,policy.encoderVersion);verifyPpoSeatKnowledge(env,knowledge,dataset,'closed');return {roomProjection,knowledge};}
const reports=[];
for(const [rev,s] of jobs){
 const a=await envelope(rev),b=await envelope(rev+1),native=verified.successes.find(row=>row.revision===rev+1);
 assert.equal(a.stateHash,s.stateHash);assert.equal(b.stateHash,native.stateHash);assert.equal(b.journalHeadHash,native.receiptHash);
 const seat=s.toPlay,other=seat==='player1'?'player2':'player1',pre=view(a,seat),post=view(b,seat);view(a,other);view(b,other);
 const domains=melee(a.state,{sideKey:seat}).parameterDomains;assert.equal(domains.length,1);
 const [domain]=domains;assert.equal(domain.parameterKind,'official_selected_roster_charge_resolution_v1');
 const {leadingModelId,maxDistanceMilliInches,chargeRoll}=domain.constraints;
 assert.equal(maxDistanceMilliInches,native.maxMilliInches);assert.equal(chargeRoll,native.roll);
 const legalSpace={revision:rev,sideKey:seat,stateHash:a.stateHash,parameterDomains:[{domainId:s.proposal.domainId,actionType:'resolve_charge',constraints:{delegateDomain:domain}}]};
 const candidates=s.candidateProposals.map((proposal,index)=>{assert.equal(hash(proposal),s.candidateOrder[index]);return {key:s.candidateOrder[index],proposal,semantic:actionSummary({actionType:'resolve_charge',pieceId:domain.pieceId},proposal.parameters)}});
 assert.deepEqual(candidates[s.actionIndex].semantic,s.semantic);
 const choices=[],movement=[];const observation=encodeVisibleDecision({...pre,freeze,legalSpace,candidates,onVisibleChoice:c=>choices.push(c),onMovementOption:c=>movement.push(c)});
 assert.deepEqual(observation,s.observation);assert.equal(hash(observation),s.observationHash);assert.deepEqual(movement,[]);
 assert.ok(choices.every(c=>!c.movement && c.parameters.placements.every(m=>m.modelId.startsWith('self/unit/'))));
 const rel=projector(pre.knowledge),options=candidates.map((c,index)=>({index,key:c.key,probability:s.probabilities[index],relationships:rel.candidate(domain.pieceId,{...c.proposal.parameters,leadingModelId},maxDistanceMilliInches)}));
 const record=completeMovementDecision({step:s,before:pre.knowledge,after:post.knowledge,options,receipt:{preStateHash:a.stateHash,postStateHash:b.stateHash,journalHash:b.journalHeadHash},inputUse:'retrospective_reconstruction'});
 const actual=new Map(record.observedAfterReplay.models.map(m=>[m.ref,m]));const chosen=options[s.actionIndex].relationships;
 assert.equal(actual.size,native.models);for(const m of chosen.models){const a=actual.get(m.ref);assert.ok(a);assert.deepEqual(m.to,a.position);assert.equal(m.elevation,a.elevation);assert.equal(m.rotationDegrees,a.rotationDegrees);assert.deepEqual(m.objectives.map(x=>[x.ref,x.projectedGapMilliInches]),a.objectives.map(x=>[x.ref,x.gapMilliInches]));}
 const observed=new Map(record.observedAfterReplay.distances.map(x=>[x.ref,x]));
 for(const gap of chosen.distances){const a=observed.get(gap.ref);assert.ok(a?.observed);assert.equal(gap.projectedGapMilliInches,a.gapMilliInches);}
 const targets=native.targets.map(id=>pre.knowledge.refs.get(id));assert.ok(targets.every(r=>r?.startsWith('opponent/unit/')));
 assert.ok(Math.abs(chosen.travelledMilliInches-native.travelledMilliInches)<=1);
 const summaries=options.map(opt=>({index:opt.index,probability:opt.probability,leaderTravelMilliInches:opt.relationships.travelledMilliInches,spreadMilliInches:opt.relationships.spreadAfterMilliInches,targetGaps:opt.relationships.distances.filter(x=>targets.includes(x.ref)).map(x=>({ref:x.ref,before:x.gapMilliInches,after:x.projectedGapMilliInches})),objectiveGaps:opt.relationships.distances.filter(x=>x.kind==='mission_marker').map(x=>({ref:x.ref,before:x.gapMilliInches,after:x.projectedGapMilliInches}))}));
 reports.push({revision:rev+1,seat,models:native.models,preState:a.stateHash,postState:b.stateHash,receipt:b.journalHeadHash,observationHash:s.observationHash,frozenActorReencodingMatches:true,originalRelationshipInput:false,bothSeatsAudited:true,matchedPostModelPoses:actual.size,matchedPostDistances:observed.size,selected:s.actionIndex,relationInputUse:record.inputUse,options:summaries});
}
assert.equal(reports.length,2);const proof={room,seed:2102,condition:'faction_pool',reports,originalPolicy:policy.policyId,nativeWholeMatchReplay:false,countsAsCampaignMatch:false,trainingTruth:false};
await fs.writeFile(path.join(work,'seat-relations.public.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(reports.map(r=>[r.revision,r.models,r.matchedPostDistances,r.options.map(o=>o.targetGaps)])));
