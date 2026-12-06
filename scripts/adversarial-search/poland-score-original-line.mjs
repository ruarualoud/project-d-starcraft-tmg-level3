import {occupiedFormationRequests,nextOccupiedFormationLine} from './poland-occupied-formation-evidence.mjs';
import {atomicWrite} from '../lib/development-context.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {endingEntries,endingMenu,endingOptions,finitePreviewFailure} from './poland-ending-menu.mjs';
import {saveDecisionSpace} from './poland-decision-space.mjs';
import {saveOriginalMenu} from './poland-original-menu-proof.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {createEquippedReplayReader,verifiedEquippedStep} from './poland-equipped-history.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {select} from './poland-policy.mjs';
import {choiceParentReceipts,originalChoiceRequest,originalChoiceStatus,saveOriginalChoice} from './poland-original-choice-requests.mjs';
import {indexedOriginalRound,indexedOriginalReceipt,originalGraph} from './poland-original-graph-replay.mjs';
import {scoringRuns} from './poland-search-score-counterplay.mjs';
import {commitOriginalSample,applyOriginalPreview} from './poland-original-transition.mjs';
import {directOriginalPosition,restoreOriginalReply} from './poland-original-reply-replay.mjs';
import {formationReplyPrefix,openingReplyInput,signedEdge} from './poland-original-opening-replies.mjs';
import {requestReplyPairBudget,nextRequestedReplyBudget,originalLineIdle,originalReplyProgress,originalReplyRequest} from './poland-opening-reply-requests.mjs';
import {repairLineCheckpoint} from './poland-repair-line-checkpoint.mjs';
import {rollKernel} from './poland-regress.mjs';
import {scenarioRequest,scenarioWindowPassed,excludedScenarioSuffix,scenarioProbe} from './poland-terminal-scenarios.mjs';
import {terminalOutcome} from './poland-terminal-outcome.mjs';
import {readVerifiedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';

const match=new URL('../../build/fixed-match-budget-v2/equipped-match/',import.meta.url);
const decisionSpaces=fileURLToPath(new URL('../deployment-to-outcome/',match));
const read=url=>JSON.parse(fs.readFileSync(url));
function move(r){
  return {rev:r.postStateRevision,side:r.applyingSeatKey,type:r.action.actionType,actor:r.action.pieceId??null,
    round:r.preGameClock.round,phase:r.preGameClock.phase,events:r.events,rolls:r.chanceReveal?.reveals?.map(x=>x.outcome)??[]};
}
function verify(receipt,previous,s,plan){
  const {journalHash,refereeSignature,audit,...body}=receipt;
  assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(body.matchBindingHash,plan.binding);assert.equal(body.previousJournalHash,previous.journal);
  assert.equal(body.preStateHash,previous.state);assert.equal(body.preStateRevision,previous.revision);
  assert.equal(body.postStateRevision,previous.revision+1);assert.equal(body.postGameClock.transition,body.postStateRevision);
  assert.equal(hash(body.proposal),body.proposalHash);assert(!body.manualAdjudication);
  if(body.preStateRevision===s.revision)assert.equal(body.action.pieceId,s.unit);
  return {journal:journalHash,state:body.postStateHash,revision:body.postStateRevision};
}
export function scoreProbeEvidence(row,changes){
  if(!['score_marker_move','score_probe_pass'].includes(row.decision))return null;
  const r=row.receipt,p=row.probe;
  assert.equal(p.round,2);assert.equal(r.preGameClock.round,p.round);
  assert(changes.length);assert.deepEqual(p.objective,changes);
  const action={hand:r.postStateRevision,side:r.applyingSeatKey,kind:r.action.actionType,journal:r.journalHash};
  if(row.decision==='score_probe_pass'){
    assert.equal(action.kind,'pass');assert.equal(r.proposal.kind,'finite');return action;
  }
  assert(['move','run'].includes(action.kind));assert(changes.some(c=>c.marker===p.marker));
  assert.equal(r.action.pieceId,p.unit);assert.deepEqual(r.proposal.parameters.path.at(-1),p.point);
  assert(Number.isSafeInteger(p.ordinal)&&p.ordinal>=0&&p.ordinal<8&&Number.isSafeInteger(p.candidates)&&p.ordinal<p.candidates);
  return {...action,unit:p.unit,marker:p.marker,point:[p.point.xMilliInches/1000,p.point.yMilliInches/1000]};
}
export function scoreOriginalEvidence(plan,s,c){
  const dir=new URL('original-score-lines/'+c.task+'/',match),file=new URL('status.public.json',dir);
  if(!fs.existsSync(file))return null;
  const status=read(file);
  assert.equal(status.binding,plan.binding);assert.equal(status.source,s.state);assert.equal(status.sourceJournal,s.journal);
  assert.equal(status.task,c.task);assert.equal(status.candidate,c.alternative.receipt);assert.equal(status.scoreJournal,plan.scoreJournal);
  assert.deepEqual(status.requiredControlChanges,c.requiredControlChanges);assert.deepEqual(status.conditionalScore,c.scoreIf);
  const probeActions=[];let clock;
  let head={journal:s.journal,state:s.state,revision:s.revision},control=null,scored=null,terminalEvent=null;
  for(const item of status.steps){
    assert.equal(item.revision,head.revision+1);const row=read(new URL(item.revision+'.json',dir)),r=row.receipt;
    assert.equal(item.decision,row.decision);clock=r.postGameClock;
    const probe=scoreProbeEvidence(row,c.requiredControlChanges);if(probe)probeActions.push(probe);
    if(item.revision===s.actionRevision)assert.equal(r.journalHash,c.alternative.receipt);
    head=verify(r,head,s,plan);assert.equal(head.journal,item.journal);assert.equal(head.state,item.state);
    terminalEvent??=r.events.find(e=>e.type==='mission_end_game_checked'&&e.terminal===true);
    for(const e of r.events.filter(e=>e.round===plan.round)){
      if(e.type==='mission_marker_control_determined')control=e;
      if(e.type==='mission_victory_points_scored'){assert(!scored);scored={journal:r.journalHash,event:e};}
    }
  }
  assert.equal(status.revision,head.revision);assert.equal(status.journal,head.journal);assert.equal(status.state,head.state);
  assert.equal(Boolean(scored),['score_pending_ruling','scored'].includes(status.status));
  if(plan.terminalScoreGoal&&scored&&status.status==='scored')assert(status.terminal);
  const winner=terminalEvent?terminalOutcome({terminal:status.terminal,winner:status.winner,scores:status.scores},[terminalEvent]):null;
  if(terminalEvent)assert(status.terminal);
  const observedStatus=status.terminal&&(!terminalEvent||winner==='unknown')?'terminal_pending_ruling':scored?status.status:terminalEvent?'earlier_terminal':'open';
  const evidence={revision:head.revision,journal:head.journal,steps:status.steps.length,status:observedStatus,
    ...(clock?{round:clock.round,phase:clock.phase}:{}),probeActions,
    ...(terminalEvent?{terminalReceipt:head.journal,terminalReason:terminalEvent.reason,winner}:{}),
    file:'original-score-lines/'+c.task+'/status.public.json',met:null,trainingTruth:false};
  if(!scored)return evidence;
  const reg=read(new URL('regression-round-'+plan.round+'.public.json',match));
  assert.equal(reg.binding,plan.binding);
  function baselineFor(id){
    const original=reg.witness.find(w=>w.journal===id);assert(original);
    const r=read(new URL('steps/'+original.revision+'.json',match)).receipt;
    const {journalHash,refereeSignature,audit,...body}=r;
    assert.equal(journalHash,id);assert.equal(body.matchBindingHash,plan.binding);assert.equal(body.postStateRevision,original.revision);
    assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
    return r;
  }
  const baseScore=baselineFor(plan.scoreJournal),result=baseScore.events.find(e=>e.type==='mission_victory_points_scored'&&e.round===plan.round);
  assert.deepEqual(result.resultingScores,plan.observedScores);
  const baselineScore={hand:baseScore.postStateRevision,journal:baseScore.journalHash,scores:result.resultingScores};
  const baseControl=new Map(baselineFor(plan.controlJournal).events.find(e=>e.type==='mission_marker_control_determined'&&e.round===plan.round).markerResults.map(m=>[m.markerNumber,m.nextControlSideKey]));
  const expected=new Map(baseControl);
  for(const change of c.requiredControlChanges){assert.equal(expected.get(change.marker),change.from);expected.set(change.marker,change.to);}
  assert(control);assert.equal(new Set(control.markerResults.map(m=>m.markerNumber)).size,expected.size);
  assert(control.markerResults.every(m=>expected.has(m.markerNumber)));
  const markerComparison=control.markerResults.map(m=>({marker:m.markerNumber,baseline:baseControl.get(m.markerNumber),
    expected:expected.get(m.markerNumber),actual:m.nextControlSideKey}));
  const achieved=control.markerResults.every(m=>expected.has(m.markerNumber)&&expected.get(m.markerNumber)===m.nextControlSideKey);
  const e=scored.event;
  const fixed=['player1','player2'].every(side=>e.breakdowns[side].destroyedEnemySupplyVp===plan.fixedDestroyedSupplyVp[side]&&
    e.resultingScores[side]-e.breakdowns[side].roundVp===plan.fixedPriorScores[side]);
  const met=achieved&&fixed;if(met)assert.deepEqual(e.resultingScores,c.scoreIf);
  const scoreDelta=Object.fromEntries(['player1','player2'].map(side=>[side,e.resultingScores[side]-baselineScore.scores[side]]));
  return {...evidence,met,markerComparison,baselineScore,scoreDelta,controlMatched:achieved,fixedScoresMatched:fixed,scores:e.resultingScores,scoreReceipt:scored.journal};
}
function deploymentInput(hand){
  const plan=read(new URL('score-tasks-round-2.public.json',match)),s=plan.deploymentSources.find(v=>v.actionRevision===hand);
  assert(s);const first=s===plan.deploymentSources[0];
  const evidence=read(new URL(first?'score-opening-comparison.public.json':
    'score-deployment-'+hash([plan.binding,plan.scoreJournal,s.journal])+'.public.json',match));
  const task=evidence.task;
  assert(/^[a-f0-9]{64}$/.test(task));assert.equal(evidence.scoreJournal??evidence.score,plan.scoreJournal);
  assert.equal(evidence.sourceJournal??evidence.source,s.journal);
  if(!first)assert.equal(evidence.status,'signed_and_queued');
  const seed=first?evidence.alternative.receipts:[evidence.receipt];
  assert.notEqual(hash(seed[0].action),s.recordedAction);
  assert.equal(seed[0].action.actionType,'deploy');assert.equal(seed[0].applyingSeatKey,s.side);
  const pattern=first?plan.goals[s.side].patterns.find(p=>hash(p.changes)===hash(evidence.requiredControlChanges)&&hash(p.scores)===hash(evidence.scoreIf)):
    plan.goals[s.side].patterns.find(p=>hash(p)===evidence.pattern);
  assert(pattern);assert.equal(task,hash([plan.binding,plan.scoreJournal,s.journal,pattern,evidence.marker,seed[0].proposalHash]));
  return {s,plan,seed,pattern,task,deployment:true};
}
function movementInput(task){
  assert(/^[a-f0-9]{64}$/.test(task));
  const trial=read(new URL('score-trial-'+task+'.public.json',match));
  assert.equal(trial.task,task);assert.equal(trial.status,'signed_and_queued');
  const plan=read(new URL('score-tasks-round-'+trial.goalRound+'.public.json',match));
  assert.equal(plan.goalJournal,trial.goalJournal);assert.equal(trial.scoreJournal,plan.scoreJournal);assert.equal(plan.binding,trial.binding);
  const t=plan.tasks.find(row=>row.id===task);assert(t);
  const src=plan.sources.find(row=>row.revision===t.sourceRevision&&row.unit===t.unit);
  assert(src&&src.round===plan.round-1);assert.equal(src.journal,trial.sourceJournal);assert.equal(src.state,trial.source);
  const pattern=plan.goals[t.target].patterns[t.pattern];
  assert.equal(hash([plan.binding,plan.goalJournal,plan.scoreJournal,t.target,pattern,t.change,src.journal,src.unit]),task);
  assert.deepEqual(trial.requiredControlChanges,pattern.changes);assert.deepEqual(trial.conditionalScores,pattern.scores);
  const r=trial.receipt;assert.equal(r.applyingSeatKey,src.side);assert.equal(r.action.pieceId,src.unit);assert(['move','run'].includes(r.action.actionType));
  assert.equal(r.previousJournalHash,src.journal);assert.equal(r.preStateHash,src.state);assert.equal(r.postStateHash,trial.replayedState);
  assert.notEqual(hash(r.action),src.recordedAction);
  return {s:{...src,actionRevision:src.revision+1},plan,seed:[r],pattern,task};
}
function replyInput(task){
  const data=originalReplyRequest(task),first=data.seed[0];
  return {task,sourceReply:data.reply,seed:data.seed,s:{unit:first.action.pieceId,revision:first.preStateRevision,actionRevision:first.postStateRevision,
    state:first.preStateHash,journal:first.previousJournalHash},plan:{binding:data.binding,round:5,terminalScoreGoal:true}};
}
function choiceInput(task,scenario){
  const source=scenario?{root:scenario.root,rootRevision:originalGraph().rows.get(scenario.root).revision,
    receipt:indexedOriginalReceipt(scenario.root,scenario.seed)}:originalChoiceRequest(task);
  const {root,rootRevision,receipt:r}=source,parents=choiceParentReceipts(source);
  if(scenario){assert.equal(r.matchBindingHash,scenario.binding);assert.equal(r.postStateRevision,scenario.hand);}
  return {task,scenario,parents,sourceChoice:r.journalHash,graphRoot:root,rootRevision,seed:[r],s:{unit:r.action.pieceId,
    revision:r.preStateRevision,actionRevision:r.postStateRevision,state:r.preStateHash,journal:r.previousJournalHash},
    plan:{binding:r.matchBindingHash,round:5,terminalScoreGoal:true}};
}
function scoreProbe(input,env,d,study,steps){
  const round=env.state.round;
  if(input.plan.round!==2||round!==2||input.seed[0].action.actionType!=='deploy'||!input.pattern?.changes.length)return null;
  const pass=d.space.finiteActions.find(f=>f.action.actionType==='pass');
  if(!pass)return null;
  const actor=d.side,markers=input.pattern.changes.map(c=>({number:c.marker}));
  // Each player may make one directed move in this witness. Other replies stay open in the adversarial graph.
  if(!steps.some(s=>s.decision==='score_marker_move'&&s.side===actor)){
    const plans=scoringRuns(env.state,d.space,{markers});
    for(const [i,q] of plans.slice(0,8).entries()){
      const v=study.engine.preview({envelope:env,seatAuthority:study.auth[actor],proposal:q.proposal,
        expectedStateHash:env.stateHash,expectedStateRevision:env.stateRevision,expectedMatchBindingHash:input.plan.binding,expectedLegalSpaceHash:d.space.legalSpaceHash});
      if(!v.ok){
        assert(['PARAMETER_INVALID','PARAMETER_DOMAIN_VIOLATION','PROPOSAL_INVALID'].includes(v.error?.code??v.reason),JSON.stringify(v.error));continue;
      }
      assert.equal(v.preview.core.proposalHash,q.id);assert(!v.preview.core.result.chancePending);
      return {proposal:q.proposal,preview:v.preview,decision:'score_marker_move',
        probe:{round,marker:q.marker,unit:q.unit,point:q.point,ordinal:i,candidates:plans.length,objective:input.pattern.changes}};
    }
  }
  return {proposal:{kind:'finite',actionKey:pass.actionKey},decision:'score_probe_pass',probe:{round,objective:input.pattern.changes}};
}

async function run(input,budget,rooms={},through=Infinity){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');assert(Number.isSafeInteger(budget)&&budget>0);
  const {s,plan,seed,pattern,task}=input,hand=s.actionRevision;
  const initial={journal:s.journal,state:s.state,revision:s.revision};
  const dir=new URL('original-score-lines/'+task+'/',match);
  fs.mkdirSync(dir,{recursive:true});
  const lock=new DatabaseSync(fileURLToPath(new URL('writer.sqlite',dir)));
  try{
    try{lock.exec('BEGIN IMMEDIATE');}
    catch(e){if((e.errcode&255)!==5)throw e;console.log('Original-clock line already running',task);return;}
    const room=rooms.native??=restoreEquippedPolandRoom().room,cold=rooms.cold??=restoreEquippedPolandRoom({reuse:false}).room;
    const source=input.sourceChoice?directOriginalPosition(input.graphRoot,s.journal,room)??restoreOriginalReply({branch:{job:input.scenario?input.graphRoot:input.task,leaf:input.sourceChoice,
      step:s.revision-input.rootRevision}},room):createEquippedReplayReader(room).at(s.revision);
    assert.equal(source.stateHash,s.state);assert.equal(source.journalHeadHash,s.journal);assert.equal(source.matchBindingHash,plan.binding);
    const study=studyFor(source,{},room);
    let prior=initial,goal=null,control=null,last=null;
    const trace=[],steps=[];let refusal=null;
    // The policy consults earlier actions of the current round only.
    for(let revision=input.sourceChoice?input.rootRevision:s.revision;revision>0;revision--){
      const row=verifiedEquippedStep(revision).public;
      if(row.round!==source.state.round)break;
      trace.push(row);
    }
    trace.reverse();
    if(input.sourceChoice){
      const parents=input.parents??[],round=source.state.round;
      trace.push(...indexedOriginalRound(input.graphRoot,parents[0]?.previousJournalHash??s.journal,round).map(move));
      trace.push(...parents.filter(r=>r.preGameClock.round===round).map(move));
    }
    const checkpoint=n=>new URL(n+'.deflate',dir),stepFile=n=>new URL(n+'.json',dir);
    function remember(row){
      const r=row.receipt;
      prior=verify(r,prior,s,plan);last=r;
      const packet=rollKernel(r);
      const scored=r.events.find(e=>e.type==='mission_victory_points_scored'&&e.round===plan.round);
      const checkedControl=r.events.find(e=>e.type==='mission_marker_control_determined'&&e.round===plan.round);
      if(checkedControl)control={journal:r.journalHash,event:checkedControl};
      if(scored)goal={journal:r.journalHash,revision:r.postStateRevision,scores:scored.resultingScores,control,scoreEvent:scored};
      steps.push({revision:r.postStateRevision,journal:r.journalHash,state:r.postStateHash,side:r.applyingSeatKey,kind:r.action.actionType,
        reference:row.reference??null,decision:row.decision,observedMass:packet.outcomes.length?[packet.outcomes[0].weight,packet.total]:null});
      trace.push(move(r));
    }
    while(fs.existsSync(stepFile(prior.revision+1))){
      const row=read(stepFile(prior.revision+1)),index=steps.length;
      if(index<seed.length)assert.equal(row.receipt.journalHash,seed[index].journalHash);
      remember(row);
    }
    assert(!fs.readdirSync(dir).some(name=>/^[1-9]\d*\.json$/.test(name)&&Number(name.slice(0,-5))>prior.revision),
      'Missing signed action within an existing original-clock line; recover its receipt before continuing');
    // These requested reply prefixes have already been replayed. Restore their signed terminal-position checkpoint when available.
    if(input.sourceReply&&steps.length<seed.length){
      const end=seed.at(-1);
      const file=new URL('original-opening-reply-positions/'+end.journalHash+'.deflate',match);
      const tip=readVerifiedPosition(cold.engine,source,end,file);
      if(tip){
        for(const r of seed.slice(steps.length)){
          const row={receipt:r,decision:'verified_seed',reference:null};
          remember(row);await atomicWrite(fileURLToPath(stepFile(r.postStateRevision)),JSON.stringify(row));
        }
        saveVerifiedPosition(cold.engine,tip,checkpoint(tip.stateRevision));
      }
    }
    let env=source;
    if(last){
      try{env=readVerifiedPosition(cold.engine,source,last,checkpoint(prior.revision));}
      catch(error){
        if(!['Z_DATA_ERROR','Z_BUF_ERROR','ERR_ASSERTION'].includes(error.code)&&!(error instanceof SyntaxError))throw error;
        await repairLineCheckpoint(task,prior.revision,cold,source);
        env=readVerifiedPosition(cold.engine,source,last,checkpoint(prior.revision));
      }
    }
    if(!env){
      await repairLineCheckpoint(task,prior.revision,cold,source);
      env=readVerifiedPosition(cold.engine,source,last,checkpoint(prior.revision));assert(env);
    }
    async function publish(){
      const status={task,...(input.scenario?{scenarioGoal:input.scenario.goal,expired:scenarioWindowPassed(input.scenario,env)}:{}),binding:plan.binding,sourceJournal:s.journal,source:s.state,unit:s.unit,sourceAction:seed[0].action.actionType,actionRevision:hand,goalRound:plan.round,
        ...(seed[0].action.actionType==='deploy'?{deploymentHand:hand}:{}),
        candidate:seed[0].journalHash,...(input.sourceChoice?{aim:'terminal',sourceChoice:input.sourceChoice,graphRoot:input.graphRoot}:input.sourceReply?{aim:'terminal',sourceReply:input.sourceReply}:
          {scoreJournal:plan.scoreJournal,requiredControlChanges:pattern.changes,conditionalScore:pattern.scores}),
        revision:env.stateRevision,journal:env.journalHeadHash,state:env.stateHash,round:env.state.round,phase:env.state.phase,scores:env.state.scores,
        ...(refusal?{refereeRefusal:refusal}:{}),status:refusal?'referee_rejected':goal?(plan.terminalScoreGoal&&!env.state.gameOver?'score_pending_ruling':'scored'):env.state.gameOver?'earlier_terminal':'open',goal,terminal:!!env.state.gameOver,
        winner:env.state.gameOver?env.state.winner:null,reason:env.state.terminalReason??null,steps,optimalPlayProved:false,trainingTruth:false};
      await atomicWrite(fileURLToPath(new URL('status.public.json',dir)),JSON.stringify(status));return status;
    }
    if(input.sourceReply&&last)await publish();
    const start=steps.length;
    for(let n=0;n<budget&&env.stateRevision<through&&(!goal||plan.terminalScoreGoal)&&!env.state.gameOver&&!scenarioWindowPassed(input.scenario,env)&&!excludedScenarioSuffix(input.scenario,env);n++){
      const index=steps.length,ref=verifiedEquippedStep(env.stateRevision+1)?.receipt;
      let row,decisionAtSource;
      if(index<seed.length)row={receipt:seed[index],decision:'verified_seed',reference:index===0?null:ref?.journalHash??null};
      else{
        const d=study.menu(env);decisionAtSource=d;
        if(input.sourceChoice||input.sourceReply)await saveDecisionSpace(decisionSpaces,env,d);
        const offered=ref?.proposal.kind==='finite'?d.space.finiteActions.some(a=>a.actionKey===ref.proposal.actionKey):
          ref&&d.space.parameterDomains.some(a=>a.domainId===ref.proposal.domainId);
        const probe=scenarioProbe(input.scenario,env,d,study)??scoreProbe(input,env,d,study,steps);
        let p=probe?.proposal,preview=probe?.preview,decision=probe?.decision??'native_policy_sample';
        if(!p&&ref?.applyingSeatKey===d.side&&offered){
          const v=study.engine.preview({envelope:env,seatAuthority:study.auth[d.side],proposal:ref.proposal,expectedStateHash:env.stateHash,
            expectedStateRevision:env.stateRevision,expectedMatchBindingHash:plan.binding,expectedLegalSpaceHash:d.space.legalSpaceHash});
          if(v.ok&&v.preview.core.action.actionType===ref.action.actionType&&v.preview.core.action.pieceId===ref.action.pieceId){
            p=v.preview.core.proposal;preview=v.preview;assert.equal(hash(p),ref.proposalHash);decision='same_recorded_proposal';
          }
        }
        p??=select(study,env,d,trace);
        const accept=(candidate,ready)=>{
          const action=hash(candidate);
          if(ref?.previousJournalHash===env.journalHeadHash&&ref.proposalHash===action)return ref;
          const id=input.sourceChoice?'ending-tree-'+hash([env.journalHeadHash,action]):
            'original-score-'+(seed[0].action.actionType==='deploy'&&!input.sourceReply?task+'-':'')+env.journalHeadHash+'-'+action;
          if(input.sourceChoice){
            if(ready)return commitOriginalSample(study,env,d,candidate,id,ready);
            const native=room.menu(env);assert.equal(native.side,d.side);
            return commitOriginalSample(room,env,native,candidate,id);
          }
          if(input.sourceReply)return commitOriginalSample(study,env,d,candidate,id,ready);
          return (ready?applyOriginalPreview(study,env,d,candidate,id,ready):study.commit(env,d,candidate,id)).receipt;
        };
        let r;
        try{r=accept(p,preview);}
        catch(error){
          if(!(input.sourceChoice||input.sourceReply)||!last||preview)throw error;
          const checked=finitePreviewFailure(study,env,d.side,p);
          if(!checked)throw error;
          if(checked.alternative){
            if(hash(checked.alternative)===hash(p))throw error;
            r=accept(checked.alternative,checked.preview);decision='native_finite_alternative';
          }else{
            const restored=readVerifiedPosition(cold.engine,source,last,checkpoint(prior.revision));assert(restored);
            const repeated=finitePreviewFailure(studyFor(restored,{},cold),restored,d.side,p);
            assert.deepEqual(repeated,checked,'Independent referee did not reproduce the same finite menu and failures');
            const record={...checked,task,independentReplay:true},file='referee-refusal-'+checked.journal+'.json';
            await atomicWrite(fileURLToPath(new URL(file,dir)),JSON.stringify(record));
            refusal={file,digest:hash(record)};console.log('Original referee rejected every offered input at',env.stateRevision+1,
              checked.failures.map(f=>f.detail));break;
          }
        }
        row={receipt:r,decision,reference:decision==='same_recorded_proposal'?ref.journalHash:null,...(probe?{probe:probe.probe}:{})};
      }
      const r=row.receipt,next=cold.engine.replay({initialEnvelope:env,journal:[r]});
      assert(next.ok,JSON.stringify(next.error));assert.equal(next.appliedCount,1);
      assert.equal(next.envelope.stateHash,r.postStateHash);assert.equal(next.envelope.journalHeadHash,r.journalHash);
      const before=env;
      remember(row);env=next.envelope;
      await atomicWrite(fileURLToPath(stepFile(env.stateRevision)),JSON.stringify(row));saveVerifiedPosition(cold.engine,env,checkpoint(env.stateRevision));await publish();
      const space=decisionAtSource?.space;
      // A finish-activation parameter domain with exactly one certified instantiation can also be compulsory.
      const forced=space&&space.finiteActions.length+space.parameterDomains.length===1&&
        (space.parameterDomains.length===0||endingOptions(endingEntries(space))?.length===1);
      if(forced||before.state.round===5&&['determine_current_product_mission_marker_control','score_mission','check_mission_end_game'].includes(r.action.actionType)){
        const decision=decisionAtSource??study.menu(before);
        await saveOriginalMenu(endingMenu(study,before,decision),r);
      }
      console.log('original clock',hand,env.stateRevision,r.action.actionType,env.journalHeadHash);
    }
    await publish();
    if(input.deployment&&goal&&!env.state.gameOver)registerDeploymentEnding(input);
    return steps.length-start;
  }finally{lock.close();}
}
function registerDeploymentEnding(input){
  const {s,plan,task,seed,pattern}=input;
  const graph=originalGraph();
  assert(graph);assert.equal(graph.data.binding,plan.binding);
  const line=scoreOriginalEvidence(plan,s,{task,alternative:{receipt:seed[0].journalHash},
    requiredControlChanges:pattern.changes,scoreIf:pattern.scores});
  if(line?.status!=='scored'||line.terminalReceipt)return;
  // The score line is independently replayed per hand, even when its tail is newer than the published graph.
  const dir=new URL('original-score-lines/'+task+'/',match);
  const receiptAt=n=>read(new URL(n+'.json',dir)).receipt;
  const r=receiptAt(line.revision);
  assert.equal(r.journalHash,line.scoreReceipt);assert.equal(line.journal,r.journalHash);
  assert.equal(r.action.actionType,'score_mission');
  const score=r.events.find(e=>e.type==='mission_victory_points_scored'&&e.round===plan.round);
  assert.deepEqual(score.resultingScores,line.scores);
  const parents=choiceParentReceipts({root:graph.data.root,deploymentScoreLine:task,receipt:r});
  const next=saveOriginalChoice(graph,r,null,parents,task);
  console.log('signed deployment score to terminal',s.actionRevision,r.postStateRevision,next.task,next.status);
}
function registerScoredDeployments(){
  const report=read(new URL('fixed-pair-progress.public.json',match)),round=report.reverse.find(r=>r.goalRound===2);
  for(const c of round.deploymentComparisons){
    const file=new URL('original-score-lines/'+c.task+'/status.public.json',match);
    if(!fs.existsSync(file)||read(file).status!=='scored')continue;
    const input=deploymentInput(c.revision);
    assert.equal(input.task,c.task);assert.equal(input.plan.binding,report.binding);assert.equal(input.plan.goalJournal,round.goalJournal);
    registerDeploymentEnding(input);
  }
}
async function advanceFormationReplies(ids,budget){
  const requests=ids.map(originalReplyRequest),[left,right]=requests;
  const [a,b]=requests.map(r=>formationReplyPrefix(r.seed.slice(0,-1)));
  assert(a&&b);assert.equal(a.path,b.path);assert.notEqual(a.shape,b.shape);
  assert.equal(left.root,right.root);assert.equal(left.binding,right.binding);
  assert.equal(openingReplyInput(left.seed.at(-1)),openingReplyInput(right.seed.at(-1)));
  return advancePair(requests,budget,r=>originalReplyProgress(r.task,r),replyInput);
}
async function advanceMatchedCoordinateReplies(ids,budget){
  const requests=ids.map(originalChoiceRequest);
  const [left,right]=requests.map(q=>{
    const r=q.receipt,parents=choiceParentReceipts(q);
    const prior=child=>parents.find(p=>p.journalHash===child.previousJournalHash)??indexedOriginalReceipt(q.root,child.previousJournalHash);
    const finish=prior(r);assert(finish);signedEdge(r,finish);
    assert.equal(finish.action.actionType,'finish_activation');assert.notEqual(r.applyingSeatKey,finish.applyingSeatKey);
    const scan=prior(finish);assert(scan);signedEdge(finish,scan);
    assert.equal(scan.action.actionType,'resolve_battlefield_asset_ability');
    assert(scan.events.some(e=>e.type==='battlefield_asset_created'&&e.assetKind==='detection_aura'));
    const {coordinate,...parameters}=scan.proposal.parameters;assert(coordinate);
    return {scan,coordinate,parameters,finish:openingReplyInput(finish),answer:openingReplyInput(r)};
  });
  assert.equal(requests[0].root,requests[1].root);assert.equal(left.scan.matchBindingHash,right.scan.matchBindingHash);
  assert.equal(left.scan.previousJournalHash,right.scan.previousJournalHash);assert.equal(left.scan.preStateHash,right.scan.preStateHash);
  assert.equal(left.scan.legalSpaceHash,right.scan.legalSpaceHash);assert.equal(left.scan.proposal.domainId,right.scan.proposal.domainId);
  assert.deepEqual(left.parameters,right.parameters);assert.notDeepEqual(left.coordinate,right.coordinate);
  assert.equal(left.finish,right.finish);assert.equal(left.answer,right.answer);
  return advancePair(requests,budget,originalChoiceStatus,choiceInput);
}
async function advanceEntryReactions(ids,budget){
  const [placement,reference,key]=ids;
  const graph=originalGraph(),{compareOpeningReactions}=await import('./poland-search-opening-reactions.mjs');
  const pair=compareOpeningReactions(graph.data.root,placement,reference);
  const match=pair?.choices.find(c=>c.key===key);assert(match,'Expected the same signed opponent input at both deployments');
  const requests=[match.selected,match.reference].map(branch=>{
    assert(branch.line?.task&&!branch.refusal,'Expected a registered, executable continuation');
    const q=originalChoiceRequest(branch.line.task);
    assert.equal(q.root,graph.data.root);assert.equal(q.receipt.journalHash,branch.journal);
    assert.equal(q.receipt.proposalHash,branch.action);return q;
  });
  return advancePair(requests,budget,originalChoiceStatus,choiceInput,true);
}
async function advanceSamePositionChoices(ids,budget){
  const requests=ids.map(id=>originalChoiceRequest(id));
  const [a,b]=requests.map(q=>q.receipt);
  assert.equal(requests[0].root,requests[1].root);assert.equal(a.matchBindingHash,b.matchBindingHash);
  assert.equal(a.previousJournalHash,b.previousJournalHash);assert.equal(a.preStateHash,b.preStateHash);
  assert.equal(a.preStateRevision,b.preStateRevision);assert.equal(a.applyingSeatKey,b.applyingSeatKey);
  assert.equal(a.legalSpaceHash,b.legalSpaceHash);assert.notEqual(a.proposalHash,b.proposalHash);
  return advancePair(requests,budget,originalChoiceStatus,choiceInput);
}
async function advancePair(requests,budget,progressFor,inputFor,startTogether=false){
  const rooms={},unavailable=new Set();
  while(budget>0){
    const ready=requests.filter(r=>!unavailable.has(r.task)).map(r=>({r,p:progressFor(r)}))
      .filter(({p})=>['queued','waiting_for_budget'].includes(p.status)&&!(p.recovery?.latestReceipt>p.recovery?.verifiedThrough));
    const hand=({r,p})=>p.revision??(r.receipt??r.seed.at(-1)).postStateRevision;
    ready.sort((a,b)=>hand(a)-hand(b)||a.r.task.localeCompare(b.r.task));
    if(!ready.length)break;
    const batch=startTogether&&ready.some(({p})=>p.status==='queued')?2:8;
    // First catch the other line, then split the remaining native steps between both.
    const gap=ready.length>1?hand(ready[1])-hand(ready[0]):budget;
    const share=Math.min(budget,Math.ceil((budget+gap)/2));
    const {r}=ready[0],used=await run(inputFor(r.task),Math.min(batch,share),rooms);
    if(!used)unavailable.add(r.task);else budget-=used;
  }
}

async function advanceOccupiedFormationLines(budget){
  const requests=occupiedFormationRequests(),rooms={},unavailable=new Set();
  while(budget>0){
    const next=nextOccupiedFormationLine(requests,unavailable);
    if(!next)break;
    const batch=Math.min(budget,next.advanced===0?2:8);
    const used=await run(choiceInput(next.task),batch,rooms);
    if(used)budget-=used;
    else unavailable.add(next.task);
  }
}

async function advanceRequestedReplyBudgets(budget){
  const rooms={},unavailable=new Set();
  while(budget>0){
    const next=nextRequestedReplyBudget(unavailable);if(!next)break;
    const used=await run(replyInput(next.task),Math.min(next.steps,budget),rooms,next.through);
    if(used){
      budget-=used;
      if(next.untilTerminal)requestReplyPairBudget({root:next.root,tasks:next.pair,untilTerminal:true});
    }else unavailable.add(next.task);
  }
}

async function pendingDeploymentScores(budget){
  const p=read(new URL('score-tasks-round-2.public.json',match));
  const report=read(new URL('fixed-pair-progress.public.json',match)),round=report.reverse.find(r=>r.goalRound===2);
  assert.equal(p.binding,report.binding);assert.equal(round.goalJournal,p.goalJournal);
  const candidates=[];
  for(const c of round.deploymentComparisons){
    const input=deploymentInput(c.revision);assert.equal(input.task,c.task);
    const f=new URL('original-score-lines/'+c.task+'/status.public.json',match),s=fs.existsSync(f)?read(f):null;
    if(s){assert.equal(s.candidate,c.alternative.receipt);assert.equal(s.sourceJournal,input.s.journal);assert.equal(s.binding,p.binding);}
    if(!s||s.status==='open')candidates.push({input,round:s?.round??1,revision:s?.revision??c.revision-1});
  }
  candidates.sort((a,b)=>b.round-a.round||b.revision-a.revision);
  for(const c of candidates){
    if(budget<=0)break;
    if(!originalLineIdle(c.input.task))continue;
    const used=await run(c.input,budget);if(used!==undefined)budget-=used;
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2);
  if(args.length===1&&args[0]==='--register-deployment-endings')registerScoredDeployments();
  else{
    const upper=args.length===3&&args[0].startsWith('--reply=')&&/^--through=[1-9]\d*$/.test(args[2]);
    assert((args.length===2||upper)&&/^--steps=[1-9]\d*$/.test(args[1]));
    const through=upper?Number(args[2].slice('--through='.length)):Infinity;assert(!upper||Number.isSafeInteger(through));
    const budget=Number(args[1].slice(8));assert(Number.isSafeInteger(budget)&&budget>0);
    if(args[0].startsWith('--paired-entry-reactions=')){
      const ids=args[0].slice('--paired-entry-reactions='.length).split(',');
      assert(ids.length===3&&ids[0]!==ids[1]&&ids.every(id=>/^[a-f0-9]{64}$/.test(id)));
      await advanceEntryReactions(ids,budget);
    }else if(/^--paired-(replies|choices|scan-replies)=/.test(args[0])){
      const ids=args[0].slice(args[0].indexOf('=')+1).split(',');
      assert(ids.length===2&&ids[0]!==ids[1]&&ids.every(x=>/^[a-f0-9]{64}$/.test(x)));
      if(args[0].startsWith('--paired-choices='))await advanceSamePositionChoices(ids,budget);
      else if(args[0].startsWith('--paired-scan-replies='))await advanceMatchedCoordinateReplies(ids,budget);
      else await advanceFormationReplies(ids,budget);
    }else if(args[0]==='--requested-reply-budgets')await advanceRequestedReplyBudgets(budget);
    else if(args[0]==='--occupied-formation-lines')await advanceOccupiedFormationLines(budget);
    else if(args[0]==='--pending-deployment-scores')await pendingDeploymentScores(budget);
    else{
      assert(/^--hand=[1-9]\d*$/.test(args[0])||/^--(?:trial|reply|choice|scenario)=[a-f0-9]{64}$/.test(args[0]));
      const input=args[0].startsWith('--hand=')?deploymentInput(Number(args[0].slice(7))):
        args[0].startsWith('--scenario=')?choiceInput(args[0].slice(11),scenarioRequest(args[0].slice(11))):
        args[0].startsWith('--choice=')?choiceInput(args[0].slice(9)):args[0].startsWith('--reply=')?replyInput(args[0].slice(8)):movementInput(args[0].slice(8));
      await run(input,budget,{},through);
    }
  }
}
