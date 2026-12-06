import {projectDecisionChangeReviewV1} from '../packages/online-agent-session/decision-change-review-v1.mjs';
import {publicRolledHitPoolV1, projectStarcraftTmgViewerStateShapeV3} from '../packages/client-domain/viewer-projection-v3.mjs';
import {projectStarcraftTmgStateForViewerV3} from '../packages/room-runtime/in-memory-room-v1.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {buildStarcraftTmgLivePromptArtifactV1 as buildPrompt, validateLifecycleAssessment as assess} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';

const dir = process.argv[2];
assert.ok(dir, 'Supply the J actual-shot experiment directory.');
const read = async file => JSON.parse(await fs.readFile(path.join(dir,file),'utf8'));
const input = JSON.parse(gunzipSync(await fs.readFile(path.join(dir,'J.input.private.gz'))));
const menu = await read('real-menu.public.json');
const db = new DatabaseSync(path.join(dir,'P1-r13/live-decisions.sqlite'),{readOnly:true});
let choice, record;
try {
  record = decode(db.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);
  choice = Object.values(record.decisions).find(c=>c.authority.stateHash===menu.stateHash);
} finally {db.close();}
const id = choice.completedDecision.candidateId;
assert.equal(menu.domains.find(d=>d.id===id).weapon,'Energy Blast');
assert.equal(input.spatialActionSpace.authority.stateHash,menu.stateHash);
assert.equal(choice.authority.legalSpaceHash,menu.legalSpaceHash);
assert.equal(choice.authority.spatialActionSpaceHash,menu.actionSpaceHash);
const scope = {...input.spatialActionSpace.authority,legalSpaceHash:menu.legalSpaceHash,
  spatialObservationHash:menu.observationHash};
const verifiedInput = {...input,verifyFollowUpMenu:true,spatialActionSpace:{
  ...input.spatialActionSpace,authority:scope,actionSpaceHash:menu.actionSpaceHash}};
const raw = Object.values(choice.attempts).flatMap(a=>a.safeOutput?.providerTurn?.toolCalls||[])
  .filter(tool=>['submit_decision','submit_planning'].includes(tool.name));
