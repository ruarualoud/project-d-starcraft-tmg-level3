import {execFileSync as cloudExec} from 'node:child_process';
function cloudStage(dir, rev, state, journal, terminal=false) {
  cloudExec('python3',[process.env.PAIR_CHECKPOINT_TOOL,dir,process.env.PAIR_SPOOL,String(rev),state,journal || '',...(terminal?['terminal']:[])],{stdio:['ignore','ignore','inherit'],timeout:Math.max(1000,Math.floor(Number(process.env.PAIR_RECOVERY_DEADLINE)*1000-Date.now()+5000))});
}
import {bindSampleReceipt,replaySampleReceipts,resumeSampleReceipts} from './support/starcraft-ppo-signed-history.mjs';
import {loadBehaviorSegment} from '../packages/ppo/behavior-segment-v5.mjs';
import {verifySegmentedRoom} from './support/verify-behavior-segment-v5.mjs';
import {appendVerifiedPpoSample} from './support/starcraft-ppo-sample-journal.mjs';
import {PLAYER_ENCODER,COMBAT_PLAYER_ENCODER,isPlayerKnowledgeEncoder} from '../packages/ppo/player-knowledge-v2.mjs';
import {ENCODER_VERSION} from '../packages/ppo/actor-critic-v1.mjs';
import {assessFullMatchTraining,requireFullMatchTraining} from '../packages/ppo/full-match-training-v2.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import {STANDARD_SCENARIO,isStandardPpoScenario,loadPpoV31Inputs,openPpoV31Room,currentPpoCandidates,readLivePpoKnowledge,verifyPpoScenarioTransfer} from './support/starcraft-ppo-v31-host-v1.mjs';
import {hasCompletePpoSeatVisibility} from './support/starcraft-ppo-seat-visibility-audit.mjs';
import {createPpoDecisionPort,encodeVisibleDecision} from '../packages/ppo/decision-port-v1.mjs';
import {createPolicy,verifyPolicy,seatSamplingStreams,replaySampledDecision,ppoUpdate,evaluate,resolvePpoGaeLambda} from '../packages/ppo/actor-critic-v1.mjs';
import {createStarcraftTmgHostedBotSeatRuntimeV1} from '../packages/online-agent-session/hosted-bot-seat-runtime-v1.mjs';
import {resolveStarcraftTmgEffectiveActingSideV1} from '../packages/online-agent-session/effective-acting-side-v1.mjs';
import {createStarcraftTmgPlayerViewTrajectoryCompilerV1} from '../packages/training-data/player-view-trajectory-v1.mjs';
import {createStarcraftTmgTrainingGovernanceV1} from '../packages/training-data/training-governance-v1.mjs';
import {createPpoTrainingDataAdapter,nativeTerminalReward} from '../packages/ppo/training-data-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
import {ppoSourceTrajectoryPath,readPpoSourceTrajectory,writePpoTrajectory} from './lib/ppo-trajectory-file.mjs';
import {createPpoProgressWriter} from './support/starcraft-ppo-progress-writer.mjs';
import {currentRosterJobRoom, isRosterJobDirectory, withRosterCollectorLease} from './support/starcraft-roster-campaign-scheduler.mjs';
import {OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_VERSION} from '../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const args=Object.fromEntries(process.argv.slice(2).filter(x=>x.startsWith('--')).map(x=>{const i=x.indexOf('=');return [x.slice(2,i),x.slice(i+1)];}));
const mode=args.mode||'collect';
if (args.gaeLambda !== undefined) assert.equal(mode, 'train', '--gaeLambda is a training option');
const gaeLambda = resolvePpoGaeLambda(args.gaeLambda);
if(args.encoderVersion)assert.ok(isPlayerKnowledgeEncoder(args.encoderVersion),'unknown player observation version');
if(args.expectedSpatialVersion)assert.equal(OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_VERSION,
  args.expectedSpatialVersion,'collector spatial runtime changed before opening the Room');
const output=path.resolve(args.out||path.join(root,'build/ppo-v31',randomUUID()));
assert.ok(output.startsWith(root+'/build/ppo-v31/'),'output must be on this route worktree');
await fs.mkdir(output,{recursive:true});
const physicalOutput=await fs.realpath(output);
async function write(name,value) {await atomicWrite(path.join(physicalOutput,name),JSON.stringify(value,null,2)+'\n');}
async function read(file) {return JSON.parse(await fs.readFile(file,'utf8'));}
async function exists(file) {try{await fs.access(file);return true;}catch(error){if(error.code==='ENOENT')return false;throw error;}}

