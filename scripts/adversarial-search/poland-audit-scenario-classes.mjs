import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateRawSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {originalGraph,indexedOriginalReceipt,indexedOriginalPath,indexedOriginalRound} from './poland-original-graph-replay.mjs';
import {terminalClassIndex,classView} from './poland-terminal-classes.mjs';
import {terminalDecisionFrontier,terminalFrontiersByWinningSeat,reachableTerminalStates} from './poland-terminal-coverage.mjs';
import {fixedScenarioRules,leadRequirement,liveLeadRequirement} from './poland-scenario-lead.mjs';
import {scenarioPrefixSeeds,scenarioRequests,scenarioStatus} from './poland-terminal-scenarios.mjs';

const folder=new URL('equipped-match/',directory),graph=originalGraph(),g=graph.data;
const file=new URL('original-action-graph.public.json',folder),bytes=fs.readFileSync(file);
assert.deepEqual(JSON.parse(bytes).coverage,g.coverage);
const graphDigest=createHash('sha256').update(bytes).digest('hex');
const nativeAuditFile=new URL('original-action-graph-audit.public.json',folder);
const nativeAudit=fs.existsSync(nativeAuditFile)?JSON.parse(fs.readFileSync(nativeAuditFile)):null;
const menuAuditMatches=nativeAudit?.graphSha256===graphDigest&&nativeAudit.binding===g.binding&&nativeAudit.root===g.root&&
  nativeAudit.nodes===g.nodes&&nativeAudit.edges===g.edges&&nativeAudit.allPublishedNodeAndActionBoundsMatched===true;