assert.deepEqual(raw.map(t=>t.name),['submit_planning','submit_decision']);
for (const tool of raw) {
  const recorded = tool.arguments.lifecycleAssessment;
  const legacy = assess(recorded,input,id);
  assert.equal(legacy.successorEvidenceRef,recorded.successorEvidenceRef);
  assert.equal(legacy.immediateFollowUpMenuChecks,undefined);
  const actual = assess(recorded,verifiedInput,id);
  assert.equal(actual.successorEvidenceRef,null);
  assert.deepEqual(actual.plannedFollowUpActions,recorded.plannedFollowUpActions);
  assert.equal(actual.immediateFollowUpMenuChecks[0].status,'not_checked');
  // Use the adjudicated successor as a controlled evidence input after play.
  const observed = await read('successor.public.json');
  const body = {candidateId:id,status:'exact',rulesAuthority:true,preStateHash:scope.stateHash,
    nextPhase:observed.phase,nextRound:observed.round,nextActiveSideKey:observed.side,
    controlledSeatNextFiniteActionTypes:observed.side===scope.seatKey?observed.candidates.map(c=>c.type):[],
    controlledSeatNextParameterizedActionTypes:observed.side===scope.seatKey?observed.domains.map(d=>d.type):[]};
  const successor = {...body,successorHash:hash(body)};
  const search = {stateHash:scope.stateHash,stateRevision:scope.stateRevision,legalSpaceHash:scope.legalSpaceHash,
    hypotheses:[{candidateId:id,successor}]};
  const check = (s,a=recorded)=>assess(a,{...verifiedInput,preexecutionSearch:{result:s}},id);
  const stage = tool.name==='submit_planning'?'planning':'action';
  const prompt = (nextSearch,visible) => buildPrompt(record,{...verifiedInput,preexecutionSearch:{result:nextSearch}},
    {...choice,verifyFollowUpMenu:true,showFollowUpMenuEvidence:visible},1,[],stage).artifact;
  const refs = a => a.agentLoop.tools.find(t=>t.function.name===tool.name).function.parameters
    .properties.lifecycleAssessment.properties.successorEvidenceRef;
  const exposed = a => a.nodes.find(n=>n.nodeId==='follow-up-menu-evidence')?.content;
  const historical = prompt(null,false);
  assert.equal(exposed(historical),undefined);
  assert.equal(refs(historical).enum,undefined);
  const missing = prompt(null,true);
  assert.equal(exposed(missing).unlistedCandidateStatus,'not_checked');
  assert.deepEqual(exposed(missing).checked,[]);
  assert.deepEqual(refs(missing).enum,['']);
  const available = prompt(search,true);
  assert.equal(exposed(available).checked[0].candidateId,id);
  assert.deepEqual(refs(available).enum,['',successor.successorHash]);
  assert.deepEqual(exposed(prompt({...search,stateRevision:-1},true)).checked,[]);
  const scoped = {...verifiedInput,scopedFollowUpForecast:true};
  const structuredPrompt = buildPrompt(record,scoped,{...choice,verifyFollowUpMenu:true,
    showFollowUpMenuEvidence:true,scopedFollowUpForecast:true},1,[],stage).artifact;
  const item = structuredPrompt.agentLoop.tools.find(t=>t.function.name===tool.name)
    .function.parameters.properties.lifecycleAssessment.properties.plannedFollowUpActions.items;
  assert.deepEqual(item.properties.basis.enum,['conditional_forecast']);
  assert.ok(item.required.includes('requiredFutureCondition'));
  assert.throws(()=>assess(recorded,scoped,id),{code:'DECISION_FOLLOW_UP_CONDITION_REQUIRED'});
  const conditioned = {...recorded,successorEvidenceRef:'',plannedFollowUpActions:recorded.plannedFollowUpActions.map(f=>({...f,
    basis:'conditional_forecast',requiredFutureCondition:'A future priority grants this seat a new action.'}))};
  assert.equal(assess(conditioned,scoped,id).immediateFollowUpMenuChecks[0].status,'not_checked');
  assert.equal(assess(conditioned,scoped,id).plannedFollowUpActions[0].basis,'conditional_forecast');
  assert.deepEqual(assess({...conditioned,plannedFollowUpActions:[]},scoped,id).plannedFollowUpActions,[]);
  assert.throws(()=>assess({...conditioned,successorEvidenceRef:'current-menu'},scoped,id),
    {code:'DECISION_FOLLOW_UP_RECEIPT_MISMATCH'});
  const claimed = {...recorded,plannedFollowUpActions:[{...recorded.plannedFollowUpActions[0],
    basis:'checked_immediate_action_type',requiredFutureCondition:''}]};
  assert.throws(()=>assess(claimed,scoped,id),{code:'DECISION_FOLLOW_UP_NOT_IN_CHECKED_MENU'});
  const scopedSearch = {...scoped,preexecutionSearch:{result:search}};
  assert.equal(assess({...conditioned,successorEvidenceRef:successor.successorHash},scopedSearch,id)
    .plannedFollowUpActions[0].basis,'conditional_forecast');
  const checked = check(search);
  assert.equal(checked.successorEvidenceRef,successor.successorHash);
  const legalTypes = [...body.controlledSeatNextFiniteActionTypes,...body.controlledSeatNextParameterizedActionTypes];
  const expected = observed.phase===recorded.plannedFollowUpActions[0].phase
    ? legalTypes.includes('ranged_attack')?'action_type_present':'action_type_absent' : 'not_checked';
  assert.equal(checked.immediateFollowUpMenuChecks[0].status,expected);
  if(legalTypes.length){
    const visible={phase:observed.phase,actionType:legalTypes[0],evidence:'actual successor'};
    const immediate = {...visible,basis:'checked_immediate_action_type',requiredFutureCondition:''};
    assert.throws(()=>assess({...recorded,successorEvidenceRef:'',plannedFollowUpActions:[immediate]},scopedSearch,id),
      {code:'DECISION_FOLLOW_UP_RECEIPT_MISMATCH'});
    assert.equal(assess({...recorded,successorEvidenceRef:successor.successorHash,plannedFollowUpActions:[immediate]},
      scopedSearch,id).plannedFollowUpActions[0].basis,'checked_immediate_action_type');
    assert.equal(check(search,{...recorded,plannedFollowUpActions:[visible]}).immediateFollowUpMenuChecks[0].status,'action_type_present');
  }
  for (const s of [{...search,stateHash:'stale'},{...search,stateRevision:-1},{...search,legalSpaceHash:'stale'},
    {...search,hypotheses:[{candidateId:'other',successor}]},
    {...search,hypotheses:[{candidateId:id,successor:{...successor,nextPhase:'edited'}}]}]) {
    assert.equal(check(s).successorEvidenceRef,null);
    assert.equal(check(s).immediateFollowUpMenuChecks[0].status,'not_checked');
  }
}
if (process.argv[3]) {
  const l = process.argv[3];
  const rawInput = JSON.parse(gunzipSync(await fs.readFile(path.join(l,'input.private.gz'))));
  const fixture = JSON.parse(await fs.readFile(path.join(l,'fixture.public.json'),'utf8'));
  const store = new DatabaseSync(path.join(l,'scoped_forecast','live-decisions.sqlite'),{readOnly:true});
  let retained;
  try { retained=decode(store.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json); }
  finally { store.close(); }
  const session = Object.values(retained.decisions).find(c=>c.authority.stateHash===fixture.stateHash);
  assert.ok(session.scopedFollowUpForecast);
  const actualReview=projectDecisionChangeReviewV1({input:rawInput,actions:session.actionIndex}).context;
  assert.deepEqual(actualReview.menu,{candidateCount:2,nonPassCandidateCount:1,deployUnitCount:0});
  const log = rawInput.roomProjection.state.log;
  const shot = log.find(e=>e?.action?.actionType==='roll_ranged_attack_hit_pool');
  assert.equal(shot.action.targetId,'alarak');
  assert.equal(shot.action.weaponName,'Energy Blast');
  const envelope = JSON.parse(gunzipSync(await fs.readFile(path.join(l,'branch-envelope.private.gz'))));
  const currentProjection = projectStarcraftTmgStateForViewerV3(envelope.state, 'player2');
  const nextInput = {...rawInput,roomProjection:{...rawInput.roomProjection,state:currentProjection}};
  const newShot = currentProjection.log.find(e=>e.id===shot.id);
  const event = newShot.events.find(e=>e.type==='ranged_precision_hit_pool_rolled');
  assert.deepEqual(publicRolledHitPoolV1(event),{type:'ranged_precision_hit_pool_rolled',
    hitRolls:[4,1,6,1,4],failedHitDieIndices:[1,3]});
  assert.deepEqual(projectStarcraftTmgViewerStateShapeV3({log:[newShot]}).log,[newShot]);
  assert.equal(publicRolledHitPoolV1({...event,type:'reaction_window_opened'}),null);
  for(const failures of [undefined,[1,1],[9],[-1]]){
    assert.equal(publicRolledHitPoolV1({...event,failedHitDieIndices:failures}).failedHitDieIndices,undefined);
  }
  assert.equal(publicRolledHitPoolV1({...event,hitRolls:[7]}),null);
  const injected = {log:[{events:[{...event,seed:'unpublished',futureRolls:[1,6]},
    {type:'pending_roll',hitRolls:[6]}]}]};
  const safe = projectStarcraftTmgViewerStateShapeV3(injected).log[0].events;
  assert.equal(safe[0].seed,undefined);
  assert.equal(safe[0].futureRolls,undefined);
  assert.equal(safe[1].hitRolls,undefined);

  for (const stage of ['planning','action']) {
    const assemble = (i,c) => buildPrompt(retained,i,c,1,[],stage).artifact;
    const room = artifact => artifact.nodes.find(n=>n.nodeId==='player-room-projection').content;
    assert.equal(room(assemble(rawInput,session)).recentPublicActions,undefined);
    const expose = {...session,includeRecentPublicActions:true};
    const recent = room(assemble(rawInput,expose)).recentPublicActions;
    const observed = recent.find(e=>e.logId===shot.id);
    assert.deepEqual(observed,{logId:shot.id,round:1,phase:'assault',actionType:shot.action.actionType,
      sideKey:'player1',pieceId:shot.action.pieceId,targetId:shot.action.targetId,weaponName:shot.action.weaponName});
    assert.equal(recent.at(-1).actionType,'pass_reaction_family_window');
    assert.ok(recent.length<=6);
    const latest = {...expose,includePublicHitResults:true};
    const hits = input => room(assemble(input,latest)).recentPublicActions.find(a=>a.logId===shot.id).rolledHitPools;
    assert.deepEqual(hits(nextInput),[{faces:[4,1,6,1,4],hitsBeforeConversions:3}]);
    assert.equal(hits(rawInput),undefined);
    const splitShot = {...newShot,events:[{...event,type:'melee_hit_pool_rolled',targetId:'second-target',hitRolls:[5],failedHitDieIndices:[]}]};
    const splitInput = {...nextInput,roomProjection:{...nextInput.roomProjection,state:{...currentProjection,log:[splitShot]}}};
    assert.deepEqual(hits(splitInput),[{faces:[5],hitsBeforeConversions:1,targetId:'second-target'}]);
    const allFailed = {...newShot,events:[{...event,hitRolls:[1],failedHitDieIndices:[0]}]};
    const noVerdict = {...newShot,events:[{type:event.type,hitRolls:[1]}]};
    for (const [row,expected] of [[allFailed,0],[noVerdict,null]]) {
      const alternate={...nextInput,roomProjection:{...nextInput.roomProjection,state:{...currentProjection,log:[row]}}};
      assert.equal(hits(alternate)[0].hitsBeforeConversions,expected);
    }
    assert.equal(room(assemble(nextInput,expose)).recentPublicActions.find(a=>a.logId===shot.id).rolledHitPools,undefined);
    const noHistory = {...rawInput,roomProjection:{...rawInput.roomProjection,state:{...rawInput.roomProjection.state,log:[]}}};
    assert.deepEqual(room(assemble(noHistory,expose)).recentPublicActions,[]);
  }
}
console.log(JSON.stringify({ok:true,realPlannerAndActionChecked:true,originalReplyPreserved:true,
  publicActionHistoryChecked:!!process.argv[3],
  successorMenuAndStaleBindingsChecked:true,additionalProviderCalls:0}));
