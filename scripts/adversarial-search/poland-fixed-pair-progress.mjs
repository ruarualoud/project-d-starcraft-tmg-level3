import {firstOpponentBudgetReport} from './poland-first-opponent-turn.mjs';
import {openingStatusBudget} from './poland-opening-status-budget.mjs';
import {firstBoundComparison} from './poland-bound-alternative-budget.mjs';
import {coordinateReplyComparisons,formationRelocations} from './poland-coordinate-reply-evidence.mjs';
import {deploymentCoordinateParents,coordinateBudgetStatus} from './poland-coordinate-budget.mjs';
import {openingReactionCoverage} from './poland-search-opening-reactions.mjs';
import {revisedPlayerCoverage} from './poland-revised-action-inputs.mjs';
import {revisedValueSummary} from './poland-revised-search-values.mjs';
import {diceContinuationCoverage} from './poland-photon-dice-branches.mjs';
import {requestedOpeningCoverage} from './poland-photon-opening-inputs.mjs';
import {photonSearchEvidence} from './poland-photon-source-evidence.mjs';
import {scoreCounterplayEvidence} from './poland-counterplay-evidence.mjs';
import {scoreObligations} from './poland-equipped-regression.mjs';
import {resolvedCombatEvents} from './poland-combat-events.mjs';
import {readSearchLine} from './poland-branch-room.mjs';
import {scoreOriginalEvidence} from './poland-score-original-line.mjs';
import {deploymentComparison,deploymentWork} from './poland-score-deployments.mjs';
import {originalTableDeployments,originalTableIntake} from './poland-original-table-deployment.mjs';
import {entryCoverageBudgets} from './poland-table-opening-replies.mjs';
import {autonomousOpeningEvidence} from './poland-autonomous-opening-evidence.mjs';
import {endpointAtlas} from './poland-audit-deployment-endpoints.mjs';
import {originalDeploymentCoverage} from './poland-original-deployment-coverage.mjs';
import {originalDiceMaterialSummary} from './poland-hit-pool-evidence.mjs';
import {forcedOpeningPath,indexedOriginalReceipt} from './poland-original-graph-replay.mjs';
import {openingScoreComparison} from './poland-score-opening-comparison.mjs';
import {scoreReplyEvidence} from './poland-score-reply-evidence.mjs';
import {endingChoiceTable,fixedPairStatusTable,developmentStatus} from './poland-fixed-pair-status-table.mjs';
import {openingReplyContinuationCoverage,originalReplyRequest,originalReplyProgress} from './poland-opening-reply-requests.mjs';
import {endingOptions} from './poland-ending-menu.mjs';
import {originalChoiceRequests,originalChoiceStatus} from './poland-original-choice-requests.mjs';
import {terminalClassIndex,classView} from './poland-terminal-classes.mjs';
import {scenarioCoverage,scenarioPrefixSeeds} from './poland-terminal-scenarios.mjs';
import {checkedTerminalMenuScans} from './poland-certify-line-menus.mjs';
import {finiteRequestedProgress} from './poland-finite-choice-requests.mjs';
import {forcedEndingLedger} from './poland-forced-ending-choice.mjs';
import {terminalCoverage,terminalDecisionFrontier,terminalFrontiersByWinningSeat} from './poland-terminal-coverage.mjs';
import {terminalOutcome} from './poland-terminal-outcome.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {endingChoiceAt,verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {recordedMenuWitness} from './poland-equipped-history.mjs';
import {pendingEndingProof} from './poland-ending-prefix.mjs';
import {searchEnvelopeCodec} from './poland-envelope-codec.mjs';
import {atomicWrite} from '../lib/development-context.mjs';