const index=terminalClassIndex(g),rules=fixedScenarioRules(g.binding),limit=rules.terminal.scheduledRoundLimit;
const unknown='unresolved',visited=new Map(),ends=new Map(g.endings.map(end=>[end.journal,end]));
function endingClass(p){
  const end=ends.get(p.journal),r=indexedOriginalReceipt(g.root,p.journal);assert(end);
  const event=r.events.find(e=>e.type==='mission_end_game_checked'&&e.terminal);
  if(!event||!['win','draw'].includes(event.result))return unknown;
  assert.equal(event.reason,end.reason);assert.equal(event.round,end.round);
  const side=event.result==='draw'?'draw':event.winnerSideKey;assert.equal(side,end.outcome);
  const diff=end.scores.player1-end.scores.player2,lead=side==='player1'?diff:-diff;
  if(end.reason==='army_elimination'&&side!=='draw')return end.reason+'/any/'+side;
  if(end.reason==='mission_scheduled_round_limit'&&end.round===limit&&Math.abs(diff)<rules.terminal.immediateLeadThresholdVp&&
      (side==='draw'?diff===0:lead>0))return end.reason+'/scheduled/'+side;
  if(end.reason==='mission_hold_position_special_lead_10_plus'&&side!=='draw'&&lead>=rules.terminal.immediateLeadThresholdVp)
    return end.reason+'/'+(end.round===limit?'scheduled':'before_limit')+'/'+side;
  return unknown;
}
function compare(actual,reported){
  assert.equal(!actual.has(unknown),reported.closed);
  assert.deepEqual([...actual].filter(k=>k!==unknown).sort(),reported.reached);
}
let checkedActions=0;
function visit(p){
  if(visited.has(p.journal))return visited.get(p.journal);
  const possible=new Set();
  if(p.menu==='terminal')possible.add(endingClass(p));
  else{
    if(!['verified_finite','verified_singleton'].includes(p.menu))possible.add(unknown);
    for(const a of p.actions){
      const branch=new Set();let weight=0;
      for(const e of a.outcomes){
        const child=graph.rows.get(e.child);assert.equal(p.revision+1,child.revision);
        const childValues=visit(child);
        if(e.weight<=0||e.outcome==='unknown'){branch.add(unknown);continue;}
        for(const value of childValues)branch.add(value);
        weight+=e.weight;
      }
      if(weight!==a.total)branch.add(unknown);
      for(const value of branch)possible.add(value);
      compare(branch,index.choices.get(p.journal).get(a.action));checkedActions++;
    }
  }
  compare(possible,index.positions.get(p.journal));visited.set(p.journal,possible);return possible;
}
visit(graph.rows.get(g.root));assert.equal(visited.size,graph.rows.size);
// Check the backwards links against the independently traversed paths from the deployment root.
const allParents=terminalDecisionFrontier(g,{includeAncestors:true}),nearestParents=terminalDecisionFrontier(g);
function witnessSet(report){
  return new Set(report.rows.flatMap(p=>p.witnesses.map(w=>[p.parent,w.action,w.child,w.journal].join('/'))));
}
const expectedPaths=witnessSet(allParents),expectedNearest=witnessSet(nearestParents);
const ancestorSearch={decisions:allParents.rows.length,nearest:nearestParents.rows.length,witnessLinks:expectedPaths.size};
const seatReports=terminalFrontiersByWinningSeat(g);
const seatChecks=Object.entries(seatReports).map(([seat,report])=>({
  seat,expected:witnessSet(report),closed:new Set(report.closedToRoot),pending:new Set(report.pendingRulings),path:[]
}));
ancestorSearch.winningSeats={};
for(const {seat,expected,closed,pending} of seatChecks){
  const rows=seatReports[seat].rows;
  for(const row of rows){
    const actions=graph.rows.get(row.parent).actions;
    assert.equal(row.exactActions,actions.filter(a=>a.bounds[seat][0]===a.bounds[seat][1]).length);
  }
  ancestorSearch.winningSeats[seat]={decisions:rows.length,witnessLinks:expected.size,closedToRoot:closed.size,pendingRulings:pending.size};
}
const path=[];
function auditPath(p){
  if(p.menu==='terminal'){
    const end=ends.get(p.journal);assert(end);
    const ruled=['player1','player2','draw'].includes(end.outcome);
    for(const check of seatChecks){
      if(!ruled)assert(check.pending.delete(p.journal));
      else if(check.path.length)assert(check.expected.delete(check.path.at(-1)+'/'+p.journal));
      else assert(check.closed.delete(p.journal));
    }
    if(!ruled)return;
    for(const link of path)assert(expectedPaths.delete(link+'/'+p.journal));
    if(path.length)assert(expectedNearest.delete(path.at(-1)+'/'+p.journal));
    return;
  }
  const openSeats=seatChecks.filter(({seat})=>p.bounds[seat][0]!==p.bounds[seat][1]);
  const unresolved=openSeats.length>0;
  for(const a of p.actions)for(const edge of a.outcomes){
    const link=[p.journal,a.action,edge.child].join('/');
    if(unresolved)path.push(link);
    for(const check of openSeats)check.path.push(link);
    auditPath(graph.rows.get(edge.child));
    for(const check of openSeats)check.path.pop();
    if(unresolved)path.pop();
  }
}
auditPath(graph.rows.get(g.root));assert.equal(expectedPaths.size,0);assert.equal(expectedNearest.size,0);
for(const {expected,closed,pending} of seatChecks)assert.equal(expected.size+closed.size+pending.size,0);
assert.deepEqual(nearestParents.closedToRoot,allParents.closedToRoot);
const forExample=p=>({hand:p.revision,journal:p.journal,side:p.side,menu:p.menu,menuEvidence:p.menuEvidence??null,
  legal:p.legalActions?.length??(p.onlyAction?1:null),moves:p.actions.length,closed:index.positions.get(p.journal).closed,
  reached:classView(index,index.positions.get(p.journal)).reached});
const settled=g.coverage.filter(p=>p.menu!=='terminal'&&index.positions.get(p.journal).closed);
const deepest=settled.slice().sort((a,b)=>b.actions.length-a.actions.length||a.revision-b.revision)[0];
const examples={closed:deepest?forExample(deepest):null};
const partial=g.coverage.find(p=>p.actions.some(a=>a.bestFor?.length&&a.bounds.player2[0]===a.bounds.player2[1]&&
  !index.choices.get(p.journal).get(a.action).closed&&index.choices.get(p.journal).get(a.action).reached.length));
