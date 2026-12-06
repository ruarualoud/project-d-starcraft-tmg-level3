import {openingStatusBudget} from './poland-opening-status-budget.mjs';
import {readOriginalLineStatus} from './poland-original-line-ledger.mjs';
import {readTerminalReplyTrials} from './poland-refine-terminal-reply.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {evaluateWarmachineExactOwnerChanceDagV1 as evaluate} from '../../../portable-search-kit/reference/src/search/exact-owner-chance-dag-value-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {fileURLToPath} from 'node:url';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {verifiedEquippedStep} from './poland-equipped-history.mjs';
import {checkedMenu,endingMenuPacket,endingTreePacket,verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {rollKernel} from './poland-regress.mjs';
import {originalMenuParents,readOriginalMenu} from './poland-original-menu-proof.mjs';
import {terminalOutcome} from './poland-terminal-outcome.mjs';
import {originalTableDeployments} from './poland-original-table-deployment.mjs';
import {terminalDecisionFrontier} from './poland-terminal-coverage.mjs';
import {coordinateSource} from './poland-coordinate-budget.mjs';
import {registerOpeningReactionChoices} from './poland-search-opening-reactions.mjs';
import {openingReplyInput,originalOpeningReplies} from './poland-original-opening-replies.mjs';
import {tableOpeningReplies} from './poland-table-opening-replies.mjs';
import {addLiveEndingEdges,checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {scenarioRequests,scenarioStatus} from './poland-terminal-scenarios.mjs';
import {choiceParentReceipts,originalChoiceRequest,originalChoiceRequests,originalChoiceStatus} from './poland-original-choice-requests.mjs';
import {requestedOriginalReplies,originalReplyProgress} from './poland-opening-reply-requests.mjs';

const match=new URL('equipped-match/',directory);
const read=name=>JSON.parse(fs.readFileSync(new URL(name,match)));
const exists=name=>fs.existsSync(new URL(name,match));
const probability=(n,d=1)=>({numerator:String(n),denominator:String(d)});
const fraction=q=>q.numerator+'/'+q.denominator;
const sides=['player1','player2'];
const unknown='@open';

function atMost(left,right){
  const [a,b]=left.split('/').map(BigInt),[c,d]=right.split('/').map(BigInt);
  assert(b>0n&&d>0n);return a*d<=c*b;
}
function intersect(a,b){
  const low=atMost(a[0],b[0])?b[0]:a[0],high=atMost(a[1],b[1])?a[1]:b[1];
  assert(atMost(low,high),'Contradictory bounds at the same original position');return [low,high];
}
// A legal action is an owned decision. Only the native dice supply probabilities.
export function solveOriginalGraph(positions,root){
  const graph={nodes:[],edges:[],rootBranches:[{actionKey:'start',successors:[{stateHash:root,probability:probability(1)}]}]};
  const leaves=new Map([[unknown,'unknown']]),gaps={frontiers:0,openMenus:0,partialDice:0},endings=[];
  const add=(parent,action,child,n,d)=>graph.edges.push({fromStateHash:parent,actionKey:action,toStateHash:child,probability:probability(n,d)});
  for(const p of positions.values()){
    if(p.terminal){
      assert.equal(p.actions.size,0);leaves.set(p.journal,p.terminal.outcome);endings.push({journal:p.journal,state:p.state,revision:p.revision,...p.terminal});continue;
    }
    if(!p.actions.size){leaves.set(p.journal,'unknown');gaps.frontiers++;continue;}
    assert(sides.includes(p.side));graph.nodes.push({stateHash:p.journal,decisionKind:'owned_choice',decisionOwnerSideKey:p.side});
    if(p.forced){assert.equal(p.actions.size,1);assert(p.actions.has(p.forced));}
    else if(p.completeMenu){assert.deepEqual([...p.actions.keys()].sort(),[...p.completeMenu].sort());}
    else{add(p.journal,'@unlisted',unknown,1,1);gaps.openMenus++;}
    for(const [key,action] of p.actions){
      let mass=0;
      for(const edge of action.outcomes.values()){
        mass+=edge.weight;
        if(edge.weight)add(p.journal,key,edge.child,edge.weight,action.total);
      }
      assert(mass>=0&&mass<=action.total);
      if(mass<action.total){add(p.journal,key,unknown,action.total-mass,action.total);gaps.partialDice++;}
    }
  }
  const values=new Map();
  for(const side of sides){
    const metrics=new Map([...leaves].map(([id,w])=>[id,w==='unknown'?{lower:0,upper:1}:{lower:Number(w===side),upper:Number(w===side)}]));
    const result=evaluate(graph,{perspectiveSideKey:side,terminalMetricByStateHash:metrics,
      objectives:[{objectiveKey:'lower',dimensionKeys:['lower']},{objectiveKey:'upper',dimensionKeys:['upper']}]});
    assert(result.exactComplete,result.issues.join(', '));
    for(const [i,objective] of result.objectives.entries()){
      const dim=i?'upper':'lower';
      for(const row of objective.policyRows){
        const v=values.get(row.stateHash)??{actions:{}};
        (v[side]??=[])[i]=fraction(row.value[dim]);
        for(const a of row.actionRows){
          if(a.actionKey==='@unlisted')continue;
          const bounds=v.actions[a.actionKey]??={};
          (bounds[side]??=[])[i]=fraction(a.value[dim]);
        }
        values.set(row.stateHash,v);
      }
    }
  }
  for(const [id,v] of values){
    const p=positions.get(id);
    for(const side of sides){
      const maximize=p.side===side,hasOther=!p.forced&&!p.completeMenu;
      for(const [key,a] of Object.entries(v.actions)){
        const [lo,hi]=a[side];
        if(hasOther&&!(maximize?atMost('1/1',lo):atMost(hi,'0/1')))continue;
        if(Object.entries(v.actions).every(([other,b])=>other===key||
          (maximize?atMost(b[side][1],lo):atMost(hi,b[side][0]))))(a.bestFor??=[]).push(side);
      }
    }
  }
  return {gaps,endings,values};
}
export function attachOriginalGraph(report,progress){
  if(!progress||report.binding!==progress.binding||!exists('score-opening-comparison.public.json'))return;
  const plan=read('score-tasks-round-2.public.json'),opening=read('score-opening-comparison.public.json');
  const first=plan.deploymentSources[0],start=report.positions[first.revision];
  assert.equal(plan.binding,report.binding);assert.equal(opening.binding,report.binding);
  assert.equal(first.journal,start.journal);assert.equal(first.state,start.before);assert.equal(opening.sourceJournal,first.journal);
  const positions=new Map(),receipts=new Map(),trialJobs=new Map(),inputSources=new Map();
  function markInput(journal,kind,ref){
    const sources=inputSources.get(journal)??[];
    if(!sources.some(s=>s.kind===kind))sources.push({kind,ref});
    inputSources.set(journal,sources);
  }
  positions.set(first.journal,{journal:first.journal,state:first.state,revision:first.revision,actions:new Map()});
  function add(r,ref){
    const old=receipts.get(r.journalHash);if(old){assert.equal(old.action,r.proposalHash);return;}
    const p=positions.get(r.previousJournalHash);
    assert(p,'Original parent missing for '+ref);
    const {audit,journalHash,refereeSignature,...body}=r;
    assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
    assert.equal(r.matchBindingHash,report.binding);assert.equal(r.roomId,opening.observed.receipts[0].roomId);
    assert.equal(r.preStateHash,p.state);assert.equal(r.preStateRevision,p.revision);assert.equal(r.postStateRevision,p.revision+1);
    assert.equal(r.postGameClock.transition,r.postStateRevision);assert.equal(hash(r.proposal),r.proposalHash);
    assert(!r.manualAdjudication);assert(!p.terminal);
    if(p.side)assert.equal(p.side,r.applyingSeatKey);else p.side=r.applyingSeatKey;
    const k=rollKernel(r),outcome=k.outcomes[0]??{id:'unknown',weight:0};
    assert(k.outcomes.length<=1);
    const cmd=p.actions.get(r.proposalHash)??{total:k.total,kind:r.action.actionType,unit:r.action.pieceId??null,ability:r.action.abilityName??null,
      edgeSide:r.events.find(e=>e.type==='enemy_deployment_edge_locked')?.edgeSide,outcomes:new Map()};
    assert.equal(cmd.total,k.total);assert(!cmd.outcomes.has(outcome.id),'Conflicting receipt for one action and dice at '+ref);
    cmd.outcomes.set(outcome.id,{child:journalHash,weight:outcome.weight,ref});
    p.actions.set(r.proposalHash,cmd);
    assert(!positions.has(journalHash));
    positions.set(journalHash,{journal:journalHash,state:r.postStateHash,revision:r.postStateRevision,actions:new Map()});
    receipts.set(journalHash,{action:r.proposalHash});
  }
  for(const row of report.positions.slice(first.revision)){
    const ref='steps/'+(row.revision+1)+'.json',s=verifiedEquippedStep(row.revision+1);assert(s);
    assert.equal(row.before,s.receipt.preStateHash);assert.equal(row.nextJournal,s.receipt.journalHash);
    add(s.receipt,ref);
    if(row.onlyAction)positions.get(row.journal).forced=row.proposal;
    if(s.frame.terminal)positions.get(row.nextJournal).terminal={outcome:terminalOutcome(s.frame,s.receipt.events),
      round:s.frame.round,scores:s.frame.scores,reason:s.frame.reason};
  }
  assert(positions.has(report.journal));
  function addScoreLine(c,s,request){
    assert(/^[a-f0-9]{64}$/.test(c.task));const base='original-score-lines/'+c.task+'/';
    const status=request?readOriginalLineStatus(new URL(base,match),request):read(base+'status.public.json');
    assert.equal(status.candidate,c.alternative.receipt);assert.equal(status.binding,report.binding);
    assert.equal(status.sourceJournal,s.journal);assert.equal(status.source,s.state);
    let prior=s.journal,last;const rounds=[];
    for(const step of status.steps){
      const file=base+step.revision+'.json',saved=read(file),r=saved.receipt;
      if(saved.decision==='same_recorded_proposal')markInput(r.journalHash,'search_replayed_choice',file);
      if(['scenario_probe','scenario_pass'].includes(saved.decision)){
        assert.equal(status.scenarioGoal.reason,saved.probe.reason);assert.equal(status.scenarioGoal.when,saved.probe.when);
        assert.equal(status.scenarioGoal.outcome,saved.probe.outcome);
        markInput(r.journalHash,'search_terminal_scenario',file);
      }
      if(saved.decision==='native_policy_sample')markInput(r.journalHash,'search_policy',file);
      if(saved.decision==='score_marker_move')markInput(r.journalHash,'search_marker_trial',file);
      if(saved.decision==='score_probe_pass')markInput(r.journalHash,'search_score_pass',file);
      assert.equal(r.previousJournalHash,prior);assert.equal(r.journalHash,step.journal);assert.equal(r.postStateHash,step.state);
      add(r,file);prior=r.journalHash;last=r;
      for(const e of r.events)if(e.type==='mission_victory_points_scored')rounds.push({round:e.round,hand:r.postStateRevision,journal:r.journalHash,scores:e.resultingScores});
    }
    assert.equal(prior,status.journal);assert.equal(positions.get(prior).state,status.state);
    if(status.terminal)positions.get(prior).terminal={outcome:terminalOutcome({terminal:true,winner:status.winner,scores:status.scores},last.events),
      round:status.round,scores:status.scores,reason:status.reason};
    return rounds;
  }
  for(const group of progress.reverse){
    for(const c of group.comparisons){
      const file='score-trial-'+c.task+'.public.json',item=read(file);
      assert.equal(item.task,c.task);assert.equal(item.status,'signed_and_queued');assert.equal(item.binding,report.binding);
      assert.equal(item.goalJournal,group.goalJournal);assert.equal(item.replayedState,item.receipt.postStateHash);
      const source=report.positions[c.revision-1];
      assert(source&&item.source===source.before&&item.sourceJournal===source.journal);
      assert.equal(c.observed.receipt,source.nextJournal);assert.equal(c.alternative.receipt,item.receipt.journalHash);
      add(item.receipt,file);
      const mappings=trialJobs.get(item.receipt.journalHash)??[];mappings.push({job:c.job,proposal:item.studyAction});trialJobs.set(item.receipt.journalHash,mappings);
      if(c.originalLine)addScoreLine(c,{journal:source.journal,state:source.before});
    }
  }
  const round=progress.reverse.find(x=>x.goalRound===2);
  for(const c of round.deploymentComparisons){
    const s=plan.deploymentSources.find(s=>s.actionRevision===c.revision);
    assert.equal(c.observed.receipt,s.recordedReceipt);
    if(s===first){
      for(const name of ['observed','alternative'])for(const r of opening[name].receipts)add(r,'score-opening-comparison.public.json#'+name);
    }else{
      const file='score-deployment-'+hash([plan.binding,plan.scoreJournal,s.journal])+'.public.json',row=read(file);
      assert.equal(row.status,'signed_and_queued');assert.equal(row.source,s.journal);assert.equal(row.receipt.journalHash,c.alternative.receipt);
      assert.equal(row.replayed,row.receipt.postStateHash);add(row.receipt,file);
    }
    if(c.originalLine)addScoreLine(c,s);
  }
  const tableActions=originalTableDeployments(plan.binding,first.journal);
  for(const {ref,receipt,autonomous} of tableActions){
    add(receipt,ref);if(autonomous)markInput(receipt.journalHash,'search_deployment','original-table-deployment/index.public.json');
  }
  const tableResponses=tableOpeningReplies(plan.binding,first.journal,tableActions);
  for(const {file,finish,group} of tableResponses){
    if(finish)add(finish,file+'#finish');
    if(group){
      const position=positions.get(group.parent);
      assert.equal(position.state,group.prefix.at(-1).postStateHash);
      if(position.side)assert.equal(position.side,group.side);
      position.side=group.side;
    }
    const inputs=new Set((read(file).group?.automatic?.attempts??[]).filter(a=>a.receipt).map(a=>a.receipt+'/'+a.action));
    for(const r of group?.replies??[]){
      add(r.receipt,file+'#replies');if(inputs.has(r.journal+'/'+r.action))markInput(r.journal,'search_deployment',file);
    }
  }
  const response=originalOpeningReplies(opening);
  if(response){
    const doc=read('original-opening-replies.public.json');
    for(const [name,group] of Object.entries(doc.groups))for(const r of group.receipts)add(r,'original-opening-replies.public.json#'+name);
  }
  const requested=new Map();
  for(const line of requestedOriginalReplies()){
    assert.equal(line.root,first.journal);assert.equal(line.binding,plan.binding);
    const progress=originalReplyProgress(line.task,line);
    requested.set(line.reply,progress);
    if(progress.revision==null)continue;
    assert.equal(progress.placement,line.placement);assert.equal(progress.reply,line.reply);
    progress.roundScores=addScoreLine({task:line.task,alternative:{receipt:line.placement}},first,line).filter(r=>r.hand>line.seed.at(-1).postStateRevision&&r.hand<=progress.revision);
  }
  if(report.terminal&&exists('ending-orders.public.json')){
    const proof=read('ending-orders.public.json');
    assert.equal(proof.binding,plan.binding);assert.equal(positions.get(proof.journal)?.state,proof.state);
    for(const r of proof.receipts)add(r,'ending-orders.public.json#receipts');
    for(const end of proof.terminalResults??[]){
      const r=proof.receipts.find(r=>r.journalHash===end.journal),p=positions.get(end.journal);
      assert(r&&p&&p.state===end.state&&p.revision===end.revision);
      const verdict=terminalOutcome({terminal:true,winner:end.nativeWinner,scores:end.scores},r.events);
      assert.equal(end.outcome,verdict);
      p.terminal={outcome:end.outcome,round:end.round,scores:end.scores,reason:end.reason};
    }
    for(const m of proof.completeMenus??[]){
      const p=positions.get(m.journal);assert(p&&p.state===m.state&&p.side===m.side);
      if(m.actions.length&&m.actions.every(a=>p.actions.has(a))&&p.actions.size===m.actions.length)p.completeMenu=m.actions;
    }
  }
  const caseRow=report.positions.find(row=>row.endingTrees);
  if(caseRow){
    const source=verifiedEquippedStep(caseRow.revision+1).receipt,menu=endingMenuPacket(source);
    assert(menu);
    function registerMenu(p,options,ref){
      const actions=options.map(o=>hash(o.proposal));
      assert(actions.length&&new Set(actions).size===actions.length);
      assert([...p.actions.keys()].every(a=>actions.includes(a)));
      p.originalMenu={actions,ref};
      if(actions.length===p.actions.size)p.completeMenu=actions;
    }
    for(const c of caseRow.endingTrees.cases){
      const packet=endingTreePacket(c.action,source);
      assert.equal(packet.summary.digest,c.digest);
      const edges=Object.entries(packet.receipts).sort((a,b)=>a[1].postStateRevision-b[1].postStateRevision);
      for(const [key,r] of edges)add(r,'ending-tree/edge-'+key+'.json');
      const byJournal=new Map(edges.map(([,r])=>[r.journalHash,r]));
      for(const end of packet.summary.ends){
        const r=byJournal.get(end.journal),p=positions.get(end.journal);
        const e=r.events.findLast(e=>e.type==='mission_end_game_checked'&&e.terminal);
        assert(e&&p);p.terminal={outcome:terminalOutcome({terminal:true,winner:end.winner,scores:end.scores},r.events),round:e.round,scores:end.scores,reason:e.reason};
      }
      function addMenus(node){
        if(node.open||node.terminal)return;
        const p=positions.get(node.menu.journal);assert(p&&p.state===node.menu.state);
        if(p.side)assert.equal(p.side,node.menu.side);else p.side=node.menu.side;
        registerMenu(p,checkedMenu(node.menu,packet.spaces[node.menu.journal]),'ending-tree/case-'+c.action+'.json');
        for(const branch of node.branches)addMenus(branch.child);
      }
      addMenus(packet.proof.tree);
    }
    registerMenu(positions.get(caseRow.journal),menu.moves,'ending-tree/root-menu.json');
  }
  const statusBudgets=new Map();
  const liveEndingEdges=addLiveEndingEdges(positions,receipts,report.binding,add);
  for(const req of originalChoiceRequests().sort((a,b)=>a.receipt.preStateRevision-b.receipt.preStateRevision)){
    assert.equal(req.root,first.journal);assert.equal(req.receipt.matchBindingHash,report.binding);
    const requestRef='original-graph-requests/'+req.task+'.json';
    // A queued action can already be the signed parent of another active search line.
    if(!positions.has(req.receipt.previousJournalHash)){
      for(const [index,parent] of choiceParentReceipts(req).entries()){
        if(positions.has(parent.journalHash))continue;
        const ref=req.deploymentScoreLine?'original-score-lines/'+req.deploymentScoreLine+'/'+parent.postStateRevision+'.json':
          requestRef+'#signed-parent-'+index;
        add(parent,ref);
      }
    }
    const scanRef='opening-menu-scans/'+req.receipt.previousJournalHash+'.json';
    if(exists(scanRef)){
      const scan=read(scanRef),r=req.receipt;
      const matches=row=>row.status==='verified'&&row.task===req.task;
      const lock=scan.edgeLocks?.find(matches),sample=lock??scan.reactions?.find(matches);
      if(sample){
        assert.equal(scan.root,first.journal);assert.equal(scan.binding,report.binding);assert.equal(scan.state,r.preStateHash);
        assert.equal(scan.parent,r.previousJournalHash);assert.equal(scan.legalSpace,r.legalSpaceHash);assert.equal(scan.side,r.applyingSeatKey);
        assert.equal(sample.action,r.proposalHash);assert.equal(sample.receipt,r.journalHash);
        assert.equal(sample.checkpoint,checkedEndingCheckpoint(r).checkpoint);
        add(r,'original-graph-requests/'+req.task+'.json');
        markInput(r.journalHash,lock?'search_opening_edge_lock':'search_opening_reaction',scanRef);
        if(sample.terminal)positions.get(r.journalHash).terminal=sample.terminal;
      }
    }
    const input=req.receipt;
    if(input.action.actionType==='resolve_characteristic_status_ability'&&input.preStateRevision===first.revision+1){
      const parent=input.previousJournalHash;
      if(!statusBudgets.has(parent))statusBudgets.set(parent,openingStatusBudget(first.journal,parent,input.preStateHash,report.binding));
      const row=statusBudgets.get(parent)?.attempts.find(r=>r.status==='verified'&&r.task===req.task);
      if(row){
        assert.equal(row.receipt,input.journalHash);assert.deepEqual(row.proposal,input.proposal);
        markInput(input.journalHash,'search_status_payment','opening-status-abilities/'+parent+'.json');
      }
    }
    const sampled=coordinateSource(req);
    if(sampled){
      assert(checkedEndingCheckpoint(req.receipt));
      add(req.receipt,sampled.ref);markInput(req.receipt.journalHash,sampled.kind,sampled.ref);
    }
    if(req.playerDraft){
      const r=req.receipt,verified=checkedEndingCheckpoint(r);
      assert(verified&&verified.checkpoint===req.playerDraft.checkpoint);
      assert.equal(hash(r.action),req.playerDraft.ruleAction);
      add(r,'original-graph-requests/'+req.task+'.json');
      markInput(r.journalHash,'player_draft','original-graph-requests/'+req.task+'.json');
      if(verified.terminal)positions.get(r.journalHash).terminal=verified.terminal;
    }
    add(req.receipt,requestRef);
    const c=originalChoiceStatus(req);if(c.revision==null)continue;
    const source=positions.get(req.receipt.previousJournalHash);assert(source);assert.equal(source.state,req.receipt.preStateHash);
    addScoreLine({task:req.task,alternative:{receipt:req.receipt.journalHash}},source,req);
  }
  for(const req of scenarioRequests()){
    assert.equal(req.root,first.journal);assert.equal(req.binding,report.binding);
    const s=scenarioStatus(req);if(!s)continue;
    const source=positions.get(s.sourceJournal);assert(source&&receipts.has(req.seed));
    addScoreLine({task:req.task,alternative:{receipt:req.seed}},source);
  }
  for(const trial of readTerminalReplyTrials()){
    assert.equal(trial.root,first.journal);assert.equal(trial.binding,report.binding);
    const p=positions.get(trial.boundary.parent);assert(p&&positions.has(trial.boundary.child)&&positions.has(trial.boundary.end));
    for(const alt of trial.alternatives){
      const req=originalChoiceRequest(alt.task);
      add(req.receipt,'original-graph-requests/'+alt.task+'.json');markInput(alt.journal,'search_terminal_alternative',trial.ref);
    }
  }
  const finiteFolder=new URL('finite-forks/',match);
  const finiteSteps=[],finiteEndingRoutes=[];
  if(fs.existsSync(finiteFolder))for(const name of fs.readdirSync(finiteFolder).filter(n=>/^[a-f0-9]{64}\.json$/.test(n))){
    const ref='finite-forks/'+name,line=read(ref);
    assert.equal(name,hash([first.journal,line.parent,line.action])+'.json');
    assert.equal(line.root,first.journal);assert.equal(line.binding,report.binding);
    let parent=line.parent;
    if(line.sourceEnding&&line.steps.length){
      const last=line.steps.at(-1);
      finiteEndingRoutes.push({file:ref,parent,action:line.action,child:line.steps[0].journal,source:line.sourceEnding,
        end:line.status==='terminal_witness'?last.journal:null,head:last.journal});
    }
    for(const [i,step] of line.steps.entries()){
      assert.equal(step.parent,parent);if(!i)assert.equal(step.action,line.action);
      finiteSteps.push({ref,step});parent=step.journal;
    }
  }
  for(const {ref,step} of finiteSteps.sort((a,b)=>a.step.hand-b.step.hand)){
    const path='ending-tree/edge-'+hash([step.parent,step.action])+'.json';
    if(!exists(path)){
      const child=positions.get(step.journal),action=positions.get(step.parent)?.actions.get(step.action);
      assert.equal(child?.state,step.state);assert.equal(child.revision,step.hand);
      assert(action&&[...action.outcomes.values()].some(o=>o.child===step.journal));
      markInput(step.journal,'search_finite_ending',ref);continue;
    }
    const r=read(path);assert.equal(r.previousJournalHash,step.parent);assert.equal(r.proposalHash,step.action);
    assert.equal(r.journalHash,step.journal);assert.equal(r.postStateRevision,step.hand);assert.equal(r.postStateHash,step.state);
    const checkpoint=checkedEndingCheckpoint(r);assert.equal(checkpoint.checkpoint,step.checkpoint);
    add(r,path);if(checkpoint.terminal)positions.get(step.journal).terminal=checkpoint.terminal;
    markInput(step.journal,'search_finite_ending',ref);
  }
  for(const journal of originalMenuParents()){
    const p=positions.get(journal);if(!p)continue;
    const {menu,witness,actions,ref}=readOriginalMenu(journal);
    if(!receipts.has(witness.journalHash))continue;
    assert.equal(menu.binding,report.binding);assert.equal(menu.state,p.state);assert.equal(menu.side,p.side);
    assert.equal(p.revision,witness.preStateRevision);
    const edge=p.actions.get(witness.proposalHash);assert(edge&&[...edge.outcomes.values()].some(o=>o.child===witness.journalHash));
    if(p.originalMenu)assert.deepEqual([...p.originalMenu.actions].sort(),[...actions].sort());
    else p.originalMenu={actions,ref};
  }
  for(const p of positions.values())if(p.originalMenu){
    const legal=new Set(p.originalMenu.actions);
    assert([...p.actions.keys()].every(action=>legal.has(action)));
    if(legal.size===p.actions.size)p.completeMenu=p.originalMenu.actions;
  }
  const {gaps,endings,values}=solveOriginalGraph(positions,first.journal);
  const forks=[];
  for(const p of positions.values()){
    if(p.actions.size<2)continue;
    const v=values.get(p.journal);
    forks.push({journal:p.journal,state:p.state,revision:p.revision,side:p.side,player1:v.player1,player2:v.player2,
      choices:[...p.actions].map(([action,a])=>({action,unit:a.unit,kind:a.kind,total:a.total,...v.actions[action],
        sourceJobs:p.journal===first.journal?tableActions.find(t=>t.receipt.proposalHash===action)?.jobs??[]:
          [...a.outcomes.values()].flatMap(edge=>trialJobs.get(edge.child)??[]),
        receipts:[...a.outcomes].map(([outcome,edge])=>({outcome,...edge}))}))});
  }
  if(exists('score-counterplay')){
    const names=fs.readdirSync(new URL('score-counterplay/',match)).filter(n=>/^[a-f0-9]{64}(?:-[a-f0-9]{64}\.replies)?\.json$/.test(n));
    for(const name of names){
      const ref='score-counterplay/'+name,doc=read(ref);
      assert.equal(doc.root,first.journal);assert.equal(doc.binding,report.binding);
      for(const line of doc.lines??[])for(const step of line.steps.slice(1)){
        const edge=positions.get(step.parent)?.actions.get(step.action);
        if(edge&&[...edge.outcomes.values()].some(o=>o.child===step.journal))markInput(step.journal,'search_continuation',ref);
      }
      for(const trial of doc.attempts.filter(a=>a.status==='signed')){
        const action=positions.get(doc.parent)?.actions.get(trial.action);
        if(action&&[...action.outcomes.values()].some(o=>o.child===trial.journal))
          markInput(trial.journal,doc.referenceReply?'search_counter_response':'search_scoring_move',ref);
      }
    }
  }
  const scanDir=new URL('opening-menu-scans/',match);
  if(fs.existsSync(scanDir))for(const file of fs.readdirSync(scanDir).filter(n=>/^[a-f0-9]{64}\.json$/.test(n))){
    const scan=read('opening-menu-scans/'+file),p=positions.get(scan.parent);
    assert.equal(file,scan.parent+'.json');assert.equal(scan.root,first.journal);assert.equal(scan.binding,report.binding);
    assert(p&&p.state===scan.state&&p.side===scan.side);
    const space=savedDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),scan.parent).space;
    assert.equal(space.legalSpaceHash,scan.legalSpace);assert.equal(space.stateHash,p.state);
    assert.equal(space.finiteActions.length,scan.finite);assert.equal(space.parameterDomains.length,scan.domains);
    p.openingMenu={ref:'opening-menu-scans/'+file,legalSpace:scan.legalSpace,finite:scan.finite,
      domains:space.parameterDomains.map(d=>({kind:d.actionType,ability:d.abilityName??null,unit:d.pieceId??null,source:d.sourceInstanceId??null}))};
  }
  const coverage=[];
  for(const p of positions.values()){
    const v=values.get(p.journal);
    const bounds=Object.fromEntries(sides.map(side=>{
      if(v)return [side,v[side]];
      const outcome=p.terminal?.outcome;
      if(!outcome||outcome==='unknown')return [side,['0/1','1/1']];
      const won=outcome===side?'1/1':'0/1';return [side,[won,won]];
    }));
    const actions=[...p.actions.entries()].map(([action,a])=>{
      const outcomes=[...a.outcomes].map(([outcome,edge])=>({outcome,...edge}));
      const covered=outcomes.reduce((n,e)=>n+e.weight,0);
      const sources=outcomes.flatMap(o=>inputSources.get(o.child)??[]);
      return {action,kind:a.kind,unit:a.unit,...(a.ability?{ability:a.ability}:{}),...(a.edgeSide?{edgeSide:a.edgeSide}:{}),total:a.total,missing:a.total-covered,outcomes,...(sources.length?{sources}:{}),bestFor:v.actions[action].bestFor??[],bounds:Object.fromEntries(sides.map(side=>[side,v.actions[action][side]]))};
    });
    coverage.push({journal:p.journal,state:p.state,revision:p.revision,side:p.side??null,bounds,...(p.openingMenu?{openingMenu:p.openingMenu}:{}),
      menu:p.terminal?'terminal':!actions.length?'frontier':p.forced?'verified_singleton':p.completeMenu?'verified_finite':'open',
      ...(p.completeMenu?{legalActions:p.completeMenu,menuEvidence:p.originalMenu?.ref??'ending-orders.public.json#completeMenus'}:{}),
      ...(p.originalMenu?{declaredLegalActions:p.originalMenu.actions,nativeMenuEvidence:p.originalMenu.ref,untriedLegalActions:p.originalMenu.actions.filter(id=>!p.actions.has(id)).length}:{}),
      ...(p.forced?{onlyAction:p.forced,menuEvidence:'source-values.public.json#positions/'+p.revision}:{}),actions});
  }
  // Keep each opponent menu under the precise signed opening and intervening own action.
  const openingFollowups=Object.fromEntries(tableResponses.filter(r=>r.ownContinuation).map(r=>[r.action,r.ownContinuation]));
  const openingReplyMenus={};
  for(const group of [...tableResponses.map(row=>row.group),...Object.values(response?.groups??{})].filter(Boolean)){
    const [deploy,finish]=group.prefix;
    assert.equal(deploy.previousJournalHash,first.journal);
    const action=deploy.proposalHash,parent=values.get(group.parent);
    const menus=openingReplyMenus[action]??=[];
    let menu=menus.find(m=>m.parent===group.parent);
    if(!menu){
      menu={placement:deploy.journalHash,parent:group.parent,finish:finish?.journalHash??null,
        side:group.side,hand:group.prefix.at(-1).postStateRevision+1,finite:group.finite,domains:group.domains,replies:[]};
      menus.push(menu);
    }
    if(group.sharedDeployments?.length)menu.sharedDeployments=group.sharedDeployments;
    assert.equal(menu.placement,deploy.journalHash);assert.equal(menu.finite,group.finite);assert.equal(menu.domains,group.domains);
    for(const r of group.replies){
      if(menu.replies.some(x=>x.receipt===r.journal))continue;
      const native=r.receipt,input=openingReplyInput(native);
      const bounds=parent.actions[r.action],line=requested.get(r.journal);
      menu.replies.push({input,kind:r.kind,unit:r.unit,point:r.point,action:r.action,receipt:r.journal,
        ...(r.kind==='deploy'?{parameters:native.proposal.parameters}:{}),
        player1:bounds.player1,player2:bounds.player2,bestFor:bounds.bestFor??[],
        ...(line?{continuation:{task:line.task,status:line.status}}:{}),roundScores:line?.roundScores??[],...(line?.journal?{line:{hand:line.revision,journal:line.journal,
          terminal:line.status==='terminal',outcome:line.winner,scores:line.scores}}:{})});
    }
  }
  const evidence={finiteEndingRoutes,openingFollowups,openingReplyMenus,binding:report.binding,root:first.journal,rootState:first.state,verifiedThrough:report.verified,
    verifiedJournal:report.journal,nodes:positions.size,edges:receipts.size,terminalStates:new Set(endings.map(e=>e.state)).size,endings,gaps,forks,coverage,liveEndingEdges,
    player1:values.get(first.journal).player1,player2:values.get(first.journal).player2,replyScorecards:[...requested.values()].filter(p=>p.roundScores?.length).map(p=>({task:p.task,reply:p.reply,head:p.roundScores.at(-1).journal,rounds:p.roundScores})),menuCoverageComplete:false,trainingTruth:false};
  const atEnding=new Map();
  for(const row of terminalDecisionFrontier(evidence).rows)for(const w of row.witnesses){
    atEnding.set(w.journal,{parent:row.parent,child:w.child,hand:row.hand,step:row.hand-first.revision-1,side:row.side,
      legal:row.legal,tried:row.tried,exact:row.exactActions});
  }
  for(const menus of Object.values(openingReplyMenus))for(const menu of menus)for(const reply of menu.replies){
    const line=reply.line,frontier=line?.terminal&&atEnding.get(line.journal);
    if(frontier&&frontier.hand>menu.hand)line.frontier=frontier;
  }
  writeJson(new URL('original-action-graph.public.json',match),evidence);
  registerOpeningReactionChoices();
  // Only present these bounds on original-clock controls. Other study rooms can have different future actions.
  // Match only the literal opponent deployment input at two different, signed parent positions.
  function linkEquivalentDeployInputs(group,other){
    const moveKey=r=>hash([r.side,r.unit,r.receipt.proposal.parameters]);
    const peers=new Map();
    for(const r of other.replies.filter(x=>x.kind==='deploy')){
      const k=moveKey(r);peers.set(k,peers.has(k)?null:r);
    }
    const first=other.prefix[0],lead=first.proposal.parameters.path.at(-1);
    for(const r of group.replies.filter(x=>x.kind==='deploy')){
      const peer=peers.get(moveKey(r));if(!peer)continue;
      assert.equal(r.receipt.matchBindingHash,peer.receipt.matchBindingHash);
      assert.deepEqual(r.receipt.proposal.parameters,peer.receipt.proposal.parameters);
      r.sameReplyAt={placement:other.placement,firstUnit:first.action.pieceId,firstPoint:[lead.xMilliInches/1000,lead.yMilliInches/1000],
        parent:other.parent,action:peer.action,receipt:peer.journal,player1:peer.player1,player2:peer.player2,roundScores:peer.originalLine?.roundScores??[]};
    }
  }
  function responseValues(group){
    const parent=values.get(group.parent);
    return {...group,replies:group.replies.map(r=>({...r,...parent.actions[r.action],
      ...(requested.has(r.journal)?{originalLine:requested.get(r.journal)}:{})}))};
  }
  for(const row of report.positions){
    const p=positions.get(row.journal),v=values.get(row.journal);
    if(v){
      row.originalClock=true;
      assert.equal(p.state,row.before);assert.equal(p.side,row.side);
      const a=v.actions[row.proposal];assert(a);
      for(const side of sides){
        row[side].before=intersect(row[side].before,v[side]);
        row[side].selected=intersect(row[side].selected,a[side]);
        for(const option of row.endingChoices??[]){
          const branch=v.actions[option.action];if(branch)option[side]=intersect(option[side],branch[side]);
        }
      }
    }
    const fork=forks.find(f=>f.journal===row.journal&&f.state===row.before);if(fork)row.originalActionFork=fork;
    if(row.journal===first.journal&&tableResponses.length){
      row.tableOpeningResponses=tableResponses.map(({action,own,finish,group,file})=>({action,own,finish:finish?.journalHash??null,file,
        group:group?responseValues(group):null}));
    }
    for(const c of row.scoreTrials??[]){
      if(c.task!==opening.task)continue;
      c.originalResponses=response?Object.fromEntries(Object.entries(response.groups).map(([key,g])=>[key,responseValues(g)])):null;
      const baseline=c.originalResponses?.observed,alternative=c.originalResponses?.alternative;
      if(baseline&&alternative){
        assert.equal(baseline.prefix[0].previousJournalHash,alternative.prefix[0].previousJournalHash);
        assert.notEqual(baseline.parent,alternative.parent);
        linkEquivalentDeployInputs(baseline,alternative);
        linkEquivalentDeployInputs(alternative,baseline);
      }
    }
  }
  return evidence;
}