async function play({loaded,directory,collectionDirectory=directory,policy,opponent,learnerSeat='both',seed=101,episodeId,scenarioSource}) {
  const behaviorSegment=policy?await loadBehaviorSegment(directory,policy):null;
  const encoderVersion=policy?.encoderVersion??args.encoderVersion??PLAYER_ENCODER;
  if(args.encoderVersion)assert.equal(encoderVersion,args.encoderVersion,'observation version differs from the checkpoint');
  if(opponent)assert.equal(opponent.encoderVersion,encoderVersion);
  const rosterPair=args.rosterPair?await read(args.rosterPair):null;
  const sceneKind=policy?.freeze.scenario??args.scene??rosterPair?.sceneKind??STANDARD_SCENARIO;
  if(args.candidateVersion && policy)assert.equal(args.candidateVersion,policy.freeze.candidateVersion,'candidate version differs from frozen policy');
  const scopeApproval=args.scopeApproval?await read(args.scopeApproval):null;
  if(scopeApproval)assert.ok(['collect','evaluate'].includes(mode) && !isRosterJobDirectory(output,args.rosterPair),'scope approval is for a dedicated pilot');
  const host=await openPpoV31Room({loaded,directory,scopeApproval,roomId:episodeId,matchId:episodeId+'-chance',sceneKind,rosterPair,compressRoomSnapshots:args.compressRoomSnapshots==='true',
    candidateVersion:policy?.freeze.candidateVersion??args.candidateVersion});
  const {native,roomId,credentials}=host; let bot;
  const readSignedHistory=()=>typeof native.store.loadOwnedReplayBundle==='function'
    ?native.store.loadOwnedReplayBundle(roomId):native.store.loadReplayBundle(roomId);
  const steps=[],stages={},stageTimings={};
  let pendingSample=null;
  // Reporting may overlap the next decision. Signed samples and SQLite commits stay ordered.
  const progressWriter=createPpoProgressWriter(snapshot=>atomicWrite(path.join(directory,'progress.public.json'),snapshot));
  try {
    if(args.expectedSpatialVersion && host.freeze.rosterPairHash)assert.equal(host.freeze.spatialRuntimeVersion,
      args.expectedSpatialVersion,'the original paired Room did not bind the scheduled spatial runtime');
    if(args.mirrorState || args.mirrorDestination) {
      assert.ok(args.mirrorState && args.mirrorDestination && mode==='collect');
      await fs.mkdir(args.mirrorState,{recursive:true});
      const log=await fs.open(path.join(args.mirrorState,episodeId+'.log'),'a',0o600);
      try {
        const worker=spawn('python3',['-u',path.join(root,'scripts/mirror-starcraft-ppo-committed-rooms.py'),
          '--state',args.mirrorState,'--destination',args.mirrorDestination,'--collector',String(process.pid),directory],
          {detached:true,stdio:['ignore',log.fd,log.fd]});
        await new Promise((resolve,reject)=>{worker.once('spawn',resolve);worker.once('error',reject);});
        worker.unref();
      } finally {await log.close();}
    }
    let transfer=null;
    if(policy&&hash(policy.freeze)!==hash(host.freeze)) {
      assert.ok(scenarioSource?.state,'a checkpoint-bound scenario source is required for a new Room identity');
      transfer=verifyPpoScenarioTransfer(scenarioSource.state,host.bound.authority.state,policy.freeze,host.freeze);
    }
    const freeze=policy?.freeze||host.freeze;
    const seats=['player1','player2'];
    const streams=seatSamplingStreams(seed);
    const readKnowledge=async projection=>{
      const atVersion=behaviorSegment?.policyForPreRevision(projection.room.stateRevision).encoderVersion??encoderVersion;
      if(atVersion===ENCODER_VERSION)return undefined;
      return readLivePpoKnowledge(host,projection,loaded.inputs.dataset,freeze.candidateVersion,atVersion);
    };
    const saved=args.resume
      ?(await fs.readFile(path.join(directory,'samples.ndjson'),'utf8')).trim().split('\n').filter(Boolean).map(JSON.parse)
      :null;
    let resumeBundle=saved?await readSignedHistory():null;
    const signedCount=resumeBundle?.currentAggregate.stateRevision;
    if(saved && saved.length===signedCount+1)pendingSample=saved.pop();
    // A restored policy already knows its input shape. Let the measured live
    // decision build its own menu unless we must verify an uncommitted sample.
    if(!policy || pendingSample) {
      const head=await native.store.loadOwnedRoom(roomId);
      const firstSeat=resolveStarcraftTmgEffectiveActingSideV1(head.envelope.state).sideKey;
      const input={roomId,seatToken:credentials[firstSeat].seatToken};
      const roomProjection=(await native.room.readRoom(input)).projection;
      const legalResult=await native.room.legalSpace(input);
      assert.equal(legalResult.ok,true,JSON.stringify(legalResult));
      const legalSpace=legalResult.legalSpace;
      const ppo=await currentPpoCandidates(host,{roomProjection,legalSpace});
      const observation=encodeVisibleDecision({roomProjection,legalSpace,candidates:ppo.candidates,freeze,knowledge:await readKnowledge(roomProjection)});
      policy??=createPolicy({globalSize:observation.global.length,candidateSize:observation.candidates[0].features.length,encoderVersion,freeze});
      if(pendingSample) {
        assert.equal(pendingSample.stateRevision,signedCount);
        assert.equal(pendingSample.stateHash,head.envelope.stateHash);
        assert.equal(pendingSample.legalSpaceHash,legalSpace.legalSpaceHash);
        assert.equal(pendingSample.observationHash,hash(observation));
        assert.equal(pendingSample.toPlay,firstSeat);
        assert.ok(signedCount<Number(args.maxSteps||96),'resume must include the pending decision');
      }
    }
    verifyPolicy(policy,freeze);if(opponent)verifyPolicy(opponent,freeze);
    if(saved) {
      const {checkpointRevision=0,reexecuted}=await resumeSampleReceipts(host,resumeBundle,saved,
        progress=>console.log(JSON.stringify({roomId,operation:'resume_history',...progress})));
      resumeBundle=null;
      for(const step of saved) {
        const checkpoint=behaviorSegment?.policyForStep(step)??(learnerSeat==='both'||learnerSeat===step.toPlay?policy:opponent);
        assert.equal(step.policyId,checkpoint.policyId);
        assert.equal(hash(step.observation),step.observationHash);
        replaySampledDecision(checkpoint,step.observation,streams[step.toPlay],step);
      }
      steps.push(...saved);
      console.log(JSON.stringify({roomId,resumedThrough:saved.length,checkpointRevision,
        nativeTransitionsReexecuted:reexecuted}));
    }
    // Resumption authenticates the checkpoint prefix. Mark its samples as
    // replayed in the export only after this process reexecutes the full game.
    function markResumedStepsReplayed() {
      for(const step of saved??[])step.hostReplayMatchesCurrent=true;
    }
    await atomicWrite(path.join(directory,'behavior-checkpoint.json'),JSON.stringify(policy)+'\n');
    const ports=Object.fromEntries(seats.map(seat=>{
      const random=streams[seat];
      return [seat,createPpoDecisionPort({
      policy:learnerSeat==='both'||learnerSeat===seat?policy:opponent,freeze,random,readKnowledge,
      onSample:async record=>{
        assert.equal(steps.filter(s=>s.stateRevision===record.stateRevision).length,0,'decision sampled twice');
        if(pendingSample) {
          // A crash between sampling and Apply leaves exactly one uncommitted decision.
          // Reproduce the same draw and full player input before reusing its durable row.
          assert.equal(hash(record),hash(pendingSample),'uncommitted policy decision changed on retry');
          pendingSample=null;
        } else await appendVerifiedPpoSample(path.join(directory,'samples.ndjson'),record);
        steps.push(record);
      }})];}));
    const spatialActionQueryRuntime={async actionSpace({roomProjection,legalSpace}) {
      const ppo=await currentPpoCandidates(host,{roomProjection,legalSpace});
      const body={authority:{roomId,matchBindingHash:roomProjection.matchBinding.bindingHash,seatKey:roomProjection.viewer.seatKey,
        stateRevision:roomProjection.room.stateRevision,stateHash:roomProjection.room.stateHash,legalSpaceHash:legalSpace.legalSpaceHash},
        finiteActions:legalSpace.finiteActions.map(f=>({candidateId:f.actionKey,proposal:{kind:'finite',actionKey:f.actionKey},action:f.action})),
        parameterDomains:legalSpace.parameterDomains,ppo,trainingTruth:false};
      return {...body,actionSpaceHash:hash(body)};
    }};
    bot=createStarcraftTmgHostedBotSeatRuntimeV1({roomPort:native.room,matchMode:'agent_vs_agent',spatialActionQueryRuntime,
      readSuccessorWithoutMemory:false,
      decisionPort:{decide:input=>ports[input.scope.seatKey].decide(input)},
      observeStage:({operation,elapsedMs})=>{stages[operation]=(stages[operation]||0)+1;
        const timing=stageTimings[operation]??={calls:0,totalMs:0,maxMs:0};timing.calls++;timing.totalMs+=elapsedMs;
        timing.maxMs=Math.max(timing.maxMs,elapsedMs);}});
    const scopes=Object.fromEntries(['player1','player2'].map(seatKey=>[seatKey,{roomId,seatKey,matchBindingHash:host.initial.matchBindingHash}]));
    if(!args.resume){const opening=await native.store.loadOwnedRoom(roomId);cloudStage(directory,0,opening.envelope.stateHash,opening.envelope.journalHeadHash); }
    const maximum=Number(args.maxSteps||96);
    const recentStepTimings=[];
    const previousStageTotals={};
    let stepStarted=performance.now(),stepCpu=process.cpuUsage();
    let previousVerifiedAt=stepStarted;
    // Attach authenticates both seats and can build the first spatial menu.
    // Charge that preparation to the first observed step, including on resume.
    for(const seat of ['player1','player2'])await bot.attach({scope:scopes[seat],seatToken:credentials[seat].seatToken,autoDrive:false,
      automationConsent:{approved:true,approvedBy:'human',scope:'current_match_bot_seat',approvedAt:new Date().toISOString()}});
    const seatAttachmentMs=Math.round(performance.now()-stepStarted);
    for(let tick=0;tick<maximum*4;tick++) {
      const head=await native.store.loadOwnedRoom(roomId),state=head.envelope.state;
      if(state.terminal||state.gameOver||head.stateRevision>=maximum)break;
      const seat=resolveStarcraftTmgEffectiveActingSideV1(state).sideKey;
      const driven=await bot.drive({scope:scopes[seat]});
      if(!driven.ok)throw Object.assign(Error('HOST_DRIVE_REJECTED:'+JSON.stringify({reason:driven.reason,
        issue:driven.projection?.issues?.at(-1)})),{stateRevision:head.stateRevision});
      if(driven.outcome==='bot_action_applied') {
        const record=steps.at(-1),after=await native.store.loadOwnedRoom(roomId);
        assert.equal(after.stateRevision,record.stateRevision+1);
        record.receiptHash=driven.trace.applyReceiptHash;record.postStateHash=after.envelope.stateHash;
        record.hostReplayMatchesCurrent=driven.trace.replayMatchesCurrent;
        const progress={episodeId,revision:after.stateRevision,toPlay:seat,action:record.semantic.actionType};
        const verifiedAt=performance.now(),cpu=process.cpuUsage(stepCpu),stagesMs={};
        for(const [stage,timing] of Object.entries(stageTimings)){
          stagesMs[stage]=timing.totalMs-(previousStageTotals[stage]??0);
          previousStageTotals[stage]=timing.totalMs;
        }
        recentStepTimings.push({revision:after.stateRevision,phase:state.phase,action:progress.action,stagesMs,
          ...(recentStepTimings.length===0?{seatAttachmentMs}:{}),
          elapsedMs:Math.round(verifiedAt-stepStarted),verifiedIntervalMs:Math.round(verifiedAt-previousVerifiedAt),
          cpuMs:Math.round((cpu.user+cpu.system)/1000)});
        previousVerifiedAt=verifiedAt;
        if(recentStepTimings.length>64)recentStepTimings.shift();
        progressWriter.publish(JSON.stringify({...progress,round:after.envelope.state.round,
          phase:after.envelope.state.phase,stateHash:after.envelope.stateHash,receiptHash:record.receiptHash,
          replayMatches:record.hostReplayMatchesCurrent,recentStepTimings,stageTimings,trainingTruth:false},null,2)+'\n');
        cloudStage(directory,after.stateRevision,after.envelope.stateHash,record.receiptHash,Boolean(after.envelope.state.terminal||after.envelope.state.gameOver));
        console.log(JSON.stringify(progress));
        stepStarted=performance.now();stepCpu=process.cpuUsage();
      }
    }
    await progressWriter.finish();
    const bundle=await readSignedHistory(),state=bundle.currentAggregate.envelope.state;
    if(mode==='benchmark') {
      const replay=replaySampleReceipts(host,bundle,steps),journal=replay.journal;
      assert.equal(journal.length,steps.length);
      markResumedStepsReplayed();
      assert.ok(steps.every(step=>step.hostReplayMatchesCurrent===true));
      return {result:{episodeId,decisions:steps.length,finalStateHash:replay.envelope.stateHash,
        originalRulesReplay:true,recentStepTimings,peakResidentKiB:process.resourceUsage().maxRSS,trainingTruth:false}};
    }
    const terminal=state.terminal===true||state.gameOver===true;
    assert.equal(steps.length,bundle.currentAggregate.stateRevision,'every actual action must have a sampled policy record');
    for(const step of steps)step.reward=0;
    const last=steps.at(-1);assert.ok(last);
    last.terminated=terminal;last.truncated=!terminal;
    if(terminal)last.reward=nativeTerminalReward(state,last.toPlay);
    let bootstrap=null;
    if(!terminal) {
      const seat=resolveStarcraftTmgEffectiveActingSideV1(state).sideKey;
      const request={roomId,seatToken:credentials[seat].seatToken};
      const roomProjection=(await native.room.readRoom(request)).projection,legalSpace=(await native.room.legalSpace(request)).legalSpace;
      const ppo=await currentPpoCandidates(host,{roomProjection,legalSpace});
      const observation=encodeVisibleDecision({roomProjection,legalSpace,candidates:ppo.candidates,freeze,knowledge:await readKnowledge(roomProjection)});
      const nextPolicy=learnerSeat==='both'||learnerSeat===seat?policy:opponent;
      bootstrap={toPlay:seat,value:evaluate(nextPolicy,observation).value,observation,policyId:nextPolicy.policyId,
        ...(encoderVersion===COMBAT_PLAYER_ENCODER?{publicJournalSequence:roomProjection.room.publicJournalSequence}:{})};
    }
    if(learnerSeat!=='both') {
      const replay=replaySampleReceipts(host,bundle,steps),journal=replay.journal;
      markResumedStepsReplayed();
      // Evaluation preserves signed replay and actual policy observations. It
      // does not manufacture a training dataset from two behaviour policies.
      const body={schema:'starcraft_ppo_evaluation_rollout_v1',episodeId,policyId:policy.policyId,
        policyBySeat:Object.fromEntries(['player1','player2'].map(s=>[s,s===learnerSeat?policy.policyId:opponent.policyId])),
        freeze,roomFreeze:host.freeze,scenarioTransfer:transfer,steps,bootstrap,terminated:terminal,truncated:!terminal,
        terminal:{winner:state.winner,reason:state.terminalReason,scores:state.scores},seed,
        dataUse:'evaluation_only',eligibleForTraining:false,trainingTruth:false};
      const rollout={...body,rolloutHash:hash(body)};
      await atomicWrite(path.join(directory,'rollout.json'),JSON.stringify(rollout)+'\n');
      await atomicWrite(path.join(directory,'replay.public.json'),JSON.stringify({initialEnvelope:bundle.initialEnvelope,journal,
        finalStateHash:replay.envelope.stateHash})+'\n');
      const result={episodeId,directory,policyId:policy.policyId,rolloutHash:rollout.rolloutHash,dataUse:'evaluation_only',
        terminal:body.terminal,terminated:terminal,truncated:!terminal,decisions:steps.length,stages,stageTimings,
        consecutiveSameSeat:steps.slice(1).filter((s,i)=>s.toPlay===steps[i].toPlay).length,
        handoffs:steps.slice(1).filter((s,i)=>s.toPlay!==steps[i].toPlay).length,
        finalStateHash:replay.envelope.stateHash,acceptedJournal:journal.length,originalRulesReplay:true,
        scenarioTransfer:transfer,eligibleForTraining:false,trainingTruth:false};
      await atomicWrite(path.join(directory,'result.public.json'),JSON.stringify(result,null,2)+'\n');
      return {result,policy,scenarioSource};
    }
    const journal=[];
    const compiler=createStarcraftTmgPlayerViewTrajectoryCompilerV1({
      authorityEngine:native.engine,
      // Compile the exact snapshot that supplied this collection's terminal state.
      roomStore:{async loadReplayBundle(id){assert.equal(id,roomId);return bundle;}},
      verifyReplayDecision({stepIndex,envelope,receipt,legalSpace}) {
        assert.equal(stepIndex,journal.length);
        bindSampleReceipt(host,stepIndex,steps[stepIndex],receipt,()=>envelope,legalSpace);
        journal.push(receipt);
      },
    });
    const trajectory=await compiler.compile({roomId,episodeId,splitIdentity:{runFamilyId:args.family||episodeId,
      seedFamilyId:'ppo-seed-family-'+seed,mirrorFamilyId:args.family||episodeId,rosterVariantFamilyId:host.freeze.rosterPairHash??(isStandardPpoScenario(host.freeze.scenario)?'ppo-v31-standard-tal-darim-stukov':'ppo-v31-alarak-zealot'),
      opponentSnapshotFamilyId:opponent?.policyId||policy.policyId}});
    assert.equal(journal.length,steps.length,'every sample requires one signed action');
    const finalStateHash=trajectory.sourceLineage.finalStateHash;
    markResumedStepsReplayed();
    const governance=createStarcraftTmgTrainingGovernanceV1({trajectoryVerifier:compiler.verify});
    const rawSourceAudit=governance.auditTrajectory(trajectory);
    const body={schema:'starcraft_ppo_rollout_v1',episodeId,policyId:policy.policyId,freeze,roomFreeze:host.freeze,scenarioTransfer:transfer,
      trajectoryHash:trajectory.contentIdentity.hash,steps,bootstrap,terminated:terminal,truncated:!terminal,
      ...(behaviorSegment?{behaviorSegments:[behaviorSegment.manifest],dataUse:'segmented_no_training',eligibleForTraining:false}:{}),
      terminal:{winner:state.winner,reason:state.terminalReason,scores:state.scores},seed,
      splitIdentity:trajectory.splitIdentity,trainingTruth:false};
    const rollout={...body,rolloutHash:hash(body)};
    const infrastructureFailure=await exists(path.join(directory,'failure.public.json'));
    // Mixed-policy seat-swap games are evaluation artifacts, never a PPO batch.
    const learner=learnerSeat==='both'&&!behaviorSegment?createPpoTrainingDataAdapter({sourceTrajectory:trajectory,rollout,policy,
      sourceVerifier:compiler.verify,infrastructureFailure}):null;
    const learnerGovernance=learner?createStarcraftTmgTrainingGovernanceV1({trajectoryVerifier:learner.verify}):governance;
    const assessed=learner?.trajectory||trajectory;
    const audit=learnerGovernance.auditTrajectory(assessed),eligibility=learnerGovernance.assessEligibility({trajectory:assessed,audit,infrastructureFailure});
    await atomicWrite(path.join(directory,'rollout.json'),JSON.stringify(rollout)+'\n');
    const sourceTrajectoryFile=args.compressRoomSnapshots==='true'?'trajectory.json.br':'trajectory.json';
    const sourceTrajectoryFileSha256=await writePpoTrajectory(ppoSourceTrajectoryPath({directory,sourceTrajectoryFile}),trajectory);
    if(learner)await atomicWrite(path.join(directory,'learner-trajectory.json'),JSON.stringify(learner.trajectory)+'\n');
    await atomicWrite(path.join(directory,'admission.public.json'),JSON.stringify({rawSourceAudit,audit,eligibility},null,2)+'\n');
    // Public replay artifact contains no seat token or private Room aggregate.
    await atomicWrite(path.join(directory,'replay.public.json'),JSON.stringify({initialEnvelope:bundle.initialEnvelope,journal,finalStateHash})+'\n');
    const result={episodeId,directory:collectionDirectory,policyId:policy.policyId,rolloutHash:rollout.rolloutHash,trajectoryHash:assessed.contentIdentity.hash,
      sourceTrajectoryHash:trajectory.contentIdentity.hash,
      ...(sourceTrajectoryFileSha256?{sourceTrajectoryFile,sourceTrajectoryFileSha256}:{}),
      dataUse:behaviorSegment?'segmented_no_training':learner?'on_policy_training_candidate':'evaluation_only',
      ...(behaviorSegment?{behaviorSegments:[behaviorSegment.manifest],eligibleForTraining:false}:{}),
      terminal:body.terminal,terminated:terminal,truncated:!terminal,decisions:steps.length,
      consecutiveSameSeat:steps.slice(1).filter((s,i)=>s.toPlay===steps[i].toPlay).length,
      handoffs:steps.slice(1).filter((s,i)=>s.toPlay!==steps[i].toPlay).length,
      stages,stageTimings,auditPassed:audit.passed,rawSourceAuditPassed:rawSourceAudit.passed,eligibility,finalStateHash,
      acceptedJournal:journal.length,originalRulesReplay:true,trainingTruth:false};
    await atomicWrite(path.join(directory,'result.public.json'),JSON.stringify(result,null,2)+'\n');
    return {result,policy,scenarioSource:scenarioSource||host.bound.authority};
  } catch(error) {
    const progressError=await progressWriter.finish().then(()=>null,reason=>reason);
    await atomicWrite(path.join(directory,'failure.public.json'),JSON.stringify({message:error.message,stack:error.stack,
      ...(progressError && progressError!==error?{progressWriteError:progressError.message}:{}),
      sampledDecisions:steps.length,lastSampleRevision:steps.at(-1)?.stateRevision,infrastructureFailure:true,eligibleForTraining:false},null,2)+'\n');
    throw error;
  } finally {await bot?.close();native.close();}
}

