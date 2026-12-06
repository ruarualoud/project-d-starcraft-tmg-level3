import assert from 'node:assert/strict';
import fs from 'node:fs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {readVerifiedPosition} from './poland-verified-positions.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {finiteChoiceMenu,requestFiniteChoice} from './poland-finite-choice-requests.mjs';
import {nextScenarioSeed,scenarioCoverage,scenarioRequests,scenarioPrefixSeeds,scenarioWindowPassed} from './poland-terminal-scenarios.mjs';
import {terminalCoverage,terminalDecisionFrontier} from './poland-terminal-coverage.mjs';
import {fileURLToPath} from 'node:url';
import {directory} from './poland-budget-root.mjs';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {replyTrialCandidates} from './poland-refine-terminal-reply.mjs';
import {readOriginalMenu} from './poland-original-menu-proof.mjs';
import {originalGraph,forcedOpeningPath,indexedOriginalReceipt,originalPositionChoices} from './poland-original-graph-replay.mjs';
import {originalReplyLine,originalReplyBounds} from './poland-original-reply-replay.mjs';
import {originalChoiceKey} from './poland-original-choice-key.mjs';
import {searchLineBounds} from './poland-branch-values.mjs';
import {knownOriginalTransition,keepOriginalTransition} from './poland-original-transition.mjs';
import {originalChoiceRequests,originalChoiceStatus} from './poland-original-choice-requests.mjs';
import {withFormation} from './poland-long-jobs.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const graph=originalGraph(),g=graph.data,root=graph.rows.get(g.root);
function checkWitnesses(position){
  const byAction=new Map();
  for(const end of g.endings){
    let id=end.journal;
    while(graph.parents.has(id)){
      const link=graph.parents.get(id);
      if(link.p===position){
        const group=byAction.get(link.a.action)??new Map();
        group.set(end.outcome,(group.get(end.outcome)??0)+1);byAction.set(link.a.action,group);break;
      }
      id=link.p.journal;
    }
  }
  for(const cmd of originalPositionChoices(graph,position)){
    const counts=Object.fromEntries(cmd.reached.map(x=>[x.outcome,x.count]));
    assert.deepEqual(counts,Object.fromEntries(byAction.get(cmd.action)??[]));
    for(const witness of cmd.reached){
      const end=g.endings.find(e=>e.journal===witness.journal);
      assert.equal(end.outcome,witness.outcome);assert.deepEqual(end.scores,witness.scores);
      let id=end.journal,steps=0,rolls=0,total=1n,known=true;
      while(id!==position.journal){
        const r=indexedOriginalReceipt(g.root,id);assert(r);steps++;
        const spec=r.chanceReveal?.spec;
        if(spec){rolls++;if(spec.kind==='fixed_roll_sequence'&&spec.faces===6)total*=6n**BigInt(spec.count);else known=false;}
        if(r.previousJournalHash===position.journal)assert.equal(r.proposalHash,cmd.action);
        id=r.previousJournalHash;
      }
      assert.equal(witness.steps,steps);assert.equal(witness.diceSteps,rolls);assert.equal(witness.routeWeight,known?'1/'+total:null);
    }
  }
}
function checkCounterCandidates(position,receipt,spaceRoot,witnessMarkers){
  const store=new URL('equipped-match/ending-tree/positions/'+position.journal+'.deflate',directory);
  const {room}=restoreEquippedPolandRoom(),parent=indexedOriginalReceipt(g.root,position.journal);
  const env=readVerifiedPosition(room.engine,room.initial,parent,store),study=studyFor(env,{},room),state=env.state;
  const menu=savedDecisionSpace(spaceRoot,position.journal);
  assert.equal(menu.space.legalSpaceHash,receipt.legalSpaceHash);
  const markers=witnessMarkers??state.officialMissionMarkerPlacement.missionMarkers.map(m=>({number:m.number}));
  const candidates=replyTrialCandidates(menu.space,state,markers);
  assert.equal(new Set(candidates.map(o=>o.key)).size,candidates.length);
  const matches=candidates.filter(o=>o.proposal.domainId===receipt.proposal.domainId&&
    (receipt.proposal.parameters?.targetUnitId?o.proposal.parameters.targetUnitId===receipt.proposal.parameters.targetUnitId:o.key===receipt.proposalHash));
  assert(matches.some(c=>{
    const v=study.engine.preview({envelope:env,seatAuthority:study.auth[receipt.applyingSeatKey],proposal:c.proposal,
      expectedStateHash:env.stateHash,expectedStateRevision:env.stateRevision,
      expectedMatchBindingHash:env.matchBindingHash,expectedLegalSpaceHash:receipt.legalSpaceHash});
    return v.ok&&v.preview.core.proposalHash===receipt.proposalHash&&hash(v.preview.core.proposal)===hash(receipt.proposal);
  }),'no automatic proposal reproduced the original signed action');
}
const spaceRoot=fileURLToPath(new URL('deployment-to-outcome/',directory));
checkWitnesses(root);
const frontier=terminalDecisionFrontier(g);
const reviewed=new Set([...frontier.closedToRoot,...frontier.pendingRulings]);
for(const f of frontier.rows){
  const p=graph.rows.get(f.parent);assert.equal(p.revision+1,f.hand);assert.equal(p.side,f.side);
  assert(['player1','player2'].some(s=>p.bounds[s][0]!==p.bounds[s][1]));
  for(const w of f.witnesses){
    assert(!reviewed.has(w.journal));reviewed.add(w.journal);
    const end=g.endings.find(e=>e.journal===w.journal);assert.equal(end.outcome,w.outcome);assert.equal(end.revision,w.hand);
    let journal=w.journal;
    while(journal!==w.child){const {p:later}=graph.parents.get(journal);
      assert(['player1','player2'].every(s=>later.bounds[s][0]===later.bounds[s][1]));journal=later.journal;}
    const incoming=graph.parents.get(w.child);assert.equal(incoming.p,p);assert.equal(incoming.a.action,w.action);
  }
}
assert.deepEqual([...reviewed].sort(),g.endings.map(e=>e.journal).sort());
const verifiedMenus=g.coverage.filter(p=>p.declaredLegalActions?.length>1)
  .map(p=>finiteChoiceMenu({root:g.root,parent:p.journal},graph)).filter(Boolean);