const base=fileURLToPath(new URL('../../build/fixed-match-budget-v2/',import.meta.url));
const match=path.join(base,'equipped-match'),trees=path.join(base,'deployment-to-outcome');
const read=name=>JSON.parse(fs.readFileSync(path.join(match,name),'utf8'));
function reverseProgress(db,binding,version,verified){
  const rounds=[];
  for(const round of [2,3,4,5]){
    const name='score-tasks-round-'+round+'.public.json';
    if(!fs.existsSync(path.join(match,name)))continue;
    const plan=read(name);
    assert.equal(plan.binding,binding);assert.equal(plan.round,round);assert(plan.goalRevision<=verified.revision);
    const goal=read('steps/'+plan.goalRevision+'.json');
    assert.equal(goal.receipt.journalHash,plan.goalJournal);assert.equal(!!goal.frame.terminal,plan.terminal);
    const tasks=new Set(),actions=new Map(),comparisons=[];let signed=0,missed=0,pending=0;
    for(const t of plan.tasks){
      const src=plan.sources.find(s=>s.revision===t.sourceRevision),pattern=plan.goals[t.target].patterns[t.pattern];
      assert.equal(src.round,round-1);assert.equal(t.unit,src.unit);
      assert.equal(t.id,hash([binding,plan.goalJournal,plan.scoreJournal,t.target,pattern,t.change,src.journal,src.unit]));
      assert(!tasks.has(t.id));tasks.add(t.id);
      const filename='score-trial-'+t.id+'.public.json';
      if(!fs.existsSync(path.join(match,filename)))continue;
      const trial=read(filename);
      if(trial.version!==version)continue;
      assert.equal(trial.task,t.id);assert.equal(trial.goalJournal,plan.goalJournal);assert.equal(trial.sourceJournal,src.journal);
      if(trial.status==='no_move_in_probe'){missed++;continue;}
      assert(['signed_and_queued','signed_pending_replay','replayed_pending_registration'].includes(trial.status));
      const {journalHash,refereeSignature,audit,...body}=trial.receipt;
      assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
      assert.equal(body.matchBindingHash,binding);assert.equal(body.previousJournalHash,src.journal);assert.equal(body.preStateHash,src.state);
      if(trial.status!=='signed_pending_replay')assert.equal(body.postStateHash,trial.replayedState);
      assert.equal(body.applyingSeatKey,src.side);assert.equal(body.action.pieceId,src.unit);
      const recorded=read('steps/'+(src.revision+1)+'.json').receipt;
      assert.equal(recorded.journalHash,src.recordedReceipt);assert.equal(hash(recorded.action),src.recordedAction);
      assert.notEqual(hash(body.action),src.recordedAction);
      if(trial.status!=='signed_and_queued'){pending++;continue;}
      const job=db.prepare("SELECT j.root,j.action,j.description,l.status FROM job j JOIN line_request l ON l.job=j.id AND l.start='' WHERE j.id=? AND j.version=? AND j.pre=? AND j.room=?")
        .get(trial.job,version,src.state,'poland-r1-equipped-e'+src.revision);
      assert(job);assert.equal(job.root,hash([trial.studyBinding,src.state,trial.studyJournal]));assert.equal(job.action,trial.studyAction);
      assert.equal(JSON.parse(job.description).ruleActionHash,hash(body.action));
      const position=src.markers.find(m=>m.id==='mission-marker-'+t.change.marker);
      const end=recorded.proposal.parameters.path.at(-1),alternative=body.proposal.parameters.path.at(-1);
      const actual=[end.xMilliInches/1000,end.yMilliInches/1000];
      assert.deepEqual(trial.after,[alternative.xMilliInches/1000,alternative.yMilliInches/1000]);
      const distance=point=>Math.hypot(point[0]-position.x,point[1]-position.y);
      const response=scoreReplyEvidence(match,trees,trial);
      comparisons.push({task:t.id,job:trial.job,revision:src.revision+1,unit:t.unit,side:src.side,marker:t.change.marker,
        scoreIf:trial.conditionalScores,requiredControlChanges:trial.requiredControlChanges,...(response?{response}:{}),
        observed:{receipt:recorded.journalHash,lead:recorded.proposal.parameters.leadingModelId,point:actual,distance:distance(actual)},
        alternative:{receipt:journalHash,lead:body.proposal.parameters.leadingModelId,point:trial.after,distance:distance(trial.after)}});
      actions.set(trial.job,job.status);signed++;
    }
    for(const c of comparisons){
      const src=plan.sources.find(s=>s.revision+1===c.revision&&s.unit===c.unit);
      const originalLine=scoreOriginalEvidence(plan,{...src,actionRevision:c.revision},c);
      if(originalLine)c.originalLine=originalLine;
    }
    const deploymentSources=(plan.deploymentSources??[]).map(s=>{
      const {receipt}=read('steps/'+s.actionRevision+'.json');
      assert.equal(receipt.matchBindingHash,binding);assert.equal(receipt.previousJournalHash,s.journal);
      assert.equal(receipt.journalHash,s.recordedReceipt);assert.equal(receipt.preStateHash,s.state);
      assert.equal(receipt.action.actionType,'deploy');assert.equal(receipt.action.pieceId,s.unit);
      assert.equal(receipt.proposalHash,hash(receipt.proposal));assert.equal(hash(receipt.action),s.recordedAction);
      return s;
    });
    const firstOpening=openingScoreComparison(plan,db,version);
    const deploymentComparisons=deploymentSources.slice(round===2?1:0).map(s=>deploymentComparison(plan,s,db,version)).filter(Boolean);
    if(firstOpening)deploymentComparisons.unshift(firstOpening);
    assert(deploymentComparisons.every(c=>deploymentSources.some(s=>s.actionRevision===c.revision&&s.recordedReceipt===c.observed.receipt)));
    for(const c of deploymentComparisons){
      const s=deploymentSources.find(s=>s.actionRevision===c.revision),originalLine=scoreOriginalEvidence(plan,s,c);
      if(originalLine){
        c.originalLine=originalLine;
        for(const move of originalLine.probeActions.filter(x=>x.unit)){
          const r=indexedOriginalReceipt(deploymentSources[0].journal,move.journal);
          if(r){assert.equal(r.postStateRevision,move.hand);assert.equal(r.applyingSeatKey,move.side);move.onTable=true;}
        }
      }
    }
    const deployments=deploymentSources.map((s,i)=>deploymentWork(plan,s,deploymentComparisons.find(c=>c.revision===s.actionRevision),version,i===0&&round===2));
    rounds.push({goalRound:round,forcedScoreTail:plan.forcedScoreTail?{fromRevision:plan.forcedScoreTail.fromRevision,toRevision:plan.forcedScoreTail.toRevision}:null,deploymentSources,deploymentComparisons,deploymentWork:deployments,goalJournal:plan.goalJournal,sourceRound:round-1,terminalGoal:plan.terminalScoreGoal,conditionalScores:plan.observedScores,
      controlAssignments:plan.controlAssignments,byLead:plan.assignmentsByLead,earlierSources:plan.sources.length,scheduled:tasks.size,
      signedAndQueued:signed,distinctActions:actions.size,comparisons,continuations:[...actions.entries()].map(([job,status])=>({job,status})),noMoveInProbe:missed,awaitingVerificationOrQueue:pending,untried:tasks.size-signed-missed-pending});
  }
  return rounds;
}
function originalTerminalPaths(graph,recordedJournals){
  const parents=new Map();
  for(const node of graph.coverage)for(const action of node.actions)for(const edge of action.outcomes){
    assert(!parents.has(edge.child));
    parents.set(edge.child,{parent:node.journal,revision:node.revision+1,action:action.action,kind:action.kind,unit:action.unit,bounds:action.bounds,ref:edge.ref,child:edge.child});
  }
  return graph.endings.map(ending=>{
    let id=ending.journal,revision=ending.revision,first,divergence=null;
    const receipt=parents.get(id)?.ref;assert(receipt);
    while(id!==graph.root){
      const step=parents.get(id);assert(step);assert.equal(step.revision,revision);
      if(recordedJournals[revision]!==id)divergence=step;
      first=step;id=step.parent;revision--;
    }
    assert(first);assert.equal(id,recordedJournals[revision]);
    if(divergence?.kind==='choose_first_actor'&&divergence.ref==='ending-orders.public.json#receipts'){
      const receipt=read('ending-orders.public.json').receipts.find(r=>r.journalHash===divergence.child);
      assert(receipt);assert.equal(receipt.previousJournalHash,divergence.parent);
      assert.equal(receipt.proposalHash,divergence.action);
      const side=receipt.action.chosenFirstActorSideKey;
      assert(['player1','player2'].includes(side));divergence={...divergence,chosenFirstActor:side};
    }
    return {...ending,receipt,openingAction:first.action,openingReceipt:first.ref,actionsFromRoot:ending.revision-revision,divergence};
  });
}

function finiteForkComparisons(graph){
  const dir=path.join(match,'finite-forks');
  if(!fs.existsSync(dir))return [];
  const nodes=new Map(graph.coverage.map(p=>[p.journal,p])),parents=new Map(),byParent=new Map();
  for(const p of nodes.values())for(const a of p.actions)for(const o of a.outcomes)parents.set(o.child,p);
  for(const name of fs.readdirSync(dir).filter(n=>/^[a-f0-9]{64}\.json$/.test(n))){
    const file='finite-forks/'+name,line=read(file);
    assert.equal(line.root,graph.root);assert.equal(line.binding,graph.binding);
    assert.equal(name,hash([line.root,line.parent,line.action])+'.json');
    const p=nodes.get(line.parent);if(!p)continue;
    // A newly certified ancestor can already be running while this published graph still predates its menu.
    if(!p.declaredLegalActions&&line.scope==='terminal_ancestor')continue;
    assert.deepEqual([...p.declaredLegalActions].sort(),[...line.legal].sort());
    const last=line.steps.at(-1),end=last&&graph.endings.find(e=>e.journal===last.journal);
    if(end){assert.equal(end.state,last.state);assert.equal(end.outcome,line.terminal.outcome);}
    if(line.sourceEnding){
      const s=line.sourceEnding,source=graph.endings.find(e=>e.journal===s.journal);assert.equal(source?.outcome,s.outcome);
      assert.equal(source.revision,s.hand);let at=s.journal;
      while(at!==s.child){assert(parents.has(at));at=parents.get(at).journal;}
      assert.equal(parents.get(at)?.journal,p.journal);
    }
    const route={file,action:line.action,sourceEnding:line.sourceEnding,witness:end??null,status:line.status};
    const saved=byParent.get(p.journal);
    if(saved){saved.routes.push(route);continue;}
    const choices=p.actions.map(a=>{
      const receipt=indexedOriginalReceipt(graph.root,a.outcomes[0].child);
      assert.equal(receipt.previousJournalHash,p.journal);assert.equal(receipt.proposalHash,a.action);
      return {action:a.action,kind:a.kind,unit:receipt.action.pieceId??null,ability:receipt.action.abilityName??null,payment:receipt.proposal.parameters?.paymentCardInstanceIds??null,first:receipt.action.chosenFirstActorSideKey??null,bounds:a.bounds,bestFor:a.bestFor??[],receipt:receipt.journalHash};
    });
    let start=p,openBefore=null;
    const closed=x=>Object.values(x.bounds).every(([lo,hi])=>lo===hi);
    if(closed(p)){
      while(parents.has(start.journal)){
        const parent=parents.get(start.journal);
        if(!closed(parent)||JSON.stringify(parent.bounds)!==JSON.stringify(p.bounds)){openBefore=parent;break;}
        start=parent;
      }
    }
    const {round,phase}=indexedOriginalReceipt(graph.root,p.actions[0].outcomes[0].child).preGameClock;
    byParent.set(p.journal,{file,routes:[route],hand:p.revision+1,round,phase,parent:p.journal,owner:p.side,legal:line.legal.length,before:line.before,after:p.bounds,
      choices,registered:!!choices.find(a=>a.action===line.action),witness:end??null,
      resolved:closed(p),earliest:closed(p)?{revision:start.revision,journal:start.journal}:null,
      preceding:openBefore?{revision:openBefore.revision,bounds:openBefore.bounds,journal:openBefore.journal}:null});
  }
  return [...byParent.values()].sort((a,b)=>a.hand-b.hand||a.parent.localeCompare(b.parent));
}

