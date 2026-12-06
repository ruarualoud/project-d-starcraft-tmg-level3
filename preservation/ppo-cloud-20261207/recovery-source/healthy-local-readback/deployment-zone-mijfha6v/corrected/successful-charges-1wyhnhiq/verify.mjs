import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {createInterface} from 'node:readline';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const [w,work,restoredAt]=process.argv.slice(2),load=f=>import(pathToFileURL(path.join(w,f)));
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const {seatSamplingStreams,replaySampledDecision,verifyPolicy}=await load('packages/ppo/actor-critic-v1.mjs');
const read=file=>fs.readFile(file,'utf8').then(JSON.parse);
const restored=await read(path.join(restoredAt,'restored.public.json')),original=await read(path.join(restoredAt,'verification.public.json')),d=restored.restoredRoom,id=restored.room;
assert.equal(restored.revision,303);assert.equal(original.receiptHash,restored.receiptHash);
const db=new DatabaseSync(path.join(d,'room.sqlite'),{readOnly:true});
function unwrap(action){while(action.sourceAction)action=action.sourceAction;return action;}
function fingerprint(object,key){const {[key]:digest,...body}=object;assert.equal(hash(body),digest);return digest;}
function posesById(points){const result=new Map();for(const {modelId,...pose} of points){assert.ok(!result.has(modelId));result.set(modelId,pose);}return result;}
try{
 const roomHead=db.prepare('select state_revision as revision from sc_rooms where room_id=?').get(id);
 assert.equal(roomHead.revision,restored.revision);
 const receipts=db.prepare('select payload_json from sc_public_journal where room_id=? order by sequence').all(id).map(row=>JSON.parse(row.payload_json)).filter(x=>x.type==='accepted_transition').map(x=>x.payload);
 assert.equal(receipts.length,303);assert.equal(receipts.at(-1).journalHash,restored.receiptHash);
 const policy=await read(path.join(d,'behavior-checkpoint.json'));verifyPolicy(policy);
 assert.equal(policy.policyId,original.policyId);
 const streams=seatSamplingStreams(2102),sampleBytes=createHash('sha256'),successes=[];
 let index=0,failures=0,declared=0;
 for await(const line of createInterface({input:createReadStream(path.join(d,'samples.ndjson')),crlfDelay:Infinity})){
  const s=JSON.parse(line),rec=receipts[index],a=unwrap(rec.action);
  sampleBytes.update(line+'\n');assert.equal(s.stateRevision,index++);assert.equal(s.stateHash,rec.preStateHash);assert.equal(s.legalSpaceHash,rec.legalSpaceHash);assert.equal(s.policyId,policy.policyId);
  assert.equal(s.observationHash,hash(s.observation));
  const draw=replaySampledDecision(policy,s.observation,streams[s.toPlay],s);
  if(a.actionType==='charge')declared++;
  if(a.actionType!=='resolve_charge')continue;
  if(rec.events.some(e=>e.type==='charge_failed')){assert.equal(a.chargeResolutionPlan.outcome,'failure');failures++;continue;}
  const e=rec.events.find(x=>x.type==='charge_succeeded');assert.ok(e?.modelPositionsChanged);
  const p=a.chargeResolutionPlan,g=p.geometry;fingerprint(p,'chargeResolutionPlanHash');fingerprint(g,'geometryHash');
  assert.equal(e.chargeResolutionPlanHash,p.chargeResolutionPlanHash);assert.equal(a.sideKey,s.toPlay);assert.equal(p.outcome,'success');
  const prev=receipts[rec.preStateRevision-1],declaration=unwrap(prev.action).chargePlan,roll=prev.events.find(x=>x.type==='charge_declared_and_rolled');assert.ok(roll);
  assert.equal(prev.postStateHash,rec.preStateHash);assert.equal(fingerprint(declaration,'chargePlanHash'),p.declarationChargePlanHash);
  assert.equal(p.chargeRoll,roll.chargeRoll);assert.equal(g.maxDistanceMilliInches,roll.maxDistanceMilliInches);
  assert.equal(g.leadingModelId,declaration.leadingModelId);assert.ok(g.distanceTravelledMilliInches<=g.maxDistanceMilliInches);
  assert.ok(g.fullBaseBoundaryAndSweptPathChecked&&g.completeFormationPlacementChecked&&g.terrainElevationAndAccessChecked);
  assert.deepEqual(s.proposal,s.candidateProposals[s.actionIndex]);assert.equal(draw.index,s.actionIndex);assert.deepEqual(draw.probabilities,s.probabilities);
  assert.equal(s.actionKey,s.candidateOrder[s.actionIndex]);assert.deepEqual(s.observation.candidates.map(c=>c.key),s.candidateOrder);
  assert.equal(hash({...s.proposal,parameters:p.canonicalParameters}),rec.proposalHash);
  const raw=s.proposal.parameters;assert.deepEqual(raw.path,g.canonicalPath.points.slice(1));assert.deepEqual(raw.path,p.canonicalParameters.path);
  const placements=posesById(raw.placements);assert.ok(!placements.has(g.leadingModelId));placements.set(g.leadingModelId,raw.path.at(-1));
  assert.deepEqual(placements,posesById(g.finalModelPositions));
  assert.deepEqual(posesById(raw.placements),posesById(p.canonicalParameters.placements));
  assert.deepEqual(new Set(p.remainingPlacementPriorities.map(m=>m.modelId)),new Set(raw.placements.map(m=>m.modelId)));
  assert.deepEqual(p.declaredTargetUnitIds,e.declaredTargetUnitIds);
  assert.equal(s.candidateProposals.length,2);assert.ok(s.candidateProposals.every(x=>x.kind==='parameterized'&&x.domainId===s.proposal.domainId&&x.parameters.outcome==='success'));
  const [u,v]=s.candidateProposals.map(x=>x.parameters),sameLeaderPath=hash(u.path)===hash(v.path);
  const A=posesById(u.placements),B=posesById(v.placements);assert.deepEqual(new Set(A.keys()),new Set(B.keys()));const differentFollowerPoses=[...A].filter(([id,pose])=>hash(pose)!==hash(B.get(id))).length;
  const [left,right]=s.observation.candidates.map(x=>x.features);assert.equal(left.length,256);assert.equal(right.length,256);const differentFeatures=left.filter((value,i)=>value!==right[i]).length;assert.ok(differentFeatures>0);
  assert.deepEqual(s.movementOptions??[],[]);
  successes.push({revision:rec.postStateRevision,seat:s.toPlay,actor:a.pieceId,targets:e.declaredTargetUnitIds,roll:p.chargeRoll,maxMilliInches:g.maxDistanceMilliInches,travelledMilliInches:g.distanceTravelledMilliInches,models:placements.size,menuSize:2,selected:draw.index,probabilities:draw.probabilities,sameLeaderPath,differentFollowerPoses,differentCandidateFeatures:differentFeatures,recordedOrdinaryMoveRelationshipOptions:0,priorities:p.remainingPlacementPriorities.reduce((acc,row)=>(acc[row.priority]=(acc[row.priority]??0)+1,acc),{}),originalSampleSha256:createHash('sha256').update(line+'\n').digest('hex'),stateHash:rec.postStateHash,receiptHash:rec.journalHash,geometryHash:g.geometryHash});
 }
 assert.equal(index,303);const digest=sampleBytes.digest('hex');assert.equal(digest,original.originalSamplesSha256);
 assert.deepEqual(successes.map(s=>s.revision),[259,289]);assert.equal(declared,failures+successes.length);
 const result={room:id,through:303,archiveSha256:restored.archiveSha256,originalPolicy:policy.policyId,seed:2102,archivedSampleBytesSha256:digest,originalDrawsVerified:303,declared,failures,successes,comparison:'Stored acting-seat vectors and native signed charge geometry. The two alternative menus were not re-simulated in this check.',countsAsCampaignMatch:false,trainingTruth:false};
 await fs.writeFile(path.join(work,'verification.public.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));
}finally{db.close();}
