
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {bindSampleReceipt} from './tested-sample-binding.mjs';
const [root,dir,out]=process.argv.slice(2),read=async name=>JSON.parse(await fs.readFile(path.join(dir,name),'utf8'));
const moduleAt=file=>import(pathToFileURL(path.join(root,file)));
const {openPpoV31Room,loadPpoV31Inputs}=await moduleAt('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {createStarcraftTmgPlayerViewTrajectoryCompilerV1}=await moduleAt('packages/training-data/player-view-trajectory-v1.mjs');
const {createPpoTrainingDataAdapter,nativeTerminalReward}=await moduleAt('packages/ppo/training-data-v1.mjs');
const {hashStarcraftTmgContract:hash}=await moduleAt('packages/authoritative-engine/referee-crypto-v1.mjs');
const policy=await read('behavior-checkpoint.json'),original=await read('rollout.json'),id=original.episodeId;
const samples=(await fs.readFile(path.join(dir,'samples.ndjson'),'utf8')).trim().split('\n').map(JSON.parse);

const {bindWave4TurretRoom}=await moduleAt('scripts/support/wave4-turret-room-v1.mjs');
const {bindOfficialReleaseRulesRuntimeV2}=await moduleAt('packages/source-data/official-release-context-v2.mjs');
const [authority,scope,runtime,loaded]=await Promise.all([read('authority.json'),read('scope.json'),read('runtime.json'),loadPpoV31Inputs(root)]);
const bound=await bindWave4TurretRoom({inputs:loaded.inputs,...scope,state:authority.state,humanConfirmed:true,directory:dir,persistArtifacts:false});
const archivedInputs={authority:hash(authority),runtime:hash(runtime),scope:hash(scope)};
const regeneratedInputs={authority:hash(bound.authority),runtime:hash(bound.runtime.descriptor),scope:hash(bound.scope)};
const differences={};
for(const [key,old,next] of [['authority',authority,bound.authority],['scope',scope,bound.scope],['runtime',runtime,bound.runtime.descriptor]]){
 differences[key]=[...new Set([...Object.keys(old),...Object.keys(next)])].filter(k=>hash(old[k]??null)!==hash(next[k]??null));
}
await fs.writeFile(path.join(out,'archived-spatial-inputs-comparison.public.json'),JSON.stringify({archivedInputs,regeneratedInputs,differences},null,2)+'\n');
assert.deepEqual(regeneratedInputs,archivedInputs,'local frozen factory did not reproduce the stored inputs');
const native=bound.open({readOnly:true});
const host={native,roomId:id,rulePort:bindOfficialReleaseRulesRuntimeV2({context:bound.context,runtime:bound.runtime})};
await native.restoreDependencies(id,bound.authority);

try {
 const bundle=await host.native.store.loadOwnedReplayBundle(id);
 let replayed=0,callbacks=0,wrongSeatRejected=0;
 const compiler=createStarcraftTmgPlayerViewTrajectoryCompilerV1({
  roomStore:{async loadReplayBundle(request){assert.equal(request,id);return bundle;}},
  authorityEngine:{legalSpace:host.native.engine.legalSpace,replay(req){assert.equal(req.journal.length,1);const result=host.native.engine.replay(req);if(result.ok)replayed++;return result;}},
  verifyReplayDecision({stepIndex,envelope,receipt,legalSpace}){
   assert.equal(stepIndex,callbacks);assert.equal(replayed,callbacks+1);
   const step=samples[stepIndex];
   // Same native source, one altered seat. A binder exception must precede any metadata assignment.
   const altered={...step,toPlay:step.toPlay==='player1'?'player2':'player1'};
   assert.throws(()=>bindSampleReceipt(host,stepIndex,altered,receipt,()=>envelope,legalSpace),assert.AssertionError);
   wrongSeatRejected++;
   bindSampleReceipt(host,stepIndex,step,receipt,()=>envelope,legalSpace);
   step.hostReplayMatchesCurrent=true;callbacks++;
  }
 });
 const trajectory=await compiler.compile({roomId:id,episodeId:id,splitIdentity:original.splitIdentity});
 assert.equal(replayed,22);assert.equal(callbacks,22);assert.equal(wrongSeatRejected,22);
 assert.equal(trajectory.contentIdentity.hash,original.trajectoryHash);
 for(const step of samples)step.reward=0;
 const last=samples.at(-1),head=bundle.currentAggregate.envelope;
 assert.ok(trajectory.terminal.terminal);assert.ok(head.state.terminal||head.state.gameOver);
 last.terminated=true;last.truncated=false;last.reward=nativeTerminalReward(head.state,last.toPlay);
 assert.deepEqual(samples,original.steps);
 const {rolloutHash,...body}=original;const rebuilt={...body,steps:samples,trajectoryHash:trajectory.contentIdentity.hash};
 assert.equal(hash(rebuilt),rolloutHash);
 const learner=createPpoTrainingDataAdapter({sourceTrajectory:trajectory,rollout:{...rebuilt,rolloutHash},policy,sourceVerifier:compiler.verify,infrastructureFailure:false});
 const expected=await read('learner-trajectory.json');assert.equal(learner.trajectory.contentIdentity.hash,expected.contentIdentity.hash);
 const proof={source:id,actualNativeApplications:replayed,verifiedSourceDecisions:callbacks,wrongSeatControlsRejected:wrongSeatRejected,sourceHash:trajectory.contentIdentity.hash,rolloutHash,learnerHash:learner.trajectory.contentIdentity.hash,terminal:trajectory.terminal,finalStateHash:head.stateHash,mineralsScope:'archived engineering fixture',archiveReadOnly:true,countedCampaignGames:0};
 await fs.writeFile(path.join(out,'terminal-22.public.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(proof));
} finally {host.native.close();}