function finalScoreComparison(graph,recorded,file){
  if(!fs.existsSync(path.join(match,file)))return null;
  const alt=read(file);
  if(alt.status!=='terminal')return null;
  assert.equal(alt.root,graph.root);assert.equal(alt.binding,graph.binding);
  assert.equal(alt.parent,recorded[alt.sourceHand]);
  const end=graph.endings.find(e=>e.journal===alt.terminal.journal);
  if(!end)return null;
  assert.equal(end.state,alt.terminal.state);assert.equal(end.outcome,alt.terminal.outcome);
  const index=new Map(graph.coverage.map(p=>[p.journal,p]));
  let parent=alt.parent,hand=alt.sourceHand,firstBounds;
  for(const step of alt.steps){
    assert.equal(step.parent,parent);assert.equal(step.hand,++hand);
    const edge=index.get(parent).actions.find(a=>a.outcomes.some(o=>o.child===step.journal));
    assert(edge);assert.equal(edge.kind,step.action);
    if(hand===alt.sourceHand+1){assert.equal(edge.kind,'pass');firstBounds=edge.bounds;}
    parent=step.journal;
  }
  assert.equal(parent,end.journal);assert.equal(hand,end.revision);
  assert(recorded.includes(alt.baseline.score));assert(recorded.includes(alt.baseline.supplyLoss));
  const baseline=read('steps/'+recorded.indexOf(alt.baseline.score)+'.json').receipt;
  const scoreStep=alt.steps.find(s=>s.journal===alt.score.journal);assert(scoreStep);
  const changed=indexedOriginalReceipt(graph.root,scoreStep.journal);
  assert.equal(changed.journalHash,scoreStep.journal);
  const scores=r=>r.events.find(e=>e.type==='mission_victory_points_scored');
  const before=scores(baseline),after=scores(changed);
  assert.deepEqual(after.resultingScores,end.scores);assert.deepEqual(after.breakdowns,alt.score.breakdowns);
  const source=alt.baseline.markerSource;
  let marker=null;
  if(source){
    assert.equal(source.movement,recorded[alt.sourceHand+1]);assert(recorded.includes(source.control));
    const markerAfter=r=>r.events.find(e=>e.type==='mission_marker_control_determined').markerResults.find(m=>m.markerNumber===source.marker).nextControlSideKey;
    marker={number:source.marker,unit:source.unit,before:markerAfter(indexedOriginalReceipt(graph.root,source.control)),
      after:markerAfter(indexedOriginalReceipt(graph.root,alt.control.journal))};
  }
  return {file,marker,sourceHand:alt.sourceHand,altScoreHand:scoreStep.hand,altEnd:end,mainScore:before.resultingScores,
    mainBonus:before.breakdowns.player1.destroyedEnemySupplyVp,altBonus:after.breakdowns.player1.destroyedEnemySupplyVp,firstBounds};
}

function sharedOpeningResponses(graph){
  const roots=Object.entries(graph.openingReplyMenus??{}),byInput=new Map(),deployInputs=new Set();
  for(const [opening,menus] of roots)for(const m of menus)for(const r of m.replies){
    if(r.kind==='deploy')deployInputs.add(r.input);
    const seen=byInput.get(r.input)??new Set();seen.add(opening);byInput.set(r.input,seen);
  }
  const pairs=new Set(),deploymentPairs=new Map();
  for(const [input,seen] of byInput){
    const keys=[...seen].sort();
    for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++){
      const pair=keys[i]+'/'+keys[j];pairs.add(pair);if(deployInputs.has(input))deploymentPairs.set(pair,(deploymentPairs.get(pair)??0)+1);
    }
  }
  const trials=roots.flatMap(([,menus])=>menus.flatMap(m=>m.sharedDeployments??[]));
  const signedOpenings=graph.coverage.find(p=>p.journal===graph.root).actions.filter(a=>a.kind==='deploy').length;
  return {openings:roots.length,signedOpenings,signedPairs:signedOpenings*(signedOpenings-1)/2,menuPairs:roots.length*(roots.length-1)/2,pairs:pairs.size,deploymentPairs:deploymentPairs.size,multipleDeployments:[...deploymentPairs.values()].filter(n=>n>=2).length,automaticTrials:trials.length,automaticMatched:trials.filter(t=>t.status==='verified').length,matchedInputs:[...byInput.values()].filter(v=>v.size>1).length};
}
function pairedReplyProgress(graph){
  const file='paired-opening-spatial.public.json';
  if(!fs.existsSync(path.join(match,file)))return null;
  const pair=read(file);
  assert.equal(pair.root,graph.root);assert.equal(pair.binding,graph.binding);assert.equal(pair.rows.length,2);
  assert.equal(new Set(pair.rows.map(row=>row.placement)).size,2);
  const compared=pair.rows.map(row=>{
    const req=originalReplyRequest(row.task),first=req.seed[0],reply=req.seed.at(-1);
    assert.equal(req.root,pair.root);assert.equal(req.placement,row.placement);assert.equal(req.reply,row.reply);
    assert.equal(reply.previousJournalHash,row.replyParent);assert.equal(reply.postStateHash,row.resultState);
    assert.equal(reply.action.pieceId,row.unit);assert.deepEqual(reply.proposal.parameters,row.params);
    const point=first.proposal.parameters.path.at(-1);
    assert.deepEqual(row.opening,[point.xMilliInches/1000,point.yMilliInches/1000]);
    const progress=originalReplyProgress(req.task,req);
    if(progress.revision!=null){
      assert.equal(progress.binding,req.binding);assert.equal(progress.reply,req.reply);
      assert.equal(progress.sourceJournal,req.root);assert(progress.revision>=reply.postStateRevision);
    }
    const ending=progress.status==='terminal'&&graph.endings.find(e=>e.journal===progress.journal);
    const position=graph.coverage.find(p=>p.journal===reply.journalHash);
    if(position)assert.equal(position.state,reply.postStateHash);
    const card=graph.replyScorecards?.find(s=>s.task===row.task&&s.reply===req.reply);
    const roundScores=(card?.rounds??[]).map(s=>{
      const file='original-score-lines/'+req.task+'/'+s.hand+'.json',r=read(file).receipt;
      const {journalHash,refereeSignature,audit,...body}=r;
      assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
      assert.equal(journalHash,s.journal);assert.equal(body.matchBindingHash,graph.binding);assert.equal(body.postStateRevision,s.hand);
      const e=body.events.find(e=>e.type==='mission_victory_points_scored'&&e.round===s.round);
      assert.deepEqual(e.resultingScores,s.scores);
      const vp=Object.fromEntries(['player1','player2'].map(side=>{
        const b=e.breakdowns[side];
        assert.equal(b.roundVp,b.objectiveVp+b.destroyedEnemySupplyVp);
        return [side,{objective:b.objectiveVp,destroyed:b.destroyedEnemySupplyVp,
          markers:b.objectiveRows.filter(x=>x.kind==='marker_affinity_control_vp').map(x=>x.markerNumber)}];
      }));
      return {...s,file,vp};
    });
    return {task:req.task,opening:row.opening,receipt:req.reply,unit:row.unit,round:progress.round??reply.postGameClock.round,
      hand:progress.revision??reply.postStateRevision,roundScores,finalHand:ending?ending.revision:null,
      outcome:ending?ending.outcome:null,status:progress.status,bounds:position?.bounds??null};
  });
  assert.equal(compared[0].unit,compared[1].unit);assert.deepEqual(pair.rows[0].params,pair.rows[1].params);
  return {file,completed:compared.filter(p=>p.finalHand!=null).length,rows:compared};
}