if(partial){
  const example=partial.actions.find(a=>a.bestFor?.length&&a.bounds.player2[0]===a.bounds.player2[1]&&
    !index.choices.get(partial.journal).get(a.action).closed&&index.choices.get(partial.journal).get(a.action).reached.length);
  examples.exactValueWithOpenClasses={parent:partial.journal,hand:partial.revision+1,action:example.action,
    kind:example.kind,receipt:example.outcomes[0].child,player2:example.bounds.player2,classes:classView(index,index.choices.get(partial.journal).get(example.action))};
}
// Replay the five native score events on the main line using the signed marker control, score and prior total.
let before={player1:0,player2:0};
const nativeScores=[],sides=['player1','player2'];
for(const n of [1,2,3,4,5]){
  const packet=JSON.parse(fs.readFileSync(new URL('regression-round-'+n+'.public.json',folder)));
  assert.equal(packet.binding,g.binding);
  const score=indexedOriginalReceipt(g.root,packet.scoring.journal).events.find(e=>e.type==='mission_victory_points_scored');
  const control=indexedOriginalReceipt(g.root,packet.scoring.controlJournal).events.find(e=>e.type==='mission_marker_control_determined');
  assert.equal(score.round,n);assert.equal(control.round,n);
  for(const side of sides){
    let objectives=0;
    for(const marker of control.markerResults.filter(m=>m.isActivated&&m.nextControlSideKey===side)){
      if(n>=rules.startsRound)objectives+=rules.points[side].find(m=>m.number===marker.markerNumber).vp;
    }
    assert.equal(objectives,score.breakdowns[side].objectiveVp);
    assert.equal(before[side]+objectives+score.breakdowns[side].destroyedEnemySupplyVp,score.resultingScores[side]);
  }
  nativeScores.push({round:n,receipt:packet.scoring.journal,scores:score.resultingScores});before=score.resultingScores;
}
const scoreSeeds=new Map(scenarioPrefixSeeds(g).scores.map(s=>[s.journal,s]));
const starts=scenarioRequests().filter(r=>r.kind==='scored_prefix'&&r.goal.reason==='mission_hold_position_special_lead_10_plus')
  .map(r=>{const s=scoreSeeds.get(r.seed);assert(s);return {task:r.task,seed:r.seed,round:s.round,scores:s.scores,goal:r.goal,
    requirement:leadRequirement(rules,r.goal,s.scores,s.round)};});