async function collectEpisodes() {
  const loaded=await loadPpoV31Inputs(root);let policy=args.resume?await read(path.join(args.resume,'behavior-checkpoint.json')):
    args.checkpoint?await read(args.checkpoint):null;
  let scenarioSource=args.scenario?await read(args.scenario):args.checkpoint&&await exists(path.join(path.dirname(args.checkpoint),'scenario-source.public.json'))?
    await read(path.join(path.dirname(args.checkpoint),'scenario-source.public.json')):null;
  const results=[];
  for(let i=0;i<Number(args.games||1);i++) {
    const episodeId=args.resume?path.basename(args.resume):'ppo-v31-'+randomUUID();const directory=args.resume||path.join(output,episodeId);
    // Keep the logical collection reference stable across physical storage cutovers.
    const workingDirectory=args.resume?await fs.realpath(directory):path.join(physicalOutput,episodeId);
    const run=await play({loaded,directory:workingDirectory,collectionDirectory:directory,policy,episodeId,scenarioSource,seed:Number(args.seed||101)+i});
    policy=run.policy;scenarioSource=run.scenarioSource;results.push(run.result);
  }
  await write('behavior-checkpoint.json',policy);await write('scenario-source.public.json',scenarioSource);
  await write('collection.public.json',{results,policyId:policy.policyId,trainingTruth:false});
  console.log(JSON.stringify({mode,output,results}));
}

