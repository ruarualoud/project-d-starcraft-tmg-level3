import {scopeRequests} from './support/starcraft-ppo-pilot-scope.mjs';
import {createPpoSeatVisibilityAudit} from './support/starcraft-ppo-seat-visibility-audit.mjs';
import {verifyReplayedTerminalScore} from './support/starcraft-ppo-terminal-score.mjs';
import {completeMovementDecision,MOVEMENT_CANDIDATES,movementOptionsForReplay} from '../packages/ppo/movement-relations-v1.mjs';
import {COMBAT_PLAYER_ENCODER,isPlayerKnowledgeEncoder} from '../packages/ppo/player-knowledge-v2.mjs';
import {createPpoCombatHistory} from './support/starcraft-ppo-combat-history.mjs';
import {assessFullMatchTraining} from '../packages/ppo/full-match-training-v2.mjs';
import {resolveStarcraftTmgEffectiveActingSideV1} from '../packages/online-agent-session/effective-acting-side-v1.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {CLOSED_STANDARD_SCENARIO,isStandardPpoScenario,loadPpoV31Inputs,openPpoV31Room,enumeratePpoCandidates,verifyPpoRecordedMenu,verifyPpoSignedProposal,knowledgeAtEnvelope,verifyPpoScenarioTransfer} from './support/starcraft-ppo-v31-host-v1.mjs';
import {encodeVisibleDecision} from '../packages/ppo/decision-port-v1.mjs';
import {evaluate,verifyPolicy,replaySampledDecision,seatSamplingStreams} from '../packages/ppo/actor-critic-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectStarcraftTmgStateForViewerV3} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {createStarcraftTmgPlayerViewTrajectoryCompilerV1} from '../packages/training-data/player-view-trajectory-v1.mjs';
import {createStarcraftTmgTrainingGovernanceV1} from '../packages/training-data/training-governance-v1.mjs';
import {createPpoTrainingDataAdapter,nativeTerminalReward} from '../packages/ppo/training-data-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
import {readVerifiedPpoSourceTrajectory} from './lib/ppo-trajectory-file.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const collectionFile=process.argv[2];assert.ok(collectionFile,'supply collection.public.json');
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const collection=await read(collectionFile),policy=await read(path.join(path.dirname(collectionFile),'behavior-checkpoint.json'));
const loaded=await loadPpoV31Inputs(root),results=[];
if(policy.behaviorSegment) {
  const {verifySegmentedRoom}=await import('./support/verify-behavior-segment-v5.mjs');
  const results=[];for(const item of collection.results){const rollout=await read(path.join(item.directory,'rollout.json'));results.push(await verifySegmentedRoom({root,directory:item.directory,seed:rollout.seed,loaded}));}
  console.log(JSON.stringify({schema:'segmented_collection_verification_v1',eligibleForTraining:false,results}));process.exit(0);
}
for(const item of collection.results) {
  const rollout=await read(path.join(item.directory,'rollout.json'));
  const replayFile=await read(path.join(item.directory,'replay.public.json'));
  const {rolloutHash,...body}=rollout;assert.equal(hash(body),rolloutHash);assert.equal(rolloutHash,item.rolloutHash);
  const host=await openPpoV31Room({loaded,readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion,directory:item.directory,roomId:item.episodeId,matchId:item.episodeId+'-chance'});
  try {
    verifyPolicy(policy);assert.equal(hash(rollout.freeze),hash(policy.freeze));
    assert.equal(hash(rollout.roomFreeze||host.freeze),hash(host.freeze));
    if(hash(policy.freeze)!==hash(host.freeze)) {
      const source=await read(path.join(path.dirname(collectionFile),'scenario-source.public.json'));
      const transfer=verifyPpoScenarioTransfer(source.state,host.bound.authority.state,policy.freeze,host.freeze);
      assert.equal(hash(transfer),hash(rollout.scenarioTransfer));
    }
    const compiler=createStarcraftTmgPlayerViewTrajectoryCompilerV1({authorityEngine:host.native.engine,roomStore:host.native.store});
    const {trajectory,verify:verifySource}=await readVerifiedPpoSourceTrajectory(item,compiler.verify);
    const rawSourceAudit=createStarcraftTmgTrainingGovernanceV1({trajectoryVerifier:verifySource}).auditTrajectory(trajectory);
    const infrastructureFailure=await fs.access(path.join(item.directory,'failure.public.json')).then(()=>true,error=>{
      if(error.code==='ENOENT')return false;throw error;});
    const learner=createPpoTrainingDataAdapter({sourceTrajectory:trajectory,rollout,policy,sourceVerifier:verifySource,infrastructureFailure});
    const governance=createStarcraftTmgTrainingGovernanceV1({trajectoryVerifier:learner.verify});
    const audit=governance.auditTrajectory(learner.trajectory);assert.equal(audit.passed,true,JSON.stringify(audit.counts));
    const tampered=structuredClone(learner.trajectory);tampered.steps[0].actorInput.observation.global[0]+=1;
    const {contentIdentity:oldIdentity,...tamperedBody}=tampered;tampered.contentIdentity={...oldIdentity,hash:hash(tamperedBody)};
    assert.throws(()=>learner.verify(tampered));
    assert.ok(governance.assessEligibility({trajectory:learner.trajectory,infrastructureFailure:true}).reasons.includes('infrastructure_failure'));
    assert.deepEqual(replayFile.initialEnvelope,host.initial,'replay opening differs from the original room');
    const readCombatFrame=policy.encoderVersion===COMBAT_PLAYER_ENCODER?createPpoCombatHistory({
      initialEnvelope:host.initial,journal:replayFile.journal,steps:rollout.steps,bootstrap:rollout.bootstrap,
      publicRows:await host.native.store.readJournal(host.roomId,'public',0)}):undefined;
    const readPolicyKnowledge=(envelope,projection)=>isPlayerKnowledgeEncoder(policy.encoderVersion)
      ?knowledgeAtEnvelope(envelope,projection,loaded.inputs.dataset,policy.freeze.candidateVersion,policy.encoderVersion,readCombatFrame?.(envelope)):undefined;
    let previousPrivateSequence=0;
    let envelope=host.initial;const checks={actions:0,originalRoomReceipts:0,hiddenNoninterference:0,futureNoninterference:0,staleRejected:0,
      rehashedLearnerTamperingRejected:true,infrastructureFailureRejected:true};
    let seatAudit;
    if(isPlayerKnowledgeEncoder(policy.encoderVersion) && isStandardPpoScenario(policy.freeze.scenario)) {
      const closed=policy.freeze.scenario===CLOSED_STANDARD_SCENARIO;
      seatAudit=createPpoSeatVisibilityAudit({mode:closed?'closed':'open',dataset:loaded.inputs.dataset,
        candidateVersion:policy.freeze.candidateVersion,encoderVersion:policy.encoderVersion,readKnowledge:readPolicyKnowledge,readCombatFrame});
      checks.openingVisibility=['player1','player2'].map(seat=>{
        const state=projectStarcraftTmgStateForViewerV3(envelope.state,seat);
        const projection={state,viewer:{seatKey:seat},room:{stateRevision:envelope.stateRevision,stateHash:envelope.stateHash}};
        const {observation}=readPolicyKnowledge(envelope,projection);
        const {self,opponent}=observation.sides;
        assert.equal(observation.mode,closed?'closed':'open');
        const ownCount=envelope.state.pieces.filter(p=>p.sideKey===seat).length;
        assert.equal(self.roster.length,ownCount);
        assert.equal(opponent.roster.length,closed?0:envelope.state.pieces.length-ownCount);
        assert.equal(opponent.units.length,opponent.roster.length);
        return {seat,mode:observation.mode,ownUnits:self.roster.length,opponentUnits:opponent.units.length,
          opponentPublicCards:opponent.cards.length};
      });
    }
    const decisionEvidence=[],movementDecisions=[];
    const rosterStreams=host.freeze.rosterPairHash?seatSamplingStreams(rollout.seed):null;
    const seedDrawsBySeat={player1:0,player2:0};
    if(rosterStreams)assert.ok(Number.isSafeInteger(rollout.seed)&&rollout.seed>=0&&rollout.seed<=0xffffffff);
    assert.equal(rollout.steps.length,replayFile.journal.length);
    for(const [i,step] of rollout.steps.entries()) {
      const signed=replayFile.journal[i],source=trajectory.steps[i];
      const seq=source.source.privateJournalSequence;
      assert.ok(Number.isSafeInteger(seq) && seq>previousPrivateSequence,'stored receipt order changed');
      const stored=await host.native.store.loadPrivateJournalEntryAt(host.roomId,seq);
      assert.equal(stored?.payload?.type,'accepted_transition','original room receipt missing');
      assert.deepEqual(stored.payload.payload.receipt,signed,'exported receipt differs from the original room');
      previousPrivateSequence=seq;checks.originalRoomReceipts++;
      assert.equal(step.toPlay,signed.applyingSeatKey);assert.equal(step.stateHash,envelope.stateHash);
      assert.equal(step.receiptHash,signed.journalHash);assert.equal(step.postStateHash,signed.postStateHash);
      const legalSpace=host.native.engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:step.toPlay});
      assert.equal(legalSpace.legalSpaceHash,step.legalSpaceHash);
      const canonical=verifyPpoSignedProposal(host,envelope,step,signed,legalSpace);
      assert.deepEqual(canonical,step.signedProposal??step.proposal);
      assert.deepEqual(source.action.proposal,canonical);
      const candidates=enumeratePpoCandidates(host.rulePort,envelope,legalSpace,policy.freeze.candidateVersion).candidates;
      assert.deepEqual(candidates[step.actionIndex].proposal,step.proposal);
      if(step.proposal.kind==='parameterized')assert.deepEqual(candidates[step.actionIndex].semantic,step.semantic);
      const roomProjection={state:projectStarcraftTmgStateForViewerV3(envelope.state,step.toPlay),viewer:{seatKey:step.toPlay},
        room:{stateHash:envelope.stateHash,stateRevision:envelope.stateRevision}};
      const rebuild=projection=>readPolicyKnowledge(envelope,projection);
      const input={roomProjection,legalSpace,candidates,freeze:policy.freeze,knowledge:rebuild(roomProjection)};
      seatAudit?.record(envelope,input.knowledge);
      const movementOptions=[];
      const observation=encodeVisibleDecision({...input,onMovementOption:o=>movementOptions.push({...o,probability:step.probabilities[o.index]})});
      if(policy.freeze.candidateVersion===MOVEMENT_CANDIDATES)assert.deepEqual(movementOptions,step.movementOptions??[]);
      assert.equal(hash(observation),step.observationHash);
      verifyPpoRecordedMenu(candidates,step);
      let probabilities;
      if(rosterStreams){
        assert.equal(step.selectionMode,'on_policy_categorical');
        const draw=replaySampledDecision(policy,observation,rosterStreams[step.toPlay],step);
        assert.deepEqual(draw.probabilities,step.probabilities);
        probabilities=draw.probabilities;
        seedDrawsBySeat[step.toPlay]++;
      }else{
        const out=evaluate(policy,observation);
        assert.ok(Math.abs(out.logProbabilities[step.actionIndex]-step.oldLogProb)<1e-10);
        assert.ok(Math.abs(out.value-step.oldValue)<1e-10);
        probabilities=out.probabilities;
      }
      decisionEvidence.push({revision:step.stateRevision,seat:step.toPlay,selected:step.semantic,
        selectedProbability:Math.exp(step.oldLogProb),value:step.oldValue,reward:step.reward,
        alternatives:candidates.map((c,j)=>({semantic:c.semantic,probability:probabilities[j]}))
          .sort((a,b)=>b.probability-a.probability).slice(0,3),
        selectionMeaning:'categorical sample; no claim the selected action was superior'});
      const altered=structuredClone(input);altered.roomProjection.state.opponentPrivateState={cards:['secret'],futureEvents:['secret']};
      altered.knowledge=rebuild(altered.roomProjection);assert.equal(hash(encodeVisibleDecision(altered)),step.observationHash);checks.hiddenNoninterference++;
      altered.roomProjection.state.futureOutcome={winner:'player1',dice:[6,6,6]};
      altered.knowledge=rebuild(altered.roomProjection);assert.equal(hash(encodeVisibleDecision(altered)),step.observationHash);checks.futureNoninterference++;
      assert.throws(()=>encodeVisibleDecision({...input,legalSpace:{...legalSpace,stateHash:'stale'}}));checks.staleRejected++;
      const replay=host.native.engine.replay({initialEnvelope:envelope,journal:[signed],reuseVerifiedPrefix:false});assert.equal(replay.ok,true);
      envelope=replay.envelope;checks.actions++;
      const movementRecord=policy.freeze.candidateVersion===MOVEMENT_CANDIDATES
        ?movementOptionsForReplay({step,knowledge:input.knowledge,candidates,legalSpace,recordedOptions:movementOptions})
        :null;
      if(movementRecord) {
        const post={viewer:{seatKey:step.toPlay},room:{stateHash:envelope.stateHash,stateRevision:envelope.stateRevision},
          state:projectStarcraftTmgStateForViewerV3(envelope.state,step.toPlay)};
        const after=readPolicyKnowledge(envelope,post);
        movementDecisions.push(completeMovementDecision({step,before:input.knowledge,after,receipt:signed,...movementRecord}));
      }
      await atomicWrite(path.join(path.dirname(collectionFile),'verification-progress.public.json'),JSON.stringify({
        episodeId:item.episodeId,verifiedActions:checks.actions,stateHash:envelope.stateHash,complete:false,trainingTruth:false})+'\n');
      console.log(JSON.stringify({episodeId:item.episodeId,verifiedActions:checks.actions}));
    }
    assert.equal(envelope.stateHash,replayFile.finalStateHash);
    if(seatAudit) {
      seatAudit.record(envelope);
      checks.seatVisibility=seatAudit.result();
      assert.equal(checks.seatVisibility.positions,checks.actions+1);
    }
    const head=await host.native.store.loadRoom(host.roomId);assert.equal(envelope.stateHash,head.envelope.stateHash);
    assert.equal(envelope.stateRevision,head.envelope.stateRevision);
    assert.equal(envelope.journalHeadHash,head.envelope.journalHeadHash);
    const last=rollout.steps.at(-1),terminal=envelope.state.terminal===true||envelope.state.gameOver===true;
    assert.equal(last.terminated,terminal);assert.equal(last.truncated,!terminal);
    assert.ok(rollout.steps.slice(0,-1).every(s=>s.reward===0&&!s.terminated&&!s.truncated));
    if(terminal) {
      assert.equal(last.reward,nativeTerminalReward(envelope.state,last.toPlay));
      checks.terminalScore=verifyReplayedTerminalScore(envelope.state,rollout,item,trajectory);
    }
    if(!terminal) {
      assert.ok(rollout.bootstrap?.observation&&Number.isFinite(rollout.bootstrap.value));
      assert.equal(rollout.bootstrap.policyId,policy.policyId);
      const seat=resolveStarcraftTmgEffectiveActingSideV1(envelope.state).sideKey;
      assert.equal(rollout.bootstrap.toPlay,seat);
      const roomProjection={viewer:{seatKey:seat},room:{stateRevision:envelope.stateRevision,stateHash:envelope.stateHash},
        state:projectStarcraftTmgStateForViewerV3(envelope.state,seat)};
      const legalSpace=host.native.engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:seat});
      const {candidates}=enumeratePpoCandidates(host.rulePort,envelope,legalSpace,policy.freeze.candidateVersion);
      const knowledge=readPolicyKnowledge(envelope,roomProjection);
      assert.deepEqual(encodeVisibleDecision({roomProjection,legalSpace,candidates,freeze:policy.freeze,knowledge}),rollout.bootstrap.observation);
      checks.bootstrapReencoded=true;
      assert.equal(evaluate(policy,rollout.bootstrap.observation).value,rollout.bootstrap.value);
      assert.equal(last.reward,0);
    }
    if(policy.freeze.candidateVersion===MOVEMENT_CANDIDATES) {
      checks.signedMovementDecisions=movementDecisions.length;
      await atomicWrite(path.join(item.directory,'movement-relations.public.json'),JSON.stringify(movementDecisions,null,2)+'\n');
    }
    await atomicWrite(path.join(item.directory,'decision-evidence.public.json'),JSON.stringify(decisionEvidence,null,2)+'\n');
    await atomicWrite(path.join(item.directory,'learner-trajectory.json'),JSON.stringify(learner.trajectory)+'\n');
    results.push({episodeId:item.episodeId,rolloutHash,trajectoryHash:learner.trajectory.contentIdentity.hash,
      sourceTrajectoryHash:trajectory.contentIdentity.hash,checks,rawSourceAuditCounts:rawSourceAudit.counts,learnerAuditCounts:audit.counts,
      fullMatch:assessFullMatchTraining({initialEnvelope:replayFile.initialEnvelope,finalState:envelope.state,rollout,policy,
        scenario:host.bound.authority.conditionalEngineeringScenario}),terminal,finalStateHash:envelope.stateHash,admission:governance.assessEligibility({trajectory:learner.trajectory,audit,infrastructureFailure}),
      ...(host.freeze.rosterPairHash?{rosterEvaluation:{pairHash:host.freeze.rosterPairHash,seed:rollout.seed,seedDrawsBySeat,
        scoresBySeat:terminal?Object.fromEntries(['player1','player2'].map(seat=>[seat,nativeTerminalReward(envelope.state,seat)])):null}}:{}),
      coldProcessReplay:true,actorReencodingMatches:true,originalRulesUnmodified:true,trainingTruth:false});
  } finally {host.native.close();}
}
const result={schema:'starcraft_ppo_collection_verification_v1',status:'replay_and_encoding_verified_admission_separate',
  policyId:policy.policyId,results,sourceCollectionHash:hash(collection),trainingTruth:false};