assert(verifiedMenus.length);
for(const menu of verifiedMenus){
  const p=graph.rows.get(menu.parent);
  assert.deepEqual(menu.options.map(o=>o.action).sort(),[...p.declaredLegalActions].sort());
  assert.equal(new Set(menu.options.map(o=>o.id)).size,menu.options.length);
  const visited=menu.options.filter(o=>o.receipt);
  assert.equal(visited.length,p.actions.length);
  for(const x of visited){
    const a=p.actions.find(a=>a.action===x.action);
    assert.equal(graph.parents.get(x.receipt).p,p);assert.deepEqual(x.bounds,a.bounds);
    assert.deepEqual(x.bestFor,a.bestFor??[]);
    for(const f of x.frontiers){
      let link=graph.parents.get(f.parent);
      while(link&&link.p!==p)link=graph.parents.get(link.p.journal);
      assert.equal(link?.a.action,x.action);assert.equal(graph.parents.get(f.child).p.journal,f.parent);
      assert.equal(f.hand,graph.rows.get(f.parent).revision+1);
    }
  }
}
const selectedMenu=verifiedMenus.find(m=>m.options.some(o=>o.kind==='choose_first_actor'));
assert.deepEqual(selectedMenu.options.map(o=>o.first).sort(),['player1','player2']);
const already=selectedMenu.options.find(o=>o.receipt),query={root:g.root,parent:selectedMenu.parent,action:already.action};
assert.equal(requestFiniteChoice(query).status,'visited');
assert.equal(requestFiniteChoice({...query,action:'f'.repeat(64)}),null);
assert.equal(requestFiniteChoice({...query,root:query.parent}),null);
const choices=originalPositionChoices(graph,root);
for(const c of choices){
  let id=c.receipt;
  for(const s of c.forcedOpening?.steps??[]){
    const p=graph.rows.get(id),r=indexedOriginalReceipt(g.root,s.receipt);
    assert.equal(s.parent,id);assert.equal(r.previousJournalHash,id);
    assert.equal(r.proposalHash,s.action);assert.equal(r.applyingSeatKey,s.side);assert.equal(r.postStateRevision,s.hand);
    assert(!r.chanceReveal&&!r.manualAdjudication);
    assert.deepEqual(p.declaredLegalActions??p.legalActions??[p.onlyAction],[s.action]);
    const menu=s.menuEvidence?.startsWith('original-menu-proofs/')?readOriginalMenu(id):null;
    if(menu)assert.deepEqual(menu.actions,[s.action]);
    assert.equal(p.actions.length,1);assert.deepEqual(p.bounds,graph.rows.get(s.receipt).bounds);id=s.receipt;
  }
  if(c.forcedOpening){
    assert.equal(c.forcedOpening.through,id);assert.equal(c.forcedOpening.tried,graph.rows.get(id).actions.length);
    assert.deepEqual(c.forcedOpening.bounds,{player1:c.interval,player2:c.protossInterval});
    const path=c.forcedOpening,first=graph.rows.get(c.receipt),a=first.actions[0];
    const shortened=firstRow=>forcedOpeningPath({rows:new Map(graph.rows).set(c.receipt,firstRow)},c.receipt);
    assert.equal(shortened({...first,menu:'open',onlyAction:null,declaredLegalActions:undefined}),null);
    assert.equal(shortened({...first,actions:[{...a,missing:1,total:2}]}),null);
    assert.equal(shortened({...first,actions:[{...a,outcomes:[{...a.outcomes[0],outcome:'unknown'}]}]}),null);
    assert(path.steps.length>0);
  }
}