async function collectScheduledRoom() {
  const manifest=path.resolve(output,'../..','campaign.json');
  if(await exists(manifest)) {
    const campaign=await read(manifest);
    if(args.encoderVersion)assert.equal(args.encoderVersion,campaign.actor.encoderVersion,'scheduled observation version is frozen');
    args.encoderVersion=campaign.actor.encoderVersion;
  }
  const existing=await currentRosterJobRoom(output);
  if(args.resume)assert.equal(path.resolve(args.resume),existing,'scheduled resume directory changed');
  if(existing && await exists(path.join(existing,'failure.public.json')))throw Error('failed scheduled room requires diagnosis');
  const completed=path.join(output,'collection.public.json');
  if(await exists(completed)) {
    const collection=await read(completed);
    assert.equal(collection.results.length,1);
    const [item]=collection.results;
    assert.equal(path.resolve(item.directory),existing);
    const policy=await read(path.join(output,'behavior-checkpoint.json'));
    const pair=await read(args.rosterPair);
    const rollout=await read(path.join(existing,'rollout.json'));
    verifyPolicy(policy);
    if(args.encoderVersion)assert.equal(policy.encoderVersion,args.encoderVersion,'completed collection observation version differs from the schedule');
    assert.equal(collection.policyId,policy.policyId);
    assert.equal(rollout.seed,Number(args.seed||101));
    assert.equal(rollout.rolloutHash,item.rolloutHash);
    assert.equal(policy.freeze.rosterPairHash,pair.pairHash);
    if(args.candidateVersion)assert.equal(policy.freeze.candidateVersion,args.candidateVersion);
    return;
  }
  if(existing)args.resume=existing;
  // New campaign rooms compress large artifacts on their configured storage volume.
  if(!existing)args.compressRoomSnapshots??='true';
  await collectEpisodes();
}

