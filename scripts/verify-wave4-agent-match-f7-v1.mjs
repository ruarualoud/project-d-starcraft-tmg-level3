import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {loadWave4AgentMatchInputsV1,wave4AgentSelectionV1,createWave4AgentMatchHostV1}
 from './support/wave4-agent-match-host-v1.mjs';
import {createWave4OfflineDecisionPortV1} from './support/wave4-offline-decision-v1.mjs';
import {compilePostgameWholeGameEvidenceV1,projectWholeGameLearningOverviewV1}
 from '../packages/strategy-skills/postgame-whole-game-evidence-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
import {compilePostgameWikiSourcesV1} from '../packages/strategy-skills/postgame-learning-assets-v1.mjs';
import {projectPostgameLearningModelContextV1} from '../packages/strategy-skills/postgame-development-feedback-v1.mjs';
import {projectOfficialMatchHorizonV1} from '../packages/rule-atoms/official-match-horizon-projection-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/transition-v1.mjs';

function assertSubmittedValuesPreserved(submitted,canonical,label='proposal'){
 if(Array.isArray(submitted)){
  assert.ok(Array.isArray(canonical),label);assert.equal(canonical.length,submitted.length,label);
  submitted.forEach((value,i)=>assertSubmittedValuesPreserved(value,canonical[i],label+'/'+i));return;
 }
 if(submitted&&typeof submitted==='object'){
  assert.ok(canonical&&typeof canonical==='object'&&!Array.isArray(canonical),label);
  for(const [key,value] of Object.entries(submitted)){
   assert.ok(Object.hasOwn(canonical,key),label+'/'+key);
   assertSubmittedValuesPreserved(value,canonical[key],label+'/'+key);
  }
  return;
 }
 assert.deepEqual(canonical,submitted,label);
}

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const inputs=await loadWave4AgentMatchInputsV1(root),selection=await wave4AgentSelectionV1(root,inputs);
const resume=process.argv.find(x=>x.startsWith('--resume='))?.slice(9);
const directory=resume?path.resolve(resume):path.join(root,'build/wave4-agent-f7',randomUUID());
const configFile=path.join(directory,'run.private.json');
const config=resume?JSON.parse(await fs.readFile(configFile,'utf8')):
 {roomId:'wave4-v31-aa-'+randomUUID(),matchId:'wave4-v31-aa-match-'+randomUUID()};
const automationConsent={approved:true,approvedBy:'human',scope:'current_match_bot_seats',
 source:'2026-12-01 user delegated offline Wave4 machine match and F7 acceptance'};