for(const route of g.finiteEndingRoutes??[]){
  const alternative=graph.parents.get(route.child),src=graph.parents.get(route.source.child);
  assert.equal(src.p,alternative.p);
  let first=alternative;while(first.p.journal!==g.root)first=graph.parents.get(first.p.journal);
  const opening=choices.find(c=>c.action===first.a.action),inPath=opening.endingComparisons.filter(c=>c.parent===route.parent&&c.alternative.choice.journal===route.child);
  assert.equal(inPath.length,1);const [shown]=inPath;
  for(const other of choices.filter(c=>c.action!==opening.action)){
    assert(!other.endingComparisons?.some(c=>c.parent===route.parent&&c.alternative.choice.journal===route.child));
  }
  assert.equal(shown.legal,src.p.declaredLegalActions.length);assert.equal(shown.tried,src.p.actions.length);
  assert.equal(shown.hand,src.p.revision+1);assert.equal(shown.parentStep,src.p.revision-root.revision);
  assert.deepEqual(shown.source.bestFor,src.a.bestFor??[]);
  assert.deepEqual(shown.alternative.bestFor,alternative.a.bestFor??[]);
  assert.equal(shown.strongestKnown,src.p.actions.some(a=>a.bestFor?.includes(src.p.side)));
  assert.deepEqual(shown.source.bounds,src.a.bounds);assert.deepEqual(shown.alternative.bounds,alternative.a.bounds);
  const signed=indexedOriginalReceipt(g.root,route.child);
  assert.deepEqual(shown.alternative.choice.payment,signed.proposal.parameters?.paymentCardInstanceIds);
  assert.equal(shown.source.end.journal,route.source.journal);
  if(route.end)assert.equal(shown.alternative.end.journal,route.end);
}