export async function writeFixedPairProgress(){
  const writer=new DatabaseSync(path.join(match,'progress-writer.sqlite'));
  try{
    for(;;){
      try{writer.exec('BEGIN IMMEDIATE');break;}
      catch(error){if((error.errcode&255)!==5)throw error;await new Promise(resolve=>setTimeout(resolve,200));}
    }
    return await buildFixedPairProgress();
  }finally{writer.close();}
}
async function buildFixedPairProgress(){
  const initial=read('initial.json'),verified=read('verified-head.public.json'),head=read('head.json');
  assert.equal(hash(initial.state),initial.stateHash);assert.equal(hash(head.state),head.stateHash);
  assert.equal(verified.initialHash,initial.stateHash);assert.equal(initial.matchBindingHash,head.matchBindingHash);
  assert.equal(verified.binding,head.matchBindingHash);assert(verified.revision<=head.stateRevision);
  const handIndex=[],byRound=[],combat=[],recordedJournals=[initial.journalHeadHash];
  let previousScores=initial.state.scores,controlAt=null,scoreAt=null;
  let journal=initial.journalHeadHash,state=initial.stateHash;
  for(let i=1;i<=head.stateRevision;i++){
    const {receipt,frame,public:move}=read('steps/'+i+'.json');
    const {journalHash,refereeSignature,audit,...body}=receipt;
    assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
    assert.equal(receipt.matchBindingHash,head.matchBindingHash);assert.equal(receipt.roomId,initial.roomId);
    assert.equal(receipt.preStateRevision,i-1);assert.equal(receipt.postStateRevision,i);
    assert.equal(receipt.previousJournalHash,journal);assert.equal(receipt.preStateHash,state);
    assert.equal(receipt.postStateHash,frame.hash);assert.equal(move.rev,i);assert.equal(frame.r,i);
    for(const event of resolvedCombatEvents(receipt.events))combat.push({revision:i,applyingSeat:receipt.applyingSeatKey,attackingSide:event.sideKey,attacker:event.pieceId,target:event.targetId,kind:event.type});
    for(const e of receipt.events){
      if(e.type==='mission_marker_control_determined')controlAt={event:e,revision:i,journal:journalHash};
      if(e.type==='mission_victory_points_scored')scoreAt={event:e,revision:i,journal:journalHash,priorScores:previousScores,control:controlAt};
    }
    handIndex.push({hand:i,round:move.round,phase:move.phase,side:receipt.applyingSeatKey,action:receipt.action.actionType,
      unit:receipt.action.pieceId??null,scores:frame.scores,terminal:frame.terminal,winner:frame.winner??null,receipt:'steps/'+i+'.json'});
    previousScores=frame.scores;
    state=receipt.postStateHash;journal=journalHash;recordedJournals.push(journalHash);
    if(i===verified.revision){assert.equal(journal,verified.journal);assert.equal(state,verified.stateHash);}
    if(byRound.at(-1)?.round!==move.round)byRound.push({round:move.round,first:i,last:i,actions:0});
    const row=byRound.at(-1);row.actions++;row.last=i;
  }
  assert.equal(state,head.stateHash);assert.equal(journal,head.journalHeadHash);
  const opening=read('opening-segments.public.json'),root=hash([opening.binding,opening.source,opening.journal]);
  const openingProof=read('opening-grid-bounds.public.json');assert.equal(openingProof.source,opening.source);
  const groups=new Set(opening.offeredSegments.map(s=>JSON.stringify([s.unit,s.entry])));
  const witnessed=new Set(opening.rows.filter(r=>r.jobs.length).map(r=>JSON.stringify([r.unit,r.entry])));
  assert([...witnessed].every(group=>groups.has(group)));
  const db=new DatabaseSync(path.join(trees,'queue.sqlite'),{readOnly:true});
  let jobs,reverse,tableIntake;
  try{
    jobs=db.prepare('SELECT id,action,status FROM job WHERE version=? AND root=? AND pre=? AND room=? ORDER BY id')
      .all(opening.version,root,opening.source,opening.room);
    reverse=reverseProgress(db,head.matchBindingHash,opening.version,verified);
    const start=reverse.find(r=>r.goalRound===2)?.deploymentSources[0];
    if(start)tableIntake=originalTableIntake(db,start,opening.version,head.matchBindingHash);
  }finally{db.close();}
  assert(jobs.length&&new Set(jobs.map(j=>j.action)).size===jobs.length);
  const ending={player1:0,player2:0,draw:0},witnesses=new Map(),tables=[];
  let unresolvedTerminalJournals=0;
  const codec=searchEnvelopeCodec(path.join(trees,'queue.sqlite'));
  for(const job of jobs){
    assert(/^[a-f0-9]{64}$/.test(job.id));
    const file=path.join(trees,job.id+'.sqlite');
    const row={id:job.id,queueStatus:job.status};tables.push(row);
    if(job.status==='repairing'||!fs.existsSync(file)){row.tree=job.status==='repairing'?'repairing':'absent';continue;}
    const tree=new DatabaseSync(file,{readOnly:true});
    try{
      tree.exec('PRAGMA busy_timeout=3000; BEGIN');
      if(!tree.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='node'").get()){row.tree='uninitialized';continue;}
      const source=tree.prepare('SELECT id,state FROM node WHERE parent IS NULL').all();
      if(!source.length){row.tree='uninitialized';continue;}
      assert.equal(source.length,1);assert.equal(source[0].id,opening.journal);assert.equal(source[0].state,opening.source);
      const first=tree.prepare('SELECT DISTINCT action FROM edge WHERE parent=?').all(opening.journal);
      assert(first.every(e=>e.action===job.action));row.tree='read';row.openingExecuted=first.length===1;
      row.nodes=tree.prepare('SELECT count(*) AS n FROM node').get().n;
      const hasEdges='EXISTS (SELECT 1 FROM edge WHERE parent=n.id)';
      row.frontierStates=tree.prepare('SELECT count(*) AS n FROM node n WHERE terminal=0 AND (owner IS NULL OR NOT '+hasEdges+')').get().n;
      row.openMenus=tree.prepare('SELECT count(*) AS n FROM node n WHERE terminal=0 AND owner IS NOT NULL AND '+hasEdges+' AND (complete=0 OR cursor<count)').get().n;
      row.partialDice=tree.prepare('SELECT count(*) AS n FROM (SELECT parent,action FROM edge GROUP BY parent,action HAVING sum(weight)<max(total))').get().n;
      const ends=tree.prepare('SELECT n.id,n.winner,n.state,n.env,e.receipt FROM node n JOIN edge e ON e.child=n.id WHERE n.terminal=1').all();
      const nTerminal=tree.prepare('SELECT count(*) AS n FROM node WHERE terminal=1').get().n;assert.equal(nTerminal,ends.length);
      row.terminals=ends.length;
      for(const leaf of ends){
        const r=JSON.parse(leaf.receipt),{journalHash,refereeSignature,audit,...body}=r;
        assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
        assert.equal(journalHash,leaf.id);assert.equal(r.postStateHash,leaf.state);assert.equal(r.matchBindingHash,opening.binding);
        const env=codec.unpack(leaf.env);assert.equal(env.journalHeadHash,leaf.id);assert.equal(hash(env.state),leaf.state);
        assert(env.state.gameOver);assert.equal(env.state.winner,leaf.winner);
        const line=readSearchLine(job.id,leaf.id,false,{treeFolder:trees,verifyReceipt:verifyPolandReceipt});
        assert(line);assert.equal(line.rootJournal,opening.journal);assert.equal(line.rootState,opening.source);
        assert.equal(line.binding,opening.binding);assert.equal(line.steps[0].hash,job.action);
        assert.equal(line.steps.at(-1).after,leaf.state);
        const known=witnesses.get(leaf.id);
        if(known){known.jobs.push(job.id);continue;}
        const result=terminalOutcome({terminal:true,winner:env.state.winner,scores:env.state.scores},r.events);
        witnesses.set(leaf.id,{journal:leaf.id,state:leaf.state,openingAction:job.action,jobs:[job.id],
          actionsFromRoot:line.steps.length,round:env.state.round,scores:env.state.scores,
          reason:env.state.terminalReason??null,outcome:result,receiptUrl:'/equipped-receipts/search/'+job.id+'/'+leaf.id+'.json'});
        if(result==='unknown')unresolvedTerminalJournals++;else ending[result]++;
      }
    }finally{tree.close();}
  }
  const mission=initial.state.officialMissionEffectCatalogue.missions.find(m=>m.missionEffectIrHash===initial.state.officialMissionRuntimeState.missionEffectIrHash);
  const counted=tables.filter(t=>t.tree==='read');
  const pending=Object.fromEntries(['frontierStates','openMenus','partialDice'].map(k=>[k,counted.reduce((sum,row)=>sum+row[k],0)]));
  const winner=head.state.gameOver?terminalOutcome({terminal:true,winner:head.state.winner,scores:head.state.scores},read('steps/'+head.stateRevision+'.json').receipt.events):null;
  let finalScoreConditions=null;
  if(head.state.gameOver&&scoreAt?.event.round===head.state.round&&scoreAt.control?.event.round===head.state.round){
    const goals=scoreObligations(mission,initial.state.officialMissionRuntimeState.markerAffinityByNumber,scoreAt.control.event,scoreAt.event,scoreAt.priorScores,{retainPatterns:true});
    finalScoreConditions={scoreRevision:scoreAt.revision,scoreJournal:scoreAt.journal,controlRevision:scoreAt.control.revision,
      controlJournal:scoreAt.control.journal,terminalJournal:journal,...goals};
  }
  let recordedTerminalCount=0;
  if(head.state.gameOver&&fs.existsSync(path.join(match,'match.public.json'))){
    const declared=read('match.public.json'),last=read('steps/'+head.stateRevision+'.json');
    assert.equal(declared.steps,head.stateRevision);assert.equal(declared.finalHash,head.stateHash);assert.equal(declared.initialHash,initial.stateHash);
    assert.equal(declared.reason,head.state.terminalReason);assert.equal(declared.winner,head.state.winner);
    assert.deepEqual(declared.scores,head.state.scores);assert.equal(declared.combat,combat.length);
    assert.equal(last.receipt.journalHash,head.journalHeadHash);assert.equal(last.frame.terminal,true);
    recordedTerminalCount=Number(head.state.round===5&&combat.length>0&&winner!=='unknown');
  }
  let verifiedTerminalCount=0;
  if(head.state.gameOver&&verified.terminal&&fs.existsSync(path.join(match,'match.public.json'))&&fs.existsSync(path.join(match,'replay.public.json'))){
    const game=read('match.public.json'),cold=read('replay.public.json');
    assert.equal(verified.revision,head.stateRevision);assert.equal(verified.journal,journal);
    assert.equal(game.steps,head.stateRevision);assert.equal(cold.verified,game.steps);
    assert.equal(game.finalHash,state);assert.equal(cold.finalHash,state);assert.equal(cold.initialHash,initial.stateHash);
    assert.equal(game.round,head.state.round);assert.equal(game.initialHash,initial.stateHash);assert.deepEqual(game.scores,head.state.scores);assert.deepEqual(cold.scores,game.scores);
    assert.equal(game.winner,head.state.winner);assert.equal(cold.winner,game.winner);
    assert.equal(game.combat,combat.length);
    verifiedTerminalCount=Number(game.round===5&&combat.length>0&&winner!=='unknown');
  }
  const checksFile=path.join(match,'mission-terminal-rules.public.json');
  const checks=fs.existsSync(checksFile)?read('mission-terminal-rules.public.json'):null;
  if(checks)assert.equal(checks.mission,mission.missionEffectIrHash);
  const coverage=terminalCoverage(mission.terminal,checks?.cases??[],[...witnesses.values()]);
  const eliminationFile=path.join(match,'elimination-binding.public.json');
  if(fs.existsSync(eliminationFile)){
    const probe=read('elimination-binding.public.json');
    assert.equal(probe.binding,head.matchBindingHash);assert.equal(probe.sourceState,initial.stateHash);
    assert.equal(probe.mission,mission.missionEffectIrHash);assert.equal(probe.sourceReceipt,read('steps/1.json').receipt.journalHash);
    assert.equal(probe.sourceDataset,initial.state.officialGameplayDataBundle.normalizedDatasetHash);
    coverage.directEliminationProbe={binding:probe.directBinding,diagnostic:probe.diagnostic??null,
      evidence:'elimination-binding.public.json',integratedTriggerProved:false};
  }
  let originalOpening=null,tableReplyCoverage=[];
  const valuesFile=path.join(match,'source-values.public.json'),start=reverse.find(r=>r.goalRound===2)?.deploymentSources[0];
  if(start&&fs.existsSync(valuesFile)){
    const values=read('source-values.public.json'),row=values.positions[start.revision];
    if(values.binding===initial.matchBindingHash&&values.verified<=verified.revision&&row?.before===start.state&&row.journal===start.journal&&row.nextJournal===start.recordedReceipt){
      originalOpening={revision:start.revision,unit:start.unit,journal:row.journal,verifiedThrough:values.verified,player1:row.player1,player2:row.player2};
      originalOpening.responses=(row.scoreTrials??[]).filter(trial=>trial.sourceJournal===start.journal)
        .flatMap(trial=>Object.entries(trial.originalResponses??{}).map(([route,g])=>{
          const first=g.prefix[0],p=first.proposal.parameters;
          assert.equal(first.previousJournalHash,start.journal);assert.equal(first.journalHash,g.placement);
          return {route,unit:first.action.pieceId,point:p.path.at(-1),parent:g.parent,side:g.side,hand:g.prefix.at(-1).postStateRevision+1,
            finite:g.finite,domains:g.domains,actions:g.replies.length,spatial:g.spatial??null,
            distinctDeployedUnits:new Set(g.replies.filter(r=>r.kind==='deploy').map(r=>r.unit)).size};
        }));
      tableReplyCoverage=(row.tableOpeningResponses??[]).map(e=>{
        const deploy=read('original-table-deployment/'+e.action+'.json');
        assert.equal(deploy.previousJournalHash,start.journal);assert.equal(deploy.proposalHash,e.action);
        const full=deploy.proposal.parameters;
        return {action:e.action,file:e.file,unit:deploy.action.pieceId,leader:full.leadingModelId,point:full.path.at(-1),formation:full.placements,
          own:e.own,finish:e.finish,opponent:e.group?{side:e.group.side,finite:e.group.finite,domains:e.group.domains,spatial:e.group.spatial??null,
            hand:e.group.prefix.at(-1).postStateRevision+1,replies:e.group.replies.map(r=>({unit:r.unit,kind:r.kind,point:r.point,receipt:r.journal,originalLine:r.originalLine??null}))}:null};
      });
    }
  }
  let originalGraph=null;
  if(start&&fs.existsSync(path.join(match,'original-action-graph.public.json'))){
    const graphBytes=fs.readFileSync(path.join(match,'original-action-graph.public.json')),g=JSON.parse(graphBytes);
    const graphDigest=createHash('sha256').update(graphBytes).digest('hex');
    if(g.binding===head.matchBindingHash&&g.root===start.journal&&g.rootState===start.state&&g.verifiedThrough<=verified.revision&&
      read('steps/'+g.verifiedThrough+'.json').receipt.journalHash===g.verifiedJournal){
      const opening=g.forks.find(f=>f.journal===g.root);
      const responses=g.forks.filter(f=>f.revision===start.actionRevision+1&&f.side!==start.side);
      let independentAudit=null;
      const auditFile=path.join(match,'original-action-graph-audit.public.json');
      if(fs.existsSync(auditFile)){
        const a=read('original-action-graph-audit.public.json');
        if(a.binding===g.binding&&a.root===g.root&&a.verifiedJournal===g.verifiedJournal&&
          a.graphSha256===graphDigest){
          assert.deepEqual(a.player1,g.player1);assert.deepEqual(a.player2,g.player2);assert.equal(a.edges,g.edges);
          independentAudit={edges:a.edges,forks:a.forks,endings:a.endings,matched:a.allForkIntervalsMatched,allPublishedValuesMatched:a.allPublishedNodeAndActionBoundsMatched===true,bestActionLabelsMatched:a.allBestActionLabelsMatched===true,pendingRulings:a.terminalRulingsPending?.length??0};
        }
      }
      const classified=terminalCoverage(mission.terminal,checks?.cases??[],g.endings);
      const classIndex=terminalClassIndex(g),classSearch={nonterminal:classIndex.settledParents,choices:classIndex.settledChoices,root:classView(classIndex,classIndex.positions.get(g.root))};
      const classFile='terminal-class-search-audit.public.json';
      if(fs.existsSync(path.join(match,classFile))){
        const a=read(classFile);
        if(a.graphSha256===graphDigest&&a.binding===g.binding&&a.root===g.root){
          assert.equal(a.settledNonterminals,classSearch.nonterminal);assert.equal(a.settledChoices,classSearch.choices);
          assert.deepEqual(a.rootClasses,classSearch.root);classSearch.audit=classFile;
          if(a.nativeMenuAudit&&a.terminalStateInventory){
            const inventory=a.terminalStateInventory;
            assert(inventory.observed<=g.terminalStates);
            if(inventory.denominator!==null){
              assert.equal(inventory.denominator,inventory.observed);
              assert([inventory.frontiers,inventory.openMenus,inventory.partialDice,inventory.pendingRulings].every(n=>n===0));
              classified.reachableStateDenominator=inventory.denominator;
            }
            classSearch.terminalStateInventory=inventory;
          }
          if(a.ancestorSearch)classSearch.ancestorSearch=a.ancestorSearch;
        }
      }
      const terminalByOutcome=Object.fromEntries(['player1','player2','draw','unknown'].map(side=>[side,g.endings.filter(e=>e.outcome===side).length]));
      const lastChoice=g.coverage.find(p=>p.nativeMenuEvidence==='ending-tree/root-menu.json');
      let endingDecision=null;
      if(lastChoice){
        const menu=read(lastChoice.nativeMenuEvidence);
        assert.equal(menu.journal,lastChoice.journal);assert.equal(menu.state,lastChoice.state);assert.equal(menu.binding,g.binding);
        const options=endingOptions(menu);assert(menu.covered&&options);
        const ids=options.map(o=>hash(o.proposal));
        assert.equal(new Set(ids).size,ids.length);assert.deepEqual([...ids].sort(),[...lastChoice.declaredLegalActions].sort());
        const byAction=new Map(lastChoice.actions.map(action=>[action.action,action]));
        assert.equal(byAction.size,lastChoice.actions.length);
        const witness=recordedMenuWitness(lastChoice.revision);assert.equal(witness.previousJournalHash,menu.journal);
        const rows=options.map((option,i)=>{
          const action=ids[i],edge=byAction.get(action),params=option.proposal.parameters??{};
          const ref='ending-tree/edge-'+hash([menu.journal,action])+'.json';
          const open=edge&&['player1','player2'].some(side=>edge.bounds[side][0]!==edge.bounds[side][1]);
          const candidate=edge?open&&fs.existsSync(path.join(match,'ending-tree','case-'+action+'.json')):fs.existsSync(path.join(match,ref));
          const newer=candidate?endingChoiceAt(menu.journal,action,witness,pendingEndingProof)?.summary:null;
          let bounds=edge?.bounds??newer?.bounds;
          if(edge&&newer){
            assert(edge.outcomes.some(o=>o.child===newer.firstReceipt));
            bounds={...edge.bounds};
            for(const side of ['player1','player2']){
              const interval=newer.bounds[side];if(interval[0]!==interval[1])continue;
              assert(['0/1','1/1'].includes(interval[0]));assert.equal(edge.bounds[side][interval[0]==='0/1'?0:1],interval[0]);
              bounds[side]=interval;
            }
          }
          const status=!bounds?'untried':['player1','player2'].every(s=>bounds[s][0]===bounds[s][1])?'exact':'open';
          return {action,kind:option.kind,unit:option.piece??null,ability:option.ability??null,parameters:params,status,
            bounds:bounds??null,verifiedWeight:edge?edge.total-edge.missing:newer?1:null,totalWeight:edge?.total??(newer?1:null),
            receipts:edge?.outcomes??(newer?[{outcome:'forced',child:newer.firstReceipt,weight:1,ref}]:[]),
            ...(newer?{awaitingGraph:!edge,caseEdges:newer.edges,caseOpen:newer.open,caseEndings:newer.ends.length}:{})};
        });
        const total=rows.length,exact=rows.filter(c=>c.status==='exact').length,awaitingGraph=rows.filter(c=>c.awaitingGraph).length,tried=byAction.size+awaitingGraph;
        const untried=rows.filter(c=>c.status==='untried').length;
        assert.equal(untried+awaitingGraph,lastChoice.untriedLegalActions);assert.equal(total,tried+untried);
        endingDecision={revision:lastChoice.revision,parent:lastChoice.journal,total,tried,untried,inGraph:byAction.size,awaitingGraph,
          exactForBothSeats:exact,triedWithOpenValue:tried-exact,rows};
      }
      const startChoice=new Map();
      for(const row of endingDecision?.rows??[])for(const e of row.receipts)startChoice.set(e.child,row);
      for(const p of [...g.coverage].sort((a,b)=>a.revision-b.revision)){
        const row=startChoice.get(p.journal);if(!row)continue;
        for(const a of p.actions)for(const o of a.outcomes)startChoice.set(o.child,row);
      }
      const endingFollowups=g.coverage.filter(p=>startChoice.has(p.journal)&&p.nativeMenuEvidence).map(p=>({
        firstChoice:startChoice.get(p.journal).action,firstUnit:startChoice.get(p.journal).unit,firstAbility:startChoice.get(p.journal).ability,
        before:p.bounds,
        hand:p.revision+1,parent:p.journal,side:p.side,total:p.declaredLegalActions.length,tried:p.actions.length,
        exact:p.actions.filter(a=>['player1','player2'].every(s=>a.bounds[s][0]===a.bounds[s][1])).length,
        pass:p.actions.find(a=>a.kind==='pass')?.bounds??null,untried:p.untriedLegalActions,receipt:p.nativeMenuEvidence}));
      const ledgers=new Set(fs.readdirSync(match).filter(name=>/^hand-[1-9]\d*-[a-f0-9]{8}\.zh-CN\.md$/.test(name)));
      for(const child of endingFollowups){
        const file='hand-'+child.hand+'-'+child.parent.slice(0,8)+'.zh-CN.md';
        if(!ledgers.has(file))continue;
        const ledger=fs.readFileSync(path.join(match,file),'utf8');
        if(ledger.includes('`'+child.parent+'`')&&ledger.includes('`'+g.binding+'`'))child.lineLedger=file;
      }
      const firstDeployments=originalDeploymentCoverage(g),auto=autonomousOpeningEvidence(g);
      let automatic=null;
      if(auto){
        const file='autonomous-openings.public.json';
        await atomicWrite(path.join(match,file),JSON.stringify(auto,null,2)+'\n');
        const replyTrials=auto.replies.flatMap(r=>r.choices),lines=auto.replies.flatMap(r=>r.continuations);
        const bounded=new Map();
        for(const row of auto.rows.filter(a=>a.bounded)){
          const b=row.bounded,lane=bounded.get(b.base)??{base:b.base,unit:row.unit,entry:row.entry,proof:b.proof,total:b.total,excluded:b.excluded,
            remaining:b.remaining,attempted:0,accepted:0,ref:'original-deployment-boundaries/'+b.base+'.json'};
          lane.attempted++;if(row.receipt)lane.accepted++;bounded.set(b.base,lane);
        }
        const guided=auto.rows.filter(r=>r.objective).map(r=>({unit:r.unit,entry:r.entry,action:r.action,receipt:r.receipt??null,
          status:r.status,line:r.line??null,point:r.parameters.path.at(-1),goal:r.objective.goal,base:r.objective.baseReceipt,
          baseDistance:Math.sqrt(r.objective.previousDistanceSquared)/1000,distance:Math.sqrt(r.objective.distanceSquared)/1000}));
        const endpointAttempts=auto.rows.filter(row=>row.endpointGrid);
        const endpoints={attempted:endpointAttempts.length,signed:endpointAttempts.filter(row=>row.receipt).length,
          rejected:endpointAttempts.filter(row=>row.status==='rejected').length};
        const members=new Map();
        for(const row of auto.rows.filter(r=>r.memberGrid)){
          const m=row.memberGrid,g=members.get(m.region)??{base:m.base,member:m.member,unit:row.unit,retained:m.retained,
            excluded:m.excluded,total:m.total,attempted:0,signed:0,rejected:0};
          g.attempted++;if(row.receipt)g.signed++;if(row.status==='rejected')g.rejected++;members.set(m.region,g);
        }
        const jointMembers=auto.rows.filter(r=>r.jointGrid).map(r=>({unit:r.unit,entry:r.entry,action:r.action,task:r.line??null,
          receipt:r.receipt??null,status:r.status,...r.jointGrid}));
        automatic={file,guided,endpoints,jointMembers,entryBudgets:entryCoverageBudgets(),members:[...members.values()],bounded:[...bounded.values()],attempted:auto.attempted,newActions:auto.newActions,reused:auto.reused,rejected:auto.rejected,published:auto.published,
          replyTrials:replyTrials.length,replyPlacements:new Set(replyTrials.map(r=>r.receipt).filter(Boolean)).size,replyLines:new Set(lines.map(r=>r.task)).size,
          advancedReplies:lines.filter(r=>r.advancedBeyondReply).length,terminalReplies:lines.filter(r=>r.terminal).length};
        if(firstDeployments){
          firstDeployments.automatic=automatic;
          const openings=new Map(firstDeployments.rows.flatMap(group=>group.actions.map(a=>[a.receipt,a])));
          const repliesAt=new Map(auto.replies.map(r=>[r.placement,r]));
          for(const pair of firstDeployments.formationPairs.filter(p=>p.grid)){
            const grid=pair.grid;
            for(const row of auto.rows.filter(r=>r.pairedGrid?.bases[0]===grid.bases[0]&&r.pairedGrid.bases[1]===grid.bases[1])){
              const probe=row.pairedGrid;assert.deepEqual(probe.proofs,grid.proofs);
              const end=row.parameters.path.at(-1);
              const opening=openings.get(row.receipt),reply=repliesAt.get(row.receipt);
              if(opening)assert.equal(opening.action,row.action);
              grid.attempts.push({base:grid.bases[probe.index%2],index:probe.index,action:row.action,status:row.status,reason:row.reason,
                ...(opening?{bounds:opening.bounds}:{}),
                ...(reply?{opponent:{hand:reply.hand,side:reply.side,parent:reply.parent,finish:reply.finish,finite:reply.finite,
                  domains:reply.domains,responses:reply.continuations}}:{}),
                retained:probe.retained,point:[end.xMilliInches/1000,end.yMilliInches/1000],receipt:row.receipt??null,task:row.line??null});
            }
          }
          const sampled=new Map(auto.rows.filter(r=>r.receipt).map(r=>[r.receipt,r]));
          for(const row of firstDeployments.rows)for(const a of row.actions){
            const trial=sampled.get(a.receipt);
            if(trial){a.automatic=trial.status;if(trial.bounded)a.boundedInput=trial.bounded;}
          }
        }
      }
      let deploymentCoverage=null;
      if(firstDeployments){
        const file='original-deployment-coverage.public.json';
        await atomicWrite(path.join(match,file),JSON.stringify(firstDeployments));
        const {groups,witnessed,units,witnessedUnits,actions}=firstDeployments;
        const starts=firstDeployments.rows.flatMap(row=>row.actions);
        const exact=starts.filter(a=>['player1','player2'].every(s=>a.bounds[s][0]===a.bounds[s][1])).length;
        const narrowed=starts.filter(a=>['player1','player2'].some(s=>a.bounds[s][0]!=='0/1'||a.bounds[s][1]!=='1/1')).length;
        const published=new Set(starts.map(a=>a.action));
        assert.equal(published.size,actions);
        const received=originalTableDeployments(g.binding,g.root);
        const awaitingGraph=received.filter(({receipt})=>!published.has(receipt.proposalHash));
        const atlas=endpointAtlas(firstDeployments),example=atlas?.rows.find(r=>r.region.unit==='raven-8'&&r.region.side==='left')?.region;
        const endpointCoverage=atlas?{file:'original-deployment-endpoints.public.json',groups:atlas.rows.length,
          open:atlas.open.length,leaderEntries:atlas.rows.reduce((n,row)=>n+row.region.leaders.length,0),
          witnesses:new Set(atlas.rows.flatMap(row=>row.witnesses)).size,checks:atlas.rows.reduce((n,row)=>n+row.checks.length,0),
          example:example?{unit:example.unit,side:example.side,total:example.total,excluded:example.excluded,retained:example.retained}:null}:null;
        deploymentCoverage={file,groups,witnessed,units,witnessedUnits,actions,exact,narrowed,endpointCoverage,
          signedActions:actions+awaitingGraph.length,awaitingGraph:awaitingGraph.length,certifiedGroups:firstDeployments.certifiedGroups,formationPairs:firstDeployments.formationPairs,
          positionCoverageComplete:firstDeployments.positionCoverageComplete,optimalityProved:firstDeployments.optimalityProved};
      }
      const {scores:signedScores,losses:signedLosses}=scenarioPrefixSeeds(g),mainJournals=new Set(recordedJournals);
      const earlyScores=signedScores.filter(s=>s.round<mission.terminal.scheduledRoundLimit);
      const scenarioSeeds={total:signedScores.length,beforeFinalRound:earlyScores.length,
        lossReceipts:signedLosses.length,lossOpenings:new Set(signedLosses.map(s=>s.opening)).size,
        lossesBySide:Object.fromEntries(['player1','player2'].map(k=>[k,signedLosses.filter(s=>s.supply[k]>0).length])),
        offMain:earlyScores.filter(s=>!mainJournals.has(s.journal)).length,openings:new Set(earlyScores.map(s=>s.opening)).size,
        byRound:Array.from({length:mission.terminal.scheduledRoundLimit},(_,i)=>signedScores.filter(s=>s.round===i+1).length)};
      const rows=new Map(g.coverage.map(p=>[p.journal,p]));
      const openingPaths=rows.get(g.root).actions.filter(a=>a.kind==='deploy'&&a.outcomes.length===1&&a.outcomes[0].outcome==='forced').flatMap(a=>{
        const placement=a.outcomes[0].child,path=forcedOpeningPath({rows},placement);
        return path?[{placement,unit:a.unit,action:a.action,...path}]:[];
      });
      const statusAbilities=deploymentCoordinateParents(rows.get(g.root)).flatMap(({parent})=>{
        const budget=openingStatusBudget(g.root,parent,rows.get(parent).state,g.binding);
        return (budget?.domains??[]).map(d=>({...d,parent,hand:rows.get(parent).revision+1,depth:rows.get(parent).revision-rows.get(g.root).revision}));
      });
      const deployed=deploymentCoordinateParents(rows.get(g.root));
      const placementCoordinates=deployed.map(r=>({...r,...coordinateBudgetStatus(r.parent)})).filter(r=>r.attempted);
      const placementPaths=deployed.map(r=>({...r,...coordinateBudgetStatus(r.parent,'relocation')})).filter(r=>r.attempted);
      const signedMotion=new Set(placementPaths.filter(r=>r.distinct).map(r=>r.parent));
      const pairedPaths=(deploymentCoverage?.formationPairs??[]).flatMap(pair=>{
        const placements=[pair.receipt,pair.referenceReceipt];
        if(!placements.every(p=>signedMotion.has(p)))return [];
        const compared=formationRelocations({root:g.root,placements},{data:g,rows,sha256:graphDigest});
        if(!compared?.matches.length)return [];
        return [{selected:pair.selected,reference:pair.reference,placements,matches:compared.matches.length}];
      });
      const coordinateReplies=placementCoordinates.flatMap(r=>coordinateReplyComparisons({root:g.root,parent:r.parent},{data:g,rows}).pairs.map(p=>({
        parent:r.parent,points:p.lines.map(l=>l.point),common:p.common,budget:p.budget,attempted:p.inputs.reduce((n,i)=>n+i.outcomes.filter(Boolean).length,0),
        file:'coordinate-replies/'+p.id+'/comparison.public.json'
      })));
      const openingReactions=openingReactionCoverage(g.root,g.binding,new Set(rows.get(g.root).actions.flatMap(a=>a.outcomes.map(o=>o.child))));
      const openingBoundsFile='opening-bound-requirements.public.json';
      let openingBounds=null;
      if(fs.existsSync(path.join(match,openingBoundsFile))){
        const checked=read(openingBoundsFile);
        if(checked.graphSha256===graphDigest){
          assert.equal(checked.root,g.root);assert.equal(checked.binding,g.binding);
          assert.equal(checked.deployments,rows.get(g.root).actions.filter(a=>a.kind==='deploy').length);
          assert.equal(checked.queries,4*checked.deployments);
          openingBounds={file:openingBoundsFile,deployments:checked.deployments,queries:checked.queries,open:checked.open,entryReactions:checked.entryReactions??null};
        }
      }
      originalGraph={openingReplyContinuations:openingReplyContinuationCoverage(g.root,g.binding),statusAbilities,diceMaterial:originalDiceMaterialSummary(g,indexedOriginalReceipt),openingBounds,conditionedComparison:firstBoundComparison(graphDigest),openingPaths,openingReactions,placementCoordinates,placementPaths,pairedPaths,coordinateReplies,requestedFinite:finiteRequestedProgress(g,independentAudit?.allPublishedValuesMatched===true),forcedEndingProofs:independentAudit?.allPublishedValuesMatched?forcedEndingLedger(g):[],terminalMenuScans:checkedTerminalMenuScans(g),terminalFrontier:terminalDecisionFrontier(g),terminalSeatFrontiers:independentAudit?.allPublishedValuesMatched?terminalFrontiersByWinningSeat(g):null,scenarioSeeds,deploymentCoverage,automatic,scoreCounterplay:scoreCounterplayEvidence(g),finiteForks:finiteForkComparisons(g),finalScores:['final-supply-alternative.public.json','final-marker-alternative.public.json'].map(file=>finalScoreComparison(g,recordedJournals,file)).filter(Boolean),sharedResponses:sharedOpeningResponses(g),pairedReplies:pairedReplyProgress(g),endingDecision,endingFollowups,terminalPaths:originalTerminalPaths(g,recordedJournals),independentAudit,terminalCoverage:classified,classSearch,scenarioCoverage:scenarioCoverage(classified,g,signedScores,signedLosses),terminalByOutcome,root:g.root,verifiedThrough:g.verifiedThrough,nodes:g.nodes,edges:g.edges,terminals:g.endings.length,terminalStates:g.terminalStates,
        forks:g.forks.length,openingChoices:opening?.choices.length??0,opponentForks:responses.map(f=>({journal:f.journal,choices:f.choices.length})),
        gaps:g.gaps,player1:g.player1,player2:g.player2};
    }
  }
  const originalChoices=originalChoiceRequests().map(req=>{
    const r=req.receipt,move=originalChoiceStatus(req);assert.equal(req.root,originalGraph.root);assert.equal(r.matchBindingHash,head.matchBindingHash);
    const draft=req.playerDraft;
    const point=draft?.proposal&&draft.room&&r.previousJournalHash===req.root&&r.action.actionType==='deploy'?r.proposal.parameters.path?.at(-1):null;
    return {...(point?{deskOpening:{room:draft.room,proposal:draft.deskProposal,point:[point.xMilliInches/1000,point.yMilliInches/1000]}}:{}),
      task:req.task,root:req.root,parent:r.previousJournalHash,action:r.proposalHash,receipt:r.journalHash,hand:r.postStateRevision,
      side:r.applyingSeatKey,unit:r.action.pieceId??null,kind:r.action.actionType,ability:r.action.abilityName??null,
      progress:move,file:'original-graph-requests/'+req.task+'.json',
      statusFile:move.revision==null?null:'original-score-lines/'+req.task+'/status.public.json'};
  });
  const draftFile='original-player-draft-check.public.json';
  let playerDraft=null;
  if(fs.existsSync(path.join(match,draftFile))){
    const proof=read(draftFile),line=originalChoices.find(row=>row.task===proof.line);
    assert(line);assert.equal(proof.root,line.root);assert.equal(proof.parent,line.parent);
    assert.equal(proof.receipt,line.receipt);assert.equal(proof.nativeProposal,line.action);
    assert.equal(proof.hand,line.hand);assert.equal(hash(proof.desk.proposal),proof.desk.proposalHash);
    assert(proof.duplicateMatched&&proof.comparedSourceParameters);assert.equal(proof.wholePath,line.hand-2);
    playerDraft={unit:line.unit,hand:line.hand,file:draftFile,scene:proof.scene,line:line.task};
  }
  const opponentBudgets=originalGraph?.root?firstOpponentBudgetReport(originalGraph.root):[];
  const result={opponentBudgets,revisedPlayerActions:revisedPlayerCoverage(),revisedValues:revisedValueSummary(),photonDiceContinuations:diceContinuationCoverage(),revisedOpeningInputs:requestedOpeningCoverage(),photonRevision:photonSearchEvidence(),playerDraft,originalChoices,reverse,reverseDigest:hash(reverse),originalOpening,originalGraph,tableIntake,tableReplyCoverage,asOf:new Date().toISOString(),release:'v2',binding:head.matchBindingHash,missionTerminal:mission.terminal,
    path:{openingPath:start?{rootRevision:start.revision,rootJournal:start.journal,firstAction:start.actionRevision,
      signedActions:head.stateRevision-start.revision,replayedActions:Math.max(0,verified.revision-start.revision)}:null,
      handIndex,finalScoreConditions,recordedTerminalCount,verifiedTerminalCount,requiredFifthRoundTerminals:1,combat,committed:head.stateRevision,replayed:verified.revision,byRound,round:head.state.round,phase:head.state.phase,scores:head.state.scores,
      terminal:Boolean(head.state.gameOver),winner,finalActionCount:head.state.gameOver?head.stateRevision:null,
      terminalReason:head.state.gameOver?head.state.terminalReason:null,verifiedJournal:verified.journal,headJournal:journal},
    opening:{terminalCoverage:coverage,root,source:opening.source,binding:opening.binding,version:opening.version,entryGroups:groups.size,witnessedEntryGroups:witnessed.size,
      registeredActions:jobs.length,readableTrees:counted.length,executedInTree:counted.filter(t=>t.openingExecuted).length,
      observedTerminalJournals:ending,unresolvedTerminalJournals,terminalWitnesses:[...witnesses.values()],uniqueObservedTerminalStates:new Set([...witnesses.values()].map(w=>w.state)).size,pendingInReadTrees:pending,reachableTerminalCount:null,positionCoverageComplete:openingProof.positionCoverageComplete,jobs:tables},
    trainingTruth:false};
  result.development=developmentStatus(result);
  await atomicWrite(path.join(match,'fixed-pair-progress.public.json'),JSON.stringify(result,null,2)+'\n');
  if(originalGraph?.endingDecision)await atomicWrite(path.join(match,'ending-choice-ledger.zh-CN.md'),endingChoiceTable(result));
  await atomicWrite(path.join(match,'fixed-pair-progress.zh-CN.md'),fixedPairStatusTable(result));
  return result;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {path:route,opening}=await writeFixedPairProgress();
  console.log(JSON.stringify({committed:route.committed,replayed:route.replayed,terminal:route.terminal,
    studyJobs:opening.registeredActions,studyTrees:opening.readableTrees,studyEndings:opening.observedTerminalJournals}));
}