await atomicWrite(path.join(path.dirname(collectionFile),'verification.public.json'),JSON.stringify(result,null,2)+'\n');
const scopes=scopeRequests(collectionFile,collection,result);
if(scopes.length)await atomicWrite(path.join(path.dirname(collectionFile),'pilot-scope-request.public.json'),
  JSON.stringify({requests:scopes,automaticApproval:false},null,2)+'\n');
const requests=results.filter(r=>r.fullMatch.eligible&&r.terminal&&r.admission.technicalEligibilityChecksPassed).map(r=>({
  episodeId:r.episodeId,trajectoryHash:r.trajectoryHash,rolloutHash:r.rolloutHash,sourceTrajectoryHash:r.sourceTrajectoryHash,
  decision:'pending',approvedBy:null,scope:'one local PPO candidate update and scoped seat-swap development evaluation',
  rawSourceAuditCounts:r.rawSourceAuditCounts,learnerAuditCounts:r.learnerAuditCounts,trainingTruth:false}));
await atomicWrite(path.join(path.dirname(collectionFile),'admission-request.public.json'),JSON.stringify({
  policyId:policy.policyId,requests,automaticApproval:false,trainingTruth:false},null,2)+'\n');
await atomicWrite(path.join(path.dirname(collectionFile),'verification-progress.public.json'),JSON.stringify({
  complete:true,verifiedActions:results.reduce((n,r)=>n+r.checks.actions,0),resultRef:'verification.public.json',trainingTruth:false})+'\n');
console.log(JSON.stringify(result));