const roundTrace=[];
for(const start of starts.filter(r=>r.round===limit-1&&r.requirement?.minimumNetSupplyVp>0)){
  const seed=indexedOriginalReceipt(g.root,start.seed),parent=seed.previousJournalHash;
  if(roundTrace.some(s=>s.parent===parent))continue;
  const full=indexedOriginalPath(g.root,parent).receipts;
  const recent=indexedOriginalRound(g.root,parent,seed.preGameClock.round);
  assert.deepEqual(recent.map(r=>r.journalHash),full.filter(r=>r.preGameClock.round===seed.preGameClock.round).map(r=>r.journalHash));
  roundTrace.push({seed:start.seed,parent,allHands:full.length,roundHands:recent.length});
}
const controlCounts={};
for(const side of sides){
  const other=side==='player1'?'player2':'player1',markerBySide=rules.points;
  const diffs=[];
  function enumerate(i,delta){
    if(i===markerBySide[side].length){diffs.push(delta);return;}
    enumerate(i+1,delta);enumerate(i+1,delta+markerBySide[side][i].vp);enumerate(i+1,delta-markerBySide[other][i].vp);
  }
  enumerate(0,0);
  const cap=Math.max(...diffs),target=rules.terminal.immediateLeadThresholdVp;
  const need=leadRequirement(rules,{reason:'mission_hold_position_special_lead_10_plus',when:'scheduled',outcome:side},{player1:0,player2:0},limit-1);
  assert.equal(cap,need.markerCeiling);assert.equal(need.minimumNetSupplyVp,target-cap);
  const below=diffs.filter(d=>d+need.minimumNetSupplyVp-1>=target).length,at=diffs.filter(d=>d+need.minimumNetSupplyVp>=target).length;
  assert.equal(below,0);assert(at>0);controlCounts[side]={assignments:diffs.length,cap,minimumNetSupplyVp:need.minimumNetSupplyVp,below,at};
}
const directed=[];
for(const req of scenarioRequests()){
  const status=scenarioStatus(req);if(!status)continue;
  const dir=new URL('original-score-lines/'+req.task+'/',folder),seen=new Set();
  for(const row of status.steps.filter(s=>s.decision==='scenario_probe')){
    const {receipt:r,probe}=JSON.parse(fs.readFileSync(new URL(row.revision+'.json',dir)));
    if(!probe?.lead&&!probe?.pursuit)continue;
    const purpose=probe.pursuit?'approach_unit':probe.target?'attack':'approach_marker';
    if(seen.has(purpose))continue;
    const get=(hand,journal,state)=>{
      const cp=JSON.parse(inflateRawSync(fs.readFileSync(new URL(hand+'.deflate',dir))));
      assert.equal(cp.matchBindingHash,g.binding);assert.equal(cp.journalHeadHash,journal);assert.equal(cp.stateRevision,hand);
      assert.equal(cp.stateHash,state);assert.equal(hash(cp.state),state);return cp.state;
    };
    const {journalHash,refereeSignature,audit,...body}=r;
    assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
    assert.equal(r.matchBindingHash,g.binding);assert.equal(r.journalHash,row.journal);assert.equal(r.postStateHash,row.state);
    const pre=get(row.revision-1,r.previousJournalHash,r.preStateHash),post=get(row.revision,r.journalHash,r.postStateHash);
    const lead=liveLeadRequirement(req,pre);assert.deepEqual(lead,probe.lead??null);
    const checked={task:req.task,hand:row.revision,source:req.seed,parent:r.previousJournalHash,receipt:r.journalHash,
      kind:r.action.actionType,unit:r.action.pieceId,purpose,point:null,lead,scores:post.scores,
      ref:'original-score-lines/'+req.task+'/'+row.revision+'.json'};
    const params=r.proposal.parameters;
    if(params?.path?.length){
      const point=params.path.at(-1),model=(state,id)=>state.pieces.find(p=>p.id===r.action.pieceId).models.find(m=>m.id===id);
      const end=model(post,params.leadingModelId);checked.point=[end.xInches,end.yInches];
      assert(Math.abs(end.xInches-point.xMilliInches/1000)<=0.001&&Math.abs(end.yInches-point.yMilliInches/1000)<=0.001);
      if(probe.pursuit){
        const target=probe.pursuit;
        const distance=state=>{
          const piece=state.pieces.find(p=>p.id===target.unit);assert.notEqual(piece.sideKey,r.applyingSeatKey);
          const dst=piece.models.find(m=>m.id===target.model);assert(dst.isOnField&&!dst.isDestroyed);
          const src=model(state,params.leadingModelId);return Math.hypot(src.xInches-dst.xInches,src.yInches-dst.yInches);
        };
        const from=distance(pre),to=distance(post);
        assert(Math.abs(target.fromInches-from)<0.002&&Math.abs(target.toInches-to)<0.002&&to<from);
        checked.pursuit={unit:target.unit,model:target.model,from,to};
      }
    }
    directed.push(checked);seen.add(purpose);
  }
}
const inventory=reachableTerminalStates(g);
const inventoryClosed=menuAuditMatches&&inventory.frontiers===0&&inventory.openMenus===0&&inventory.partialDice===0&&
  inventory.pendingRulings===0&&nativeAudit.terminalRulingsPending?.length===0;
const terminalStateInventory={positions:inventory.positions,observed:inventory.states.length,stateDigest:hash(inventory.states),
  frontiers:inventory.frontiers,openMenus:inventory.openMenus,partialDice:inventory.partialDice,pendingRulings:inventory.pendingRulings,
  denominator:inventoryClosed?inventory.states.length:null};
const result={at:new Date().toISOString(),root:g.root,binding:g.binding,graphSha256:graphDigest,nativeMenuAudit:menuAuditMatches?'original-action-graph-audit.public.json':null,
  positions:visited.size,checkedActions,terminalReceipts:g.endings.length,terminalStateInventory,settledNonterminals:settled.length,settledChoices:index.settledChoices,
  rootClasses:classView(index,index.positions.get(g.root)),examples,mission:rules.mission,markerValues:rules.points,nativeScores,controlCounts,
  scoredScenarioStarts:starts,roundTrace,directed,ancestorSearch,trainingTruth:false};
writeJson(new URL('terminal-class-search-audit.public.json',folder),result,{flush:true});
console.log(JSON.stringify({positions:result.positions,checkedActions,settled:settled.length,closedChoices:index.settledChoices,controlCounts,example:examples.closed}));