// A cross-opening comparison must have an independently replayable parent and the same complete opponent input.
const commonInputs=new Map();
for(const c of choices)for(const menu of c.opponentMenus??[]){
  assert.equal(menu.placement,c.receipt);
  const parent=indexedOriginalReceipt(g.root,menu.parent);
  if(menu.finish){assert.equal(parent.journalHash,menu.finish);assert.equal(parent.previousJournalHash,c.receipt);assert.equal(parent.action.actionType,'finish_activation');}
  else assert.equal(menu.parent,c.receipt);
  for(const cmd of menu.replies){
    const r=indexedOriginalReceipt(g.root,cmd.receipt);
    assert.equal(r.previousJournalHash,menu.parent);assert.equal(r.preStateHash,parent.postStateHash);assert.equal(r.postStateRevision,menu.hand);
    assert.equal(r.applyingSeatKey,menu.side);assert.notEqual(r.applyingSeatKey,c.side);
    const full=[r.applyingSeatKey,r.action.actionType,r.action.pieceId??null,r.action.phase,r.action.executorId,r.action.executorVersion,
      r.proposal.kind==='finite'?r.action:r.proposal];
    assert.equal(cmd.input,hash(full));
    if(cmd.kind==='deploy')assert.deepEqual(cmd.parameters,r.proposal.parameters);
    if(commonInputs.has(cmd.input))assert.deepEqual(commonInputs.get(cmd.input),full);
    commonInputs.set(cmd.input,full);
    const edge=graph.parents.get(cmd.receipt);assert.deepEqual(cmd.player1,edge.a.bounds.player1);assert.deepEqual(cmd.player2,edge.a.bounds.player2);
    function checkDescendant(leaf){
      let journal=leaf;while(journal!==cmd.receipt){assert(graph.parents.has(journal));journal=graph.parents.get(journal).p.journal;}
    }
    for(const score of cmd.roundScores){checkDescendant(score.journal);assert.equal(graph.rows.get(score.journal).revision,score.hand);}
    if(cmd.line){checkDescendant(cmd.line.journal);assert.equal(graph.rows.get(cmd.line.journal).revision,cmd.line.hand);
      if(cmd.line.terminal){const end=g.endings.find(e=>e.journal===cmd.line.journal);assert.equal(end?.outcome,cmd.line.outcome);assert.deepEqual(end.scores,cmd.line.scores);}
    }
  }
}