if(mode==='segment-verify') {
  const result=await verifySegmentedRoom({root,directory:path.resolve(args.resume),seed:Number(args.seed)});
  if(args.report)await atomicWrite(args.report,JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result));process.exit(0);
}

if(mode==='inspect') {
  assert.ok(args.resume);const loaded=await loadPpoV31Inputs(root),episodeId=path.basename(args.resume);
  const saved=await read(path.join(args.resume,'behavior-checkpoint.json'));
  const host=await openPpoV31Room({loaded,sceneKind:saved.freeze.scenario,candidateVersion:saved.freeze.candidateVersion,directory:args.resume,roomId:episodeId,matchId:episodeId+'-chance'});
  try {
    const head=await host.native.store.loadRoom(episodeId),seat=resolveStarcraftTmgEffectiveActingSideV1(head.envelope.state).sideKey;
    const legal=await host.native.room.legalSpace({roomId:episodeId,seatToken:host.credentials[seat].seatToken});
    assert.equal(legal.ok,true,JSON.stringify(legal));
    await write('menu.public.json',legal.legalSpace);
    console.log(JSON.stringify({revision:head.stateRevision,seat,phase:head.envelope.state.phase,stage:head.envelope.state.stage,
      finite:legal.legalSpace.finiteActions.map(f=>f.action.actionType),domains:legal.legalSpace.parameterDomains.map(d=>({
        actionType:d.actionType,parameterSchema:d.parameterSchema,delegateSchema:d.constraints?.delegateDomain?.parameterSchema}))}));
  } finally {host.native.close();}
} else if(mode==='benchmark') {
  const directory=path.resolve(args.resume),episodeId=path.basename(directory);
  const marker=await read(path.join(directory,'benchmark-input.public.json'));
  assert.equal(marker.episodeId,episodeId);
  assert.equal(marker.benchmarkDirectory,directory);
  assert.ok(Number.isSafeInteger(Number(args.maxSteps)) && Number(args.maxSteps)>marker.revision);
  const policy=await read(path.join(directory,'behavior-checkpoint.json'));
  const {result}=await play({loaded:await loadPpoV31Inputs(root),directory,policy,seed:Number(args.seed),episodeId});
  await write('benchmark.public.json',result);
} else if(mode==='collect') {
  if(isRosterJobDirectory(output,args.rosterPair)) {
    await withRosterCollectorLease(output,collectScheduledRoom);
  } else await collectEpisodes();
} else if(mode==='train') {
  assert.ok(args.collection&&args.approvals,'--collection and --approvals are required');
  const collection=await read(args.collection),policy=await read(path.join(path.dirname(args.collection),'behavior-checkpoint.json'));
  const verification=await read(path.join(path.dirname(args.collection),'verification.public.json'));
  assert.equal(verification.sourceCollectionHash,hash(collection),'cold verification is stale');
  assert.equal(verification.policyId,policy.policyId);
  const approvals=await read(args.approvals),episodes=[],admissions=[];
  for(const item of collection.results) {
    const rollout=await read(path.join(item.directory,'rollout.json')),trajectory=await readPpoSourceTrajectory(item);
    const cold=verification.results.find(r=>r.rolloutHash===rollout.rolloutHash);
    requireFullMatchTraining(cold?.fullMatch,rollout);
    assert.ok(hasCompletePpoSeatVisibility(cold),'full match requires both seat views from opening through final state');
    const replay=await read(path.join(item.directory,'replay.public.json'));
    const authority=await read(path.join(item.directory,'authority.json'));
    const {receiptHash,...authorityBody}=authority;
    assert.equal(hash(authorityBody),receiptHash);
    assert.equal(hash(replay.initialEnvelope.state),replay.initialEnvelope.stateHash);
    assert.equal(authority.conditionalEngineeringScenario.kind,policy.freeze.scenario);
    assert.equal(hash(authority.state.armyCompositionUpgradeAuditsBySide),hash(replay.initialEnvelope.state.armyCompositionUpgradeAuditsBySide));
    assert.equal(hash(authority.state.board),(rollout.roomFreeze??rollout.freeze).initialBoardHash);
    assert.equal(replay.finalStateHash,cold.finalStateHash);
    assert.equal(replay.finalStateHash,rollout.steps.at(-1).postStateHash);
    assert.equal(replay.journal.length,rollout.steps.length);
    assert.equal(cold.terminal,true);
    assert.equal(trajectory.terminal.terminal,true);
    assert.deepEqual(trajectory.terminal.scores,rollout.terminal.scores);
    const checked=assessFullMatchTraining({initialEnvelope:replay.initialEnvelope,rollout,policy,
      scenario:authority.conditionalEngineeringScenario,finalState:{terminal:trajectory.terminal.terminal,terminalReason:trajectory.terminal.reason}});
    requireFullMatchTraining(checked,rollout);
    assert.deepEqual(checked,cold.fullMatch);
    const {rolloutHash,...body}=rollout;assert.equal(hash(body),rolloutHash);
    // The source compiler's identity verifier is independent of its compile
    // ports. Live replay is mandatory in the separately bound cold verifier.
    const unavailable=()=>{throw Error('use the original-rules cold verification command');};
    const compiler=createStarcraftTmgPlayerViewTrajectoryCompilerV1({authorityEngine:{legalSpace:unavailable,replay:unavailable},
      roomStore:{loadReplayBundle:unavailable}});
    const infrastructureFailure=await exists(path.join(item.directory,'failure.public.json'));
    const learner=createPpoTrainingDataAdapter({sourceTrajectory:trajectory,rollout,policy,sourceVerifier:compiler.verify,infrastructureFailure});
    const governance=createStarcraftTmgTrainingGovernanceV1({trajectoryVerifier:learner.verify});
    const approval=approvals.find(a=>a.trajectoryHash===learner.trajectory.contentIdentity.hash&&a.rolloutHash===rolloutHash);
    assert.ok(verification.results.some(r=>r.rolloutHash===rolloutHash&&r.trajectoryHash===learner.trajectory.contentIdentity.hash&&r.coldProcessReplay&&r.actorReencodingMatches),
      'original-rules cold replay and actor reencoding required');
    const eligibility=governance.assessEligibility({trajectory:learner.trajectory,independentApproval:approval,infrastructureFailure});
    assert.equal(eligibility.eligibleForTraining,true,'independent training admission required: '+eligibility.reasons.join(','));
    admissions.push({episodeId:rollout.episodeId,...eligibility,approvalRef:args.approvals,
      coldVerificationCollectionHash:verification.sourceCollectionHash});
    assert.equal(rollout.policyId,policy.policyId);assert.equal(rollout.trajectoryHash,trajectory.contentIdentity.hash);
    assert.equal(rollout.steps.length,trajectory.steps.length);
    for(let i=0;i<rollout.steps.length;i++) {
      const a=rollout.steps[i],b=trajectory.steps[i];assert.equal(a.toPlay,b.toPlay);assert.equal(a.stateHash,b.actorInput.stateHash);
      assert.equal(a.legalSpaceHash,b.actorInput.legalSpaceHash);assert.equal(a.receiptHash,b.outcome.journalHash);
      assert.equal(a.postStateHash,b.outcome.postStateHash);assert.equal(hash(a.signedProposal??a.proposal),hash(b.action.proposal));
      assert.equal(a.selectionMode,'on_policy_categorical');
    }
    episodes.push(rollout);
  }
  const savedOptimizer=args.optimizer?await read(args.optimizer):null;
  if(savedOptimizer)assert.equal(savedOptimizer.policyId,policy.policyId,'optimizer belongs to a different policy');
  const update=ppoUpdate(policy,episodes,{epochs:Number(args.epochs||4),optimizer:savedOptimizer?.state,lambda:gaeLambda});
  const scenarioFile=path.join(path.dirname(args.collection),'scenario-source.public.json');
  await write('scenario-source.public.json',await read(await exists(scenarioFile)?scenarioFile:path.join(collection.results[0].directory,'authority.json')));
  await write('candidate-checkpoint.json',update.policy);await write('optimizer.json',{policyId:update.policy.policyId,state:update.optimizer});
  const reloaded=await read(path.join(output,'candidate-checkpoint.json'));verifyPolicy(reloaded,policy.freeze);
  assert.equal(reloaded.policyId,update.policy.policyId);
  for(const episode of episodes)for(const step of episode.steps)
    assert.deepEqual(evaluate(update.policy,step.observation),evaluate(reloaded,step.observation));
  await write('training.public.json',{...update,policy:undefined,optimizer:undefined,parentPolicyId:policy.policyId,
    candidatePolicyId:update.policy.policyId,checkpointReloadVerified:true,admissions,rollouts:collection.results,trainingTruth:false});
  console.log(JSON.stringify({mode,output,policyId:update.policy.policyId,samples:update.samples}));
} else if(mode==='evaluate') {
  assert.ok(args.checkpoint&&args.opponent,'candidate and frozen opponent checkpoints are required');
  const policy=await read(args.checkpoint),opponent=await read(args.opponent),loaded=await loadPpoV31Inputs(root),results=[];
  const scenarioSource=await read(args.scenario||path.join(path.dirname(args.checkpoint),'scenario-source.public.json'));
  for(let pair=0;pair<Number(args.pairs||2);pair++)for(const learnerSeat of ['player1','player2']) {
    const episodeId='ppo-eval-'+randomUUID(),directory=path.join(output,episodeId);
    const run=await play({loaded,directory,policy,opponent,learnerSeat,episodeId,scenarioSource,seed:Number(args.seed||9001)+pair});
    results.push({...run.result,pair,learnerSeat,score:run.result.terminated?
      run.result.terminal.winner===learnerSeat?1:['player1','player2'].includes(run.result.terminal.winner)?0:0.5:null});
  }
  const complete=results.filter(r=>r.terminated),scores=complete.map(r=>r.score);
  await write('evaluation.public.json',{candidate:policy.policyId,opponent:opponent.policyId,results,
    completed:complete.length,truncated:results.length-complete.length,score:scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:null,
    wins:scores.filter(x=>x===1).length,draws:scores.filter(x=>x===0.5).length,losses:scores.filter(x=>x===0).length,
    pairedByFrozenScenarioAndSeatSwap:true,commonRandomNumbers:false,
    sampleRole:'development_pipeline_evaluation',playingStrengthEstablished:false,
    evidenceScope:'scoped engineering pipeline; small paired sample does not establish playing strength',trainingTruth:false});
  console.log(JSON.stringify({mode,output,completed:complete.length}));
} else throw Error('unknown mode: '+mode);