const decisionPorts={player1:createWave4OfflineDecisionPortV1(),player2:createWave4OfflineDecisionPortV1()};
const options={root,directory,...config,selection,inputs,automationConsent,decisionPorts};
for(const mutation of [{releaseId:'legacy'},{abilityScope:'scoped_native_abilities_v30'},
 {manifestHash:'0'.repeat(64)},{datasetHash:'0'.repeat(64)},{mapConfigurationHash:'0'.repeat(64)}]){
 await assert.rejects(createWave4AgentMatchHostV1({...options,selection:{...selection,...mutation}}),
  /WAVE4_AGENT_FROZEN_SELECTION_MISMATCH/);
}
await fs.mkdir(directory,{recursive:true});
await atomicWrite(configFile,JSON.stringify(config)+'\n');
console.log(JSON.stringify({event:'start',directory,roomId:config.roomId,selection,resume:Boolean(resume)}));
let host;
try{
 host=await createWave4AgentMatchHostV1(options);
 const startRevision=(await host.current()).stateRevision;
 for(let count=0;count<250;count++){
  const s=await host.current();
  if(s.envelope.state.gameOver||s.envelope.state.terminal)break;
  const step=await host.step();
  console.log(JSON.stringify({...step,round:(await host.current()).envelope.state.round}));
 }
 const head=await host.current(),s=head.envelope.state;
 assert.ok(s.gameOver||s.terminal,'WAVE4_AGENT_ACTION_LIMIT_WITHOUT_TERMINAL');
 const bundle=await host.native.store.loadReplayBundle(config.roomId);
 const receipts=bundle.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
 assert.equal(receipts.length,head.stateRevision);
 const checkpoint=await fs.readFile(path.join(directory,'maintenance-checkpoint.public.json'),'utf8').then(JSON.parse).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
 if(checkpoint){assert.equal(checkpoint.roomId,config.roomId);assert.equal(receipts[checkpoint.revision-1].postStateHash,checkpoint.stateHash);}
 assert.ok(receipts.every(r=>r.refereeSignature&&r.confirmationProofHash));
 for(const receipt of receipts){
  let action=receipt.action;while(action.sourceAction)action=action.sourceAction;
  assert.ok(!/concede|surrender/i.test(action.actionType));
  assert.ok(!receipt.events.some(e=>/concede|surrender/i.test(e.type)));
 }
 const decisions=[];let canonicalizedDecisions=0;
 for(let i=0;i<receipts.length;i++){
  const r=receipts[i];
  const traceRef=path.join(path.relative(root,directory),'decision-'+String(r.preStateRevision).padStart(4,'0')+'.public.json');
  const d=JSON.parse(await fs.readFile(path.join(root,traceRef),'utf8'));
  const playerViewRef=path.join(path.relative(root,directory),'view-'+String(r.preStateRevision).padStart(4,'0')+'.public.json');
  assert.equal(d.stateHash,r.preStateHash);
  assert.equal(d.receiptHash,r.journalHash);
  assert.equal(d.playerObservation.room.stateRevision,r.preStateRevision);
  assert.equal(d.playerObservation.room.stateHash,r.preStateHash);
  assert.equal(d.playerObservation.matchBinding.bindingHash,r.matchBindingHash);
  assert.equal(d.originalOutcomeWasAvailableAtDecisionTime,false);
  assert.equal(d.modelDecision,false);
  assert.equal(d.previewReadOnly,true);
  assert.equal(d.idempotentReplayVerified,true);
  assert.equal(d.acceptedTransitions,1);
  assert.equal(d.hostConfirmCalls,1);
  assert.equal(d.hostApplyCalls,2);
  assert.equal(d.idempotentApplyCalls,1);
  assert.equal(d.modelConfirmCalls,0);
  assert.equal(d.modelApplyCalls,0);
  for (const credential of Object.values(host.credentials)) {
   assert.equal(JSON.stringify(d).includes(credential.seatToken),false,'PUBLIC_DECISION_CONTAINS_SEAT_TOKEN');
  }
  assert.equal(d.observationHash,hash(d.playerObservation));
  assert.equal(d.legalSpaceHash,r.legalSpaceHash);
  assert.equal(d.previewHash,r.previewContentHash);
  assert.equal(d.confirmationProofHash,r.confirmationProofHash);
  assert.equal(d.postStateHash,r.postStateHash);
  assert.deepEqual(d.action,r.action);
  assertSubmittedValuesPreserved(d.proposal,r.proposal);
  assert.equal(hash(r.proposal),r.proposalHash);
  if(hash(d.proposal)!==r.proposalHash)canonicalizedDecisions++;
  assert.deepEqual(d.refereeSignature,r.refereeSignature);
  assert.equal(d.playerObservation.viewer.seatKey,r.applyingSeatKey);
  const offeredActionTypes=d.legalSpace.finiteActions.map(x=>x.action.actionType).concat(d.legalSpace.parameterDomains.map(x=>x.actionType));
  const selected=d.proposal.kind==='finite'?d.legalSpace.finiteActions.find(x=>x.actionKey===d.proposal.actionKey)
   :d.legalSpace.parameterDomains.find(x=>x.domainId===d.proposal.domainId);
  assert.ok(selected);
  const keys=['receiptHash','postStateHash','postStateRevision','side','modelDecision','decisionSource','selectedReason','risk',
   'plan','assessment','intent','planRevision','publicDecisionSummary','decisionMaterialEvidence','plannerResult','observationHash','legalSpaceHash','proposal'];
  const viewOnly={schemaVersion:'wave4_pre_action_player_view_v1',roomId:config.roomId,seatKey:r.applyingSeatKey,
   preStateRevision:r.preStateRevision,preStateHash:r.preStateHash,observation:d.playerObservation,
   legalSpace:d.legalSpace,queryEvidence:d.queryEvidence||[],observationHash:d.observationHash,
   legalSpaceHash:d.legalSpaceHash,selectedActionOutcomeIncluded:false,
   captureKind:'projection_of_saved_pre_action_snapshot',trainingTruth:false};
  await atomicWrite(path.join(root,playerViewRef),JSON.stringify(viewOnly)+'\n');
  decisions.push({...Object.fromEntries(keys.filter(k=>d[k]!==undefined).map(k=>[k,d[k]])),
   playerViewRef,offeredActionTypes,rejectedAlternatives:[],chosenMenuActionType:selected.action?.actionType||selected.actionType});
 }
 const finalViews={};
 for(const side of ['player1','player2']){
  const req={roomId:config.roomId,seatToken:host.credentials[side].seatToken};
  const view=await host.native.room.readRoom(req),replay=await host.native.room.replayRoom(req);
  assert.equal(view.ok,true);assert.equal(replay.ok,true);assert.equal(replay.matchesCurrent,true);
  assert.equal(view.projection.room.stateHash,head.envelope.stateHash);
  assert.equal(view.projection.matchBinding.bindingHash,head.envelope.matchBindingHash);
  assert.equal(view.projection.state.terminal||view.projection.state.gameOver,true);
  assert.equal(view.projection.state.winner??null,s.winner??null);
  assert.deepEqual(view.projection.state.scores??null,s.scores??null);
  finalViews[side]={stateHash:view.projection.room.stateHash,matchBindingHash:view.projection.matchBinding.bindingHash,
   replayMatchesCurrent:replay.matchesCurrent,terminal:view.projection.state.terminal||view.projection.state.gameOver,
   winner:view.projection.state.winner??null,scores:view.projection.state.scores??null};
 }
 assert.deepEqual(finalViews.player1,finalViews.player2);
 const publicReplay={schemaVersion:'wave4_agent_public_replay_bundle_v1',initialEnvelope:bundle.initialEnvelope,journal:receipts,trainingTruth:false};
 const publicReplayText=JSON.stringify(publicReplay);
 for(const credential of Object.values(host.credentials))assert.equal(publicReplayText.includes(credential.seatToken),false);
 assert.doesNotMatch(publicReplayText,/"(?:seatToken|recoveryToken|apiKey|hmacSecret|privateKey|authorization)"\s*:/i);
 await atomicWrite(path.join(directory,'replay-bundle.public.json'),publicReplayText+'\n');
 const exported=JSON.parse(await fs.readFile(path.join(directory,'replay-bundle.public.json'),'utf8'));
 const exportedReplay=host.native.engine.replay({initialEnvelope:exported.initialEnvelope,journal:exported.journal});
 assert.equal(exportedReplay.ok,true);
 assert.equal(exportedReplay.envelope.stateHash,head.envelope.stateHash);
 const terminal={terminal:true,naturalWithoutConcession:true,finalStateHash:head.envelope.stateHash,journalTailHash:receipts.at(-1).journalHash,
  replayMatchesCurrent:true,winnerSideKey:s.winner??null,scores:s.scores??null,round:s.round,reason:s.terminalReason};
 const wholeGame=compilePostgameWholeGameEvidenceV1({id:config.roomId,
  source:{ancestryGroup:config.roomId,ref:path.relative(root,directory)},
  segments:[{directory:path.relative(root,directory),receipts,actions:decisions,terminal}],
  mission:{...s.mission,...s.officialGameplayDataBundle.missionScoringProfile},rosters:host.recipes,factionBySeat:{player1:'tactical_cards:tal_darim',player2:'tactical_cards:tal_darim'},
  environmentFacts:{selection,prepositionedFixture:true,scale:'Standard',mineralBudget:2000,
   modelCalls:0,initialHorizon:projectOfficialMatchHorizonV1(bundle.initialEnvelope.state),finalHorizon:projectOfficialMatchHorizonV1(s),decisionSource:'offline_deterministic_policy',fullMatchAdmission:false},
  knownEngineeringIssues:['Archon 15 definitions held','Alarak base geometry is an engineering estimate',
   'Firebat geometry estimate remains unchanged and is not exercised here',
   'Slayer complex-terrain shortest paths are not exercised here',
   'Preset omits deployment and most terrain; army budget is not fully spent',
   'Offline policy is a development policy; strategic strength is unproven']});
 await atomicWrite(path.join(directory,'whole-game.public.json'),JSON.stringify(wholeGame)+'\n');
 await atomicWrite(path.join(directory,'f7-overview.public.json'),JSON.stringify(projectWholeGameLearningOverviewV1(wholeGame))+'\n');
 const learningContext={schemaVersion:'postgame_learning_context_v1',discoveryMode:'autonomous_patterns_v1',wholeGames:[wholeGame],developmentFeedback:[]};
 const wikiPages=compilePostgameWikiSourcesV1([],learningContext);
 assert.equal(wikiPages.length,receipts.length);
 assert.ok(wikiPages.every(p=>p.interpretation?.authority==='historical_offline_policy_explanation_not_native_fact'&&p.decisionView?.ref));
 await atomicWrite(path.join(directory,'f7-source-pages.public.json'),JSON.stringify(wikiPages)+'\n');
 const materialContextProjections={};
 for(const role of ['wiki','skillopt','memento2','vista']){
  const context=projectPostgameLearningModelContextV1(learningContext,{role});
  assert.equal(context.wholeGames[0].timeline.length,receipts.length);
  assert.ok(context.wholeGames[0].timeline.every(t=>t.interpretation?.authority==='historical_offline_policy_explanation_not_native_fact'&&t.decisionView?.ref));
  const material={role,scope:'readonly_material_projection_not_method_execution',projectionApi:'projectPostgameLearningModelContextV1',methodPortExecuted:false,providerCalled:false,context,trainingTruth:false};
  const bytes=JSON.stringify(material);
  materialContextProjections[role]={bytes:Buffer.byteLength(bytes),sourceActions:receipts.length,providerCalls:0};
  await atomicWrite(path.join(directory,'f7-material-'+role+'.public.json'),bytes+'\n');
 }

 const diceReceipts=receipts.filter(r=>r.chanceReveal !== null && r.chanceReveal !== undefined);
 assert.ok(diceReceipts.length,'WAVE4_AGENT_DICE_CHAIN_NOT_EXERCISED');
 await atomicWrite(path.join(directory,'dice-chain.public.json'),JSON.stringify(diceReceipts.map(r=>({revision:r.postStateRevision,journalHash:r.journalHash,previousJournalHash:r.previousJournalHash,preStateHash:r.preStateHash,postStateHash:r.postStateHash,chanceReveal:r.chanceReveal,refereeSignature:r.refereeSignature})))+'\n');
 const ownerById=Object.fromEntries(bundle.initialEnvelope.state.pieces.map(p=>[p.id,p.sideKey]));
 const paymentFacts=receipts.flatMap((r,i)=>r.events.filter(e=>e.type==='alarak_friendly_damage_paid').map(e=>({
  handle:wholeGame.timeline[i].handle,revision:r.postStateRevision,round:r.preGameClock.round,
  side:ownerById[e.pieceId]??null,pieceId:e.pieceId,donorId:e.targetId,definitionId:e.definitionId,
  damagePaid:e.damage,casualtyModelIds:e.casualtyModelIds||[]})));
 const scoringFacts=receipts.flatMap((r,i)=>r.events.filter(e=>e.type==='mission_victory_points_scored').map(event=>({
  handle:wholeGame.timeline[i].handle,revision:r.postStateRevision,round:r.preGameClock.round,event})));
 const damageAndCasualtyFacts=receipts.flatMap((r,i)=>r.events.filter(e=>/damage|casualt|wound|automatic_hits/.test(e.type)).map(event=>({
  handle:wholeGame.timeline[i].handle,revision:r.postStateRevision,round:r.preGameClock.round,event})));
 const paymentBySeat=Object.fromEntries(['player1','player2'].map(side=>{const rows=paymentFacts.filter(x=>x.side===side);
  return [side,{uses:rows.length,damagePaid:rows.reduce((n,x)=>n+x.damagePaid,0),paymentCasualtyModels:rows.reduce((n,x)=>n+x.casualtyModelIds.length,0)}];}));
 const firstMove=decisions.findIndex(d=>d.chosenMenuActionType==='move');
 const offeredTypes=[...new Set(decisions.flatMap(d=>d.offeredActionTypes))].sort();
 const executedTypes=[...new Set(decisions.map(d=>d.chosenMenuActionType))].sort();
 const review={schemaVersion:'wave4_f7_readonly_review_v1',wholeGameHash:wholeGame.hash,
  factsAuthority:'signed Native receipts and exact replay',decisionInformationAuthority:'saved pre-action seat projection and legal menu',
  policySource:'offline deterministic policy, not a model explanation',outcomeAvailableAtDecisionTime:false,
  policyCoverage:{offeredTypes,executedTypes,neverChosenTypes:offeredTypes.filter(t=>!executedTypes.includes(t)),completePolicyCoverageProven:false},
  signedFactsSummary:{paymentBySeat,paymentFacts,scoringFacts,damageAndCasualtyFacts,finalScores:s.scores,authority:'signed_native_receipts'},
  strategyAssessment:{authority:'retrospective conditional hypothesis, not Rules truth',
   observedActions:receipts.length,passes:receipts.filter(r=>r.action.actionType==='pass').length,
   hypotheses:[{claim:'Compare mission-directed movement with enemy-directed movement under the same initial conditions and dice.',
    basis:'The fixed policy approaches enemies and explicitly does not optimize mission control.',evidenceHandles:firstMove>=0?[wholeGame.timeline[firstMove].handle]:[],proven:false},
    {claim:'Compare the benefit of Destruction Wave with friendly payment and foregone activation.',
     basis:'Native records the payment and damage; one observed trajectory does not establish expected benefit.',evidenceHandles:paymentFacts.map(x=>x.handle),proven:false}]},
  routeAdmission:{R0:'Observed offline baseline; no assets updated',RW:'Whole-game source compiled; real Wiki authoring not run',
   RS:'Whole-game source compiled; original optimizer not run',RMV:'Whole-game source compiled; retrieval training and VISTA not run',
   RH:'Whole-game source compiled; combined learning not run'},
  actualGaps:['No model-produced v31 Skill/Plan baseline in this acceptance',
   'No independently registered selection or final held-out set',
   'No real learning-provider calls authorized; four-arm learning effect remains untested'],
  canAffectRules:false,automaticPromotion:false,trainingTruth:false};
 await atomicWrite(path.join(directory,'f7-review.public.json'),JSON.stringify(review)+'\n');
 const result={schemaVersion:'wave4_agent_f7_acceptance_v1',status:'passed_scoped_offline_match_and_f7_readonly_input',
  roomId:config.roomId,selection,matchBindingHash:head.envelope.matchBindingHash,
  boundManifestHash:host.bound.context.manifest.manifestHash,
  rulesRuntimeHash:head.envelope.matchBinding.rulesRuntimeBinding.runtimeHash,
  geometryArtifactHash:head.envelope.matchBinding.geometryArtifactHash,
  initialBoardHash:hash(bundle.initialEnvelope.state.board),finalBoardHash:hash(s.board),
  sourceCommit:'ea0e75fe872e8b5a7613dc2b0a6e74ee1ebc6fd2',appliedActions:receipts.length,newActionsInThisInvocation:head.stateRevision-startRevision,
  actionsBySeat:Object.fromEntries(['player1','player2'].map(side=>[side,receipts.filter(r=>r.applyingSeatKey===side).length])),
  terminal,finalViews,diceReceiptCount:diceReceipts.length,
  signatureAndConfirmationPerAction:true,idempotentReplayPerAction:true,publicBundleReplayMatchesCurrent:true,strategyStrengthProven:false,
  recoveryCheckpointPreserved:checkpoint?{revision:checkpoint.revision,stateHash:checkpoint.stateHash}:null,
  explicitMismatchedSelectionsRejected:5,proposalCanonicalization:{decisionsWithNativeDefaults:canonicalizedDecisions,submittedValuesAndArrayOrderPreserved:true},modelUsage:{providerCalls:0,estimatedCostCny:0},
  f7:{wholeGameCompiled:true,decisionViewsBound:true,readOnlyReview:true,wikiSourcePages:wikiPages.length,materialContextProjections,fourArmLearningEffect:'not_tested'},
  harnessLoopUsed:true,targetGames:['starcraft-tmg'],promptPackRoutes:['selfplay_agent_prompt'],
  harnessVersion:'wave4_agent_match_host_v1',agentVersion:'wave4_offline_policy_v1',
  ruleSkillRefs:[],memoryRefs:[],eligibleForTraining:false,reviewStatus:'raw',
  uiTraceEvidence:{surface:'scoped_cli',webUiVerified:false},
  harnessToolsCalled:['read_board_state','list_legal_actions','preview_action','confirm_preview','apply_action','replay'],
  agentDecisionEvidence:'decision-*.public.json',memoryTraceEvidence:'No memory updates or promotion',
  trainingTraceCandidates:[],rollbackOrDemotionRules:'Any binding, signature, view or replay mismatch invalidates this acceptance.',
  userVisibleChecks:['same frozen release','both final seats agree','natural terminal','facts and decision information separated'],
  productionEligibility:false,prepositionedFixture:true,webAgentModeVerified:false,arbitraryArmyBuilderMatchProven:false,modelDrivenMatchProven:false,trainingTruth:false};
 await atomicWrite(path.join(directory,'result.public.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({event:'complete',directory,result}));
}catch(error){
 await atomicWrite(path.join(directory,'failure.public.json'),JSON.stringify({code:error.code||error.message,
  message:error.message,stack:error.stack,cause:error.cause?.message,modelCalls:0},null,2)+'\n');
 console.error(error);process.exitCode=1;
}finally{host?.close();}