// Migrating a full response creates a separate parent-specific receipt and terminal task.
for(const selected of choices)for(const menu of selected.opponentMenus??[])for(const trial of menu.sharedDeployments??[]){
  const peer=choices.find(r=>r.action===trial.sourceAction&&r.receipt===trial.sourcePlacement);assert(peer&&peer!==selected);
  const sourceMenu=peer.opponentMenus.find(m=>m.parent===trial.sourceParent);
  const source=sourceMenu.replies.find(r=>r.receipt===trial.sourceReply);assert.equal(source.input,trial.input);
  if(trial.status!=='verified'){assert(!trial.reply&&!trial.tasks);continue;}
  const target=menu.replies.find(r=>r.receipt===trial.reply);
  assert.equal(target.input,source.input);assert.notEqual(target.receipt,source.receipt);assert.deepEqual(target.parameters,source.parameters);
  if(trial.tasks){assert.equal(source.continuation.task,trial.tasks.source);assert.equal(target.continuation.task,trial.tasks.target);assert.notEqual(trial.tasks.source,trial.tasks.target);}
}
const report=JSON.parse(fs.readFileSync(new URL('equipped-match/fixed-pair-progress.public.json',directory)));
for(const c of choices)for(const h of c.deploymentGoals??[]){
  const r=indexedOriginalReceipt(g.root,c.receipt),base=indexedOriginalReceipt(g.root,h.baseReceipt);
  assert.equal(r.previousJournalHash,base.previousJournalHash);assert.equal(r.action.pieceId,base.action.pieceId);
  const a=r.proposal.parameters,b=base.proposal.parameters;
  assert.equal(a.leadingModelId,b.leadingModelId);assert.equal(a.entrySegmentId,b.entrySegmentId);
  const dx=a.path[0].xMilliInches-b.path[0].xMilliInches,dy=a.path[0].yMilliInches-b.path[0].yMilliInches;
  assert(a.placements.length>0||b.placements.length===0);assert.equal(a.placements.length,b.placements.length);
  for(const [i,m] of a.placements.entries())assert.deepEqual(m,{...b.placements[i],
    xMilliInches:b.placements[i].xMilliInches+dx,yMilliInches:b.placements[i].yMilliInches+dy});
  const distance=params=>Math.min(...[params.path.at(-1),...params.placements].map(m=>Math.hypot(m.xMilliInches-h.point[0],m.yMilliInches-h.point[1])))/1000;
  assert(Math.abs(distance(a)-h.distance)<1e-9);assert(Math.abs(distance(b)-h.baseDistance)<1e-9);
  assert.equal(g.endings.find(e=>e.journal===h.end).scores.player1,h.scores.player1);
  const got=indexedOriginalReceipt(g.root,h.score).events.find(e=>e.type==='mission_victory_points_scored');
  assert(got.breakdowns[r.applyingSeatKey].objectiveRows.some(x=>x.markerNumber===h.marker&&x.vp>0));
}
const testSeeds=new Map([['a',{opening:'X',state:'A'}],['b',{opening:'X',state:'B'}],['c',{opening:'Y',state:'C'}],['d',{opening:'Z',state:'A'}]]);
const running=[{seed:'a'}],ranked=[...testSeeds.keys()];
assert.equal(nextScenarioSeed('scored_prefix',ranked,running,running,testSeeds),'c');
assert.equal(nextScenarioSeed('scored_prefix',['a','b','d'],running,running,testSeeds),undefined);
assert.equal(nextScenarioSeed('scored_prefix',ranked,[...running,{seed:'c'}],[...running,{seed:'c'}],testSeeds),null);
assert.equal(nextScenarioSeed('deployment',ranked,running,running,testSeeds),null);
const {scores:scenarioSeeds,losses:lossSeeds}=scenarioPrefixSeeds(g);
assert(lossSeeds.length>0);
for(const seed of lossSeeds){
  const r=indexedOriginalReceipt(g.root,seed.journal);
  const damage=r.events.filter(e=>e.type==='supply_loss_recorded'&&e.causeKind==='opponent_attack_damage'&&e.supplyDelta>0);
  for(const side of ['player1','player2']){
    const owned=damage.filter(e=>e.ownerSideKey===side);
    assert.equal(seed.supply[side],owned.reduce((n,e)=>n+e.supplyDelta,0));
    assert.deepEqual(seed.units[side],owned.map(e=>e.unitId));
  }
  let link=graph.parents.get(seed.journal);while(link.p.journal!==g.root)link=graph.parents.get(link.p.journal);
  assert.equal(link.edge.child,seed.opening);
}
const scoreEdges=g.coverage.flatMap(p=>p.actions.filter(a=>a.kind==='score_mission').flatMap(a=>a.outcomes.map(e=>e.child)));
assert.deepEqual(scenarioSeeds.map(s=>s.journal).sort(),scoreEdges.sort());
for(const s of scenarioSeeds){
  let link=graph.parents.get(s.journal);while(link.p.journal!==g.root)link=graph.parents.get(link.p.journal);
  assert.equal(link.edge.child,s.opening);
}
const goals=scenarioRequests(),classes=terminalCoverage(report.missionTerminal,[],g.endings),byGoal=scenarioCoverage(classes,g,scenarioSeeds,lossSeeds);
for(const goal of goals){
  const r=indexedOriginalReceipt(g.root,goal.seed);assert.equal(r.postStateRevision,goal.hand);assert.equal(r.matchBindingHash,goal.binding);
  if(goal.kind==='deployment'){assert.equal(r.previousJournalHash,g.root);assert.equal(r.action.actionType,'deploy');}
  if(goal.kind==='scored_prefix')assert.equal(r.action.actionType,'score_mission');
  const row=byGoal.find(x=>x.runs.some(k=>k.task===goal.task));assert(row);assert.deepEqual(row.goal,goal.goal);
  const run=row.runs.find(r=>r.task===goal.task),first=indexedOriginalReceipt(g.root,run.opening);
  assert.equal(first.previousJournalHash,g.root);assert.equal(first.action.pieceId,run.firstUnit);
  if(goal.kind==='scored_prefix'){
    const seed=scenarioSeeds.find(s=>s.journal===goal.seed);
    assert.equal(seed.opening,run.opening);assert.deepEqual(seed.scores,run.seedScores);assert.equal(seed.round,run.seedRound);
  }
  if(goal.kind==='loss_prefix'){
    const seed=lossSeeds.find(s=>s.journal===goal.seed),side=goal.goal.outcome==='player1'?'player2':'player1';
    assert.equal(goal.goal.reason,'army_elimination');assert(seed.supply[side]>0);
    assert.equal(run.seedRound,seed.round);assert.equal(run.opening,seed.opening);
    assert.deepEqual(run.seedLoss,{side,supply:seed.supply[side],units:seed.units[side]});
    assert.equal(run.actual?.reason==='army_elimination'&&run.actual?.outcome===goal.goal.outcome,run.result==='matched');
  }
  assert.equal(scenarioWindowPassed(goal,{state:{round:5,gameOver:false}}),goal.goal.when==='before_limit');
  for(const run of row.runs.filter(x=>x.result==='matched'))assert(classes.rows.some(x=>x.reason===goal.goal.reason&&x.when===goal.goal.when&&x.outcome===goal.goal.outcome&&x.journals.includes(run.journal)));
}
assert.equal(new Set(goals.map(r=>r.task)).size,goals.length);
const medics=choices.filter(c=>c.unit==='medic-6'&&c.point?.join(',')==='42,2.5');
const pair=medics.find(c=>medics.some(alt=>alt!==c&&JSON.stringify(alt.formation)!==JSON.stringify(c.formation)));
assert(pair);const alt=medics.find(c=>c!==pair&&JSON.stringify(c.formation)!==JSON.stringify(pair.formation));
assert.notEqual(pair.choiceKey,alt.choiceKey);
for(const c of [pair,alt]){
  const r=indexedOriginalReceipt(g.root,c.receipt);
  const fromRoom=withFormation({display:JSON.stringify({ruleActionHash:hash(r.action)}),params:JSON.stringify(r.proposal)});
  assert.equal(fromRoom.choiceKey,c.choiceKey);
  const modified={...r.proposal,parameters:{...r.proposal.parameters,path:[...r.proposal.parameters.path,{xMilliInches:0,yMilliInches:0}]}};
  assert.notEqual(originalChoiceKey(hash(r.action),modified),c.choiceKey);
}
const medicMenu=medics.map(c=>{
  const line=originalReplyLine(g.root,c.receipt),last=line.steps.at(-1);
  return searchLineBounds({...line,step:line.steps.length,state:last.after,journal:last.journal});
}).find(m=>m.activationMenu?.domains.length===7);
assert(medicMenu);assert.equal(medicMenu.activationMenu.finite,0);
assert(medicMenu.activationMenu.domains.some(d=>d.kind==='finish_activation'&&d.verified===1));
const unknown='0'.repeat(64);assert.equal(indexedOriginalReceipt(unknown,pair.receipt),null);
assert.equal(originalReplyLine(g.root,unknown),null);
const main=g.endings.find(e=>e.journal===g.verifiedJournal);
assert(main);const line=originalReplyLine(g.root,main.journal);
function at(step){
  const state=step?line.steps[step-1].after:line.rootState,journal=step?line.steps[step-1].journal:line.rootJournal;
  return {...line,step,state,journal};
}
const last=originalReplyBounds(at(line.steps.length));assert(last.terminal);assert(!last.menuOpen);
assert.deepEqual(last.before.player1,['1/1','1/1']);assert.deepEqual(last.before.player2,['0/1','0/1']);
// A verified terminal receipt can reach the table before its graph snapshot.
const lastRow=graph.rows.get(main.journal);
const previous=originalReplyBounds(at(line.steps.length-1));
assert.equal(previous.terminal,false);
graph.rows.delete(main.journal);
try{
  const signed=originalReplyBounds(at(line.steps.length));
  assert.equal(signed.terminal,true);assert.equal(signed.menuOpen,false);
  assert.deepEqual(signed.before,last.before);assert.deepEqual(signed.ruling,last.ruling);
}finally{graph.rows.set(main.journal,lastRow);}
const fork=line.steps.findIndex(s=>s.kind==='pass'&&graph.rows.get(indexedOriginalReceipt(g.root,s.journal).previousJournalHash)?.declaredLegalActions?.length===264);
assert(fork>0);const source=at(fork),before=originalReplyBounds(source);
assert.equal(before.legalCount,264);assert(before.choices.length>=2);
assert.deepEqual(before.before.player2,['0/1','1/1']);assert.deepEqual(before.chosen.player2,['0/1','0/1']);
assert.deepEqual(before.choices.find(c=>c.action===line.steps[fork].hash).interval,['1/1','1/1']);
for(const c of before.choices){
  const branch=originalReplyLine(g.root,c.receipt);assert.equal(branch.steps.length,fork+1);
  assert.equal(branch.steps[fork-1].journal,source.journal);
  assert.equal(branch.steps[fork].hash,c.action);
}
for(const req of originalChoiceRequests()){
  const r=req.receipt,progress=originalChoiceStatus(req);
  assert.equal(progress.task,req.task);
  const line=originalReplyLine(req.task,r.journalHash);
  assert.equal(line.rootJournal,g.root);assert.equal(line.steps.at(-1).journal,r.journalHash);
  const original=indexedOriginalReceipt(g.root,r.journalHash);
  if(original)assert.equal(original.previousJournalHash,r.previousJournalHash);
  else{
    // A signed table choice can enter the queue while the current graph snapshot is still being published.
    const parent=graph.rows.get(r.previousJournalHash);
    assert.equal(parent.state,r.preStateHash);assert.equal(parent.revision,r.preStateRevision);
    assert(checkedEndingCheckpoint(r));assert.equal(line.steps.at(-1).after,r.postStateHash);
  }
  const seen=knownOriginalTransition(r.previousJournalHash,r.proposalHash);
  assert.equal(seen.journalHash,r.journalHash);
  if(r.action.abilityName==='Quick Strikes')assert.equal(keepOriginalTransition(seen).journalHash,r.journalHash);
}
for(const p of graph.rows.values()){
  for(const a of p.actions.filter(a=>a.sources?.some(s=>s.kind==='search_scoring_move'))){
    const doc=JSON.parse(fs.readFileSync(new URL('equipped-match/score-counterplay/'+p.journal+'.json',directory)));
    const r=indexedOriginalReceipt(g.root,a.outcomes[0].child);
    checkCounterCandidates(p,r,spaceRoot,doc.witness.markers);
  }
  for(const a of p.actions.filter(a=>a.sources?.some(s=>s.kind==='search_marker_trial'))){
    const from=originalPositionChoices(graph,p).find(x=>x.action===a.action);
    const action=indexedOriginalReceipt(g.root,from.receipt);
    assert.equal(from.side,action.applyingSeatKey);assert.equal(action.previousJournalHash,p.journal);
    assert(from.sources.some(s=>s.kind==='search_marker_trial'));
    const point=action.proposal.parameters.path.at(-1);
    assert.deepEqual(from.point,[point.xMilliInches/1000,point.yMilliInches/1000]);
  }
}
for(const p of graph.rows.values())for(const a of p.actions.filter(a=>a.kind==='roll_ranged_attack_hit_pool'&&a.sources?.some(s=>s.kind==='search_counter_response'))){
  checkWitnesses(p);
  const edge=a.outcomes[0],shot=indexedOriginalReceipt(g.root,edge.child),route=originalReplyLine(g.root,edge.child);
  checkCounterCandidates(p,shot,spaceRoot);
  const b=searchLineBounds({...route,step:route.steps.length-1,state:p.state,journal:p.journal});
  const cmd=b.choices.find(c=>c.action===a.action&&c.receipt===edge.child);
  assert.equal(cmd.menuKind,'ranged_attack');assert.equal(cmd.target,shot.proposal.parameters.targetUnitId);
  assert.equal(cmd.coveredWeight,a.total-a.missing);assert.equal(cmd.totalWeight,a.total);
  const pool=cmd.hitPool;
  assert.equal(pool.hit,shot.chanceReveal.spec.layout.hit);assert.equal(pool.surge,shot.chanceReveal.spec.layout.surge??0);
  assert.equal(pool.total,cmd.totalWeight);assert.equal(pool.hitFaces.length,pool.hit);assert.equal(pool.surgeFaces.length,pool.surge);
  if(pool.total<=100000&&pool.weights){
    const expected=Array(pool.hit+1).fill(0);
    for(let ordinal=0;ordinal<pool.total;ordinal++){
      let n=ordinal,k=0;
      for(const threshold of pool.thresholds){
        const f=n%6+1;n=Math.floor(n/6);if(f===6||f>1&&f>=threshold)k++;
      }
      expected[k]++;
    }
    assert.deepEqual(pool.weights,expected);assert(expected[pool.observedHits]>0);
  }
  if(shot.postStateRevision===239&&shot.action.pieceId==='stalker-4'&&pool.hit===4&&pool.surge===1)assert(pool.weights);

  assert(b.activationMenu.domains.some(d=>d.domain===shot.proposal.domainId&&d.kind===cmd.menuKind&&d.resolvedKinds.includes(a.kind)));
}
assert.throws(()=>originalReplyBounds({...source,state:unknown}));assert.throws(()=>originalReplyBounds({...source,binding:unknown}));
console.log(JSON.stringify({opening:choices.length,distinctFormations:true,terminalHand:main.revision,
  decidingHand:line.rootRevision+fork+1,legal:before.legalCount,checked:before.choices.length,branchesVerified:true}));
