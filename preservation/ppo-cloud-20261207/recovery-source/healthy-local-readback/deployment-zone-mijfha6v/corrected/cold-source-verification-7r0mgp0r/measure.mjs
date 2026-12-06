import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [root,d,mode,collectionFile,fixture]=process.argv.slice(2),imp=n=>import(pathToFileURL(path.join(root,n)));
const file=await imp('scripts/lib/ppo-trajectory-file.mjs');
const {createStarcraftTmgPlayerViewTrajectoryCompilerV1}=await imp('packages/training-data/player-view-trajectory-v1.mjs');
const {createPpoTrainingDataAdapter}=await imp('packages/ppo/training-data-v1.mjs');
const {createStarcraftTmgTrainingGovernanceV1}=await imp('packages/training-data/training-governance-v1.mjs');
const {hashStarcraftTmgContract:hash}=await imp('packages/authoritative-engine/referee-crypto-v1.mjs');
const read=async p=>JSON.parse(await fs.readFile(p,'utf8')),collect=await read(collectionFile),item=collect.results[0],policy=await read(path.join(path.dirname(collectionFile),'behavior-checkpoint.json')),rollout=await read(path.join(item.directory,'rollout.json'));
const unavailable=()=>{throw Error('source verifier must not request a new action')};
const compiler=createStarcraftTmgPlayerViewTrajectoryCompilerV1({authorityEngine:{legalSpace:unavailable,replay:unavailable},roomStore:{loadReplayBundle:unavailable}});
let calls=0,hashCpuMs=0,source,verify;
function measured(value){calls++;const t=process.cpuUsage();try{return compiler.verify(value)}finally{const u=process.cpuUsage(t);hashCpuMs+=(u.user+u.system)/1000}}
const start=performance.now(),cpu=process.cpuUsage();
if(mode==='baseline'){source=await file.readPpoSourceTrajectory(item);verify=measured;verify(source);}
else {const load=await file.readVerifiedPpoSourceTrajectory(item,measured);source=load.trajectory;verify=load.verify;}
const gov=createStarcraftTmgTrainingGovernanceV1({trajectoryVerifier:verify}),raw=gov.auditTrajectory(source);
const learner=createPpoTrainingDataAdapter({sourceTrajectory:source,rollout,policy,sourceVerifier:verify});
const learnerGov=createStarcraftTmgTrainingGovernanceV1({trajectoryVerifier:learner.verify}),audit=learnerGov.auditTrajectory(learner.trajectory);
const tampered=structuredClone(learner.trajectory);tampered.steps[0].actorInput.observation.global[0]+=1;
const {contentIdentity,...body}=tampered;tampered.contentIdentity={...contentIdentity,hash:hash(body)};assert.throws(()=>learner.verify(tampered));
assert.ok(learnerGov.assessEligibility({trajectory:learner.trajectory,infrastructureFailure:true}).reasons.includes('infrastructure_failure'));
const admission=learnerGov.assessEligibility({trajectory:learner.trajectory,audit,infrastructureFailure:false});
const spent=process.cpuUsage(cpu);
const r={mode,fixture,steps:source.steps.length,room:source.roomId,sourceHash:source.contentIdentity.hash,rolloutHash:rollout.rolloutHash,
 learnerHash:learner.trajectory.contentIdentity.hash,terminal:source.terminal,rawAudit:raw.counts,learnerAudit:audit.counts,admission,
 sourceFullVerifications:calls,sourceVerifierCpuMs:Math.round(hashCpuMs),wallMs:Math.round(performance.now()-start),cpuMs:Math.round((spent.user+spent.system)/1000),trainingTruth:false};
assert.equal(r.sourceHash,item.sourceTrajectoryHash);assert.equal(r.learnerHash,item.trajectoryHash);
if(mode!=='baseline'){
 assert.equal(calls,1);assert.throws(()=>{source.steps.at(-1).targets.valueTarget='tampered'});
 assert.throws(()=>{source.steps[0].actorInput.publicHistoryPrefix.push({type:'invalid'})});
 assert.throws(()=>{source.steps[0].actorInput.viewerState.board.widthInches=10000});
 const other=structuredClone(source);Object.freeze(other);assert.equal(verify(other).trajectoryHash,r.sourceHash);
 other.steps.at(-1).targets.valueTarget='tampered';assert.throws(()=>verify(other));
 const baseline=await read(path.join(d,fixture+'-baseline.public.json'));for(const k of ['steps','room','sourceHash','rolloutHash','learnerHash','terminal','rawAudit','learnerAudit','admission'])assert.deepEqual(r[k],baseline[k]);
 r.otherIdentityReverified=true;r.deepMutationRejected=true;
}
await fs.writeFile(path.join(d,fixture+'-'+mode+'.public.json'),JSON.stringify(r,null,2)+'\n');
console.log(r.mode,r.fixture,r.sourceFullVerifications,r.sourceVerifierCpuMs,r.wallMs);