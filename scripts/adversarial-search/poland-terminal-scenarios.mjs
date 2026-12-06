import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {directory,writeJson} from './poland-budget-root.mjs';
import {terminalCoverage} from './poland-terminal-coverage.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {originalGraph,indexedOriginalReceipt} from './poland-original-graph-replay.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {originalLineIdle} from './poland-opening-reply-requests.mjs';
import {terminalClassIndex,excludedAt} from './poland-terminal-classes.mjs';
import {fixedScenarioRules,leadRequirement,liveLeadRequirement} from './poland-scenario-lead.mjs';
import {scoringRuns,scoringShots,approachesToOpposingModels} from './poland-search-score-counterplay.mjs';

const match=new URL('equipped-match/',directory),folder=new URL('terminal-scenarios/',match);
const read=f=>JSON.parse(fs.readFileSync(f));
const other=s=>s==='player1'?'player2':'player1';
const id=(binding,root,goal,seed)=>hash(['terminal-scenario-v1',binding,root,goal,seed]);
const file=task=>new URL(task+'.json',folder);
export function scenarioRequests(){
  if(!fs.existsSync(folder))return [];
  return fs.readdirSync(folder).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).sort().map(n=>scenarioRequest(n.slice(0,64)));
}
export function scenarioRequest(task){
  assert(/^[a-f0-9]{64}$/.test(task));const req=read(file(task));
  assert.equal(req.task,task);assert.equal(id(req.binding,req.root,req.goal,req.seed),task);
  return req;
}
export function scenarioStatus(req){
  const path=new URL('original-score-lines/'+req.task+'/status.public.json',match);
  if(!fs.existsSync(path))return null;
  const s=read(path);
  assert.equal(s.task,req.task);assert.equal(s.graphRoot,req.root);assert.equal(s.binding,req.binding);
  assert.equal(s.sourceChoice,req.seed);assert.deepEqual(s.scenarioGoal,req.goal);
  return s;
}
function lastDirectedMove(req,status){
  const row=status?.steps?.findLast(step=>step.decision==='scenario_probe');
  if(!row)return null;
  const ref='original-score-lines/'+req.task+'/'+row.revision+'.json';
  const {receipt:r,probe}=read(new URL(ref,match));
  if(!probe?.lead&&!probe?.pursuit)return null;
  const {journalHash,refereeSignature,audit,...body}=r;
  assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(r.journalHash,row.journal);assert.equal(r.postStateHash,row.state);assert.equal(r.matchBindingHash,req.binding);
  const previous=status.steps[row.revision-req.hand-1];assert.equal(previous.revision,row.revision-1);
  assert.equal(r.previousJournalHash,previous.journal);assert.equal(r.preStateHash,previous.state);assert.equal(hash(r.proposal),r.proposalHash);
  assert.equal(r.postStateRevision,row.revision);assert.equal(r.applyingSeatKey,req.goal.outcome);
  assert.equal(r.action.pieceId,probe.unit);assert.equal(r.action.actionType,row.kind);
  for(const k of ['reason','when','outcome'])assert.equal(probe[k],req.goal[k]);
  const tip=r.proposal.parameters?.path?.at(-1);
  if(probe.pursuit)assert(tip&&['move','run'].includes(row.kind)&&probe.pursuit.toInches<probe.pursuit.fromInches);
  return {receipt:journalHash,ref,hand:row.revision,unit:probe.unit,kind:row.kind,target:probe.target,marker:probe.marker,
    point:tip?[tip.xMilliInches/1000,tip.yMilliInches/1000]:null,lead:probe.lead??null,pursuit:probe.pursuit??null};
}
function targetClosedOnPath(index,req,journal){
  if(!excludedAt(index,journal,req.goal))return false;
  let at=journal;
  while(at!==req.seed&&index.parents.has(at))at=index.parents.get(at);
  return at===req.seed;
}
export function scenarioCoverage(coverage,graph,scores,losses){
  if(!scores||!losses){const seeds=scenarioPrefixSeeds(graph);scores??=seeds.scores;losses??=seeds.losses;}
  const scoreRefs=new Map(scores.map(s=>[s.journal,s])),lossRefs=new Map(losses.map(s=>[s.journal,s]));
  const index=terminalClassIndex(graph);
  const all=scenarioRequests(),ends=new Map(graph.endings.map(e=>[e.journal,e])),parents=new Map();
  for(const p of graph.coverage)for(const a of p.actions)for(const e of a.outcomes)parents.set(e.child,p.journal);
  return coverage.rows.map(({reason,when,outcome,ruleCases,journals})=>{
    const goal={reason,when,outcome},runs=[];
    for(const r of all.filter(r=>r.goal.reason===reason&&r.goal.when===when&&r.goal.outcome===outcome)){
      assert.equal(r.root,graph.root);assert.equal(r.binding,graph.binding);
      const s=scenarioStatus(r),end=s?.terminal?ends.get(s.journal):null;
      if(end){
        let at=end.journal;
        while(at!==r.seed&&parents.has(at))at=parents.get(at);
        assert.equal(at,r.seed,'scenario terminal has no path from its registered seed');
        assert.equal(end.round,s.round);assert.deepEqual(end.scores,s.scores);
      }
      const result=end?journals.includes(end.journal)?'matched':'different_terminal':
        s?.status==='referee_rejected'?'referee_rejected':s?.expired?'window_passed':s?.terminal?'awaiting_graph_verification':targetClosedOnPath(index,r,s?.journal??r.seed)?'target_excluded_here':s?'running':'queued';
      const score=scoreRefs.get(r.seed),loss=lossRefs.get(r.seed),target=other(outcome);
      const opening=r.kind==='deployment'?r.seed:(score??loss)?.opening;
      if(r.kind==='loss_prefix')assert(reason==='army_elimination'&&loss?.supply[target]>0);
      assert(opening);const first=indexedOriginalReceipt(graph.root,opening);
      assert.equal(first.previousJournalHash,graph.root);assert.equal(first.action.actionType,'deploy');
      const point=first.proposal.parameters.path.at(-1);
      runs.push({task:r.task,seed:r.seed,seedHand:r.hand,seedKind:r.kind,opening,firstUnit:first.action.pieceId,
        firstPoint:[point.xMilliInches/1000,point.yMilliInches/1000],seedRound:(score??loss)?.round,seedScores:score?.scores,
        ...(score&&reason==='mission_hold_position_special_lead_10_plus'?{lead:leadRequirement(fixedScenarioRules(graph.binding),goal,score.scores,score.round)}:{}),
        ...(r.kind==='loss_prefix'?{seedLoss:{side:target,supply:loss.supply[target],units:loss.units[target]}}:{}),
        directedMove:lastDirectedMove(r,s),hand:s?.revision??null,journal:s?.journal??null,replayJournal:s&&parents.has(s.journal)?s.journal:null,result,
        actual:end?{reason:end.reason,outcome:end.outcome,round:end.round,scores:end.scores}:null});
    }
    return {goal,ruleExamples:ruleCases.length,witnesses:journals.length,reachability:journals.length?'witnessed':'open',runs};
  });
}
export function scenarioPrefixSeeds(graph){
  const firstMoves=new Map(),scores=[],losses=[];
  for(const p of [...graph.coverage].sort((a,b)=>a.revision-b.revision)){
    for(const action of p.actions)for(const edge of action.outcomes){
      const first=p.journal===graph.root?edge.child:firstMoves.get(p.journal);
      assert(first);firstMoves.set(edge.child,first);
      const combat=['ranged_attack','melee_attack'].includes(action.kind);
      if(!combat&&action.kind!=='score_mission')continue;
      const receipt=indexedOriginalReceipt(graph.root,edge.child);
      assert.equal(receipt.previousJournalHash,p.journal);assert.equal(receipt.matchBindingHash,graph.binding);
      if(combat){
        const supply={player1:0,player2:0},units={player1:[],player2:[]};
        for(const e of receipt.events){
          if(e.type!=='supply_loss_recorded'||e.causeKind!=='opponent_attack_damage'||!(e.supplyDelta>0))continue;
          assert(Object.hasOwn(supply,e.ownerSideKey)&&Number.isFinite(e.supplyDelta)&&e.unitId);
          supply[e.ownerSideKey]+=e.supplyDelta;units[e.ownerSideKey].push(e.unitId);
        }
        if(supply.player1||supply.player2)losses.push({journal:edge.child,opening:first,state:receipt.postStateHash,round:receipt.postGameClock.round,supply,units});
        continue;
      }
      const event=receipt.events.find(e=>e.type==='mission_victory_points_scored');assert(event);
      scores.push({journal:edge.child,opening:first,state:receipt.postStateHash,round:event.round,scores:event.resultingScores});
    }
  }
  return {scores,losses};
}
export function scenarioScoreSeeds(graph){return scenarioPrefixSeeds(graph).scores;}
export function nextScenarioSeed(kind,choices,prior,active,scoreByJournal){
  const used=new Set(prior.map(r=>r.seed)),remaining=choices.filter(j=>!used.has(j));
  if(kind==='deployment')return active.length?null:remaining[0];
  // Spend at most two signed prefixes of each kind per goal, from distinct first moves.
  if(active.length>=2)return null;
  const usedOpenings=new Set(prior.map(r=>scoreByJournal.get(r.seed)?.opening));
  const usedStates=new Set(prior.map(r=>scoreByJournal.get(r.seed)?.state));
  const fresh=remaining.filter(j=>!usedStates.has(scoreByJournal.get(j).state));
  const newOpening=fresh.find(j=>!usedOpenings.has(scoreByJournal.get(j).opening));
  if(!active.length)return newOpening??fresh[0]??remaining[0];
  const running=scoreByJournal.get(active[0].seed);
  return newOpening??fresh.find(j=>scoreByJournal.get(j).opening!==running?.opening);
}
export function generateScenarioRequests(){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
  fs.mkdirSync(folder,{recursive:true});
  const lock=new DatabaseSync(fileURLToPath(new URL('writer.sqlite',folder)));
  try{
    try{lock.exec('BEGIN IMMEDIATE');}
    catch(error){if((error.errcode&255)===5)return [];throw error;}
    return generateLockedRequests();
  }finally{lock.close();}
}
function generateLockedRequests(){
  const graph=originalGraph(),g=graph.data,report=read(new URL('fixed-pair-progress.public.json',match));
  assert.equal(g.binding,report.binding);assert.equal(g.root,report.originalGraph.root);
  const coverage=terminalCoverage(report.missionTerminal,[],g.endings),classIndex=terminalClassIndex(g);
  const openings=graph.rows.get(g.root).actions.filter(a=>a.kind==='deploy').map(a=>a.outcomes[0].child);
  const {scores,losses}=scenarioPrefixSeeds(g),prefixByJournal=new Map([...scores,...losses].map(s=>[s.journal,s]));
  const ended=new Set(g.endings.map(e=>e.journal));
  const requests=scenarioRequests(),created=[];
  for(const [i,row] of coverage.rows.entries()){
    if(row.journals.length)continue;
    const {reason,when,outcome}=row,goal={reason,when,outcome};
    assert(openings.length);
    const offset=i%openings.length;
    const starts=[{kind:'deployment',choices:[...openings.slice(offset),...openings.slice(0,offset)]}];
    if(reason==='mission_hold_position_special_lead_10_plus'){
      const limit=report.missionTerminal.scheduledRoundLimit,latest=when==='before_limit'?limit-2:limit-1;
      const delta=s=>s.scores[outcome]-s.scores[other(outcome)];
      const ranked=scores.filter(s=>s.round<=latest).sort((a,b)=>delta(b)-delta(a)||b.round-a.round||a.journal.localeCompare(b.journal));
      if(ranked.length)starts.push({kind:'scored_prefix',choices:ranked.map(s=>s.journal)});
    }
    if(reason==='army_elimination'){
      const target=other(outcome),limit=report.missionTerminal.scheduledRoundLimit;
      const ranked=losses.filter(s=>s.supply[target]>0&&!ended.has(s.journal)).sort((a,b)=>
        Number(b.round<limit)-Number(a.round<limit)||b.supply[target]-a.supply[target]||a.round-b.round||a.journal.localeCompare(b.journal));
      if(ranked.length)starts.push({kind:'loss_prefix',choices:ranked.map(s=>s.journal)});
    }
    for(const {kind,choices} of starts){
      const prior=requests.filter(r=>r.goal.reason===reason&&r.goal.when===when&&r.goal.outcome===outcome&&r.kind===kind);
      const active=prior.filter(r=>{
        const s=scenarioStatus(r);
        if(targetClosedOnPath(classIndex,r,s?.journal??r.seed))return false;
        if(!s)return true;
        if(s.status==='referee_rejected')return false;
        return s.terminal?!g.endings.some(e=>e.journal===s.journal):!s.expired;
      });
      const seed=nextScenarioSeed(kind,choices.filter(j=>!excludedAt(classIndex,j,goal)),prior,active,prefixByJournal);
      if(!seed)continue;
      const r=indexedOriginalReceipt(g.root,seed),task=id(g.binding,g.root,goal,seed);
      assert(r);assert.equal(r.matchBindingHash,g.binding);if(kind==='deployment')assert.equal(r.previousJournalHash,g.root);
      const req={task,goal,kind,seed,root:g.root,binding:g.binding,hand:r.postStateRevision,trainingTruth:false};
      writeJson(file(task),req,{flush:true});requests.push(req);created.push(req);
    }
  }
  return created;
}
export function excludedScenarioSuffix(req,env){
  if(!req||env.state.gameOver)return false;
  const g=originalGraph().data;
  assert.equal(g.root,req.root);assert.equal(g.binding,req.binding);
  return targetClosedOnPath(terminalClassIndex(g),req,env.journalHeadHash);
}
export function scenarioWindowPassed(req,env){
  return req?.goal.when==='before_limit'&&env.state.round>=5&&!env.state.gameOver;
}
export function scenarioProbe(req,env,decision,study){
  if(!req)return null;
  const {goal}=req,space=decision.space,enemy=decision.side!==goal.outcome;
  const pass=space.finiteActions.find(f=>f.action.actionType==='pass');
  const witness={reason:goal.reason,when:goal.when,outcome:goal.outcome};
  // This is an existential search. Both seats may choose a legal cooperative witness.
  if(enemy)return pass?{proposal:{kind:'finite',actionKey:pass.actionKey},decision:'scenario_pass',probe:witness}:null;
  const board=env.state;
  const lastControl=board.log?.findLast(step=>step.events?.some(e=>e.type==='mission_marker_control_determined'))
    ?.events.findLast(e=>e.type==='mission_marker_control_determined');
  const markers=lastControl?lastControl.markerResults.filter(m=>m.isActivated&&m.nextControlSideKey!==decision.side).map(m=>({number:m.markerNumber})):
    (board.officialMissionMarkerPlacement?.missionMarkers??[]).map(m=>({number:m.number}));
  const shots=scoringShots(space),runs=goal.reason==='army_elimination'?[]:scoringRuns(board,space,{markers});
  const live=target=>board.pieces.find(p=>p.id===target)?.models.filter(m=>!m.isDestroyed).length??Infinity;
  shots.sort((a,b)=>live(a.target)-live(b.target)||b.dice-a.dice||a.id.localeCompare(b.id));
  const lead=liveLeadRequirement(req,board);
  const moves=runs.slice(0,8),fire=shots.slice(0,8);
  const needCombat=goal.reason==='army_elimination'||lead?.additionalNetSupplyVp>0;
  const approaches=needCombat?approachesToOpposingModels(board,space,decision.side):[];
  const candidates=needCombat?[...fire,...approaches,...moves]:[...moves,...fire];
  for(const c of candidates){
    const v=study.engine.preview({envelope:env,seatAuthority:study.auth[decision.side],proposal:c.proposal,
      expectedStateRevision:env.stateRevision,expectedStateHash:env.stateHash,expectedMatchBindingHash:req.binding,expectedLegalSpaceHash:space.legalSpaceHash});
    if(!v.ok){assert(['PARAMETER_INVALID','PARAMETER_DOMAIN_VIOLATION','PROPOSAL_INVALID'].includes(v.error?.code??v.reason));continue;}
    return {proposal:v.preview.core.proposal,preview:v.preview,decision:'scenario_probe',
      probe:{...witness,...(lead?{lead}:{}),...(c.pursuit?{pursuit:c.pursuit}:{}),unit:c.unit,marker:c.marker??null,target:c.target??null}};
  }
  return null;
}
export function nextScenarioRequest(){
  const g=originalGraph().data,report=read(new URL('fixed-pair-progress.public.json',match));
  const open=terminalCoverage(report.missionTerminal,[],g.endings).rows.filter(r=>!r.journals.length);
  const index=terminalClassIndex(g);
  const pending=scenarioRequests().filter(req=>open.some(o=>o.reason===req.goal.reason&&o.when===req.goal.when&&o.outcome===req.goal.outcome)&&originalLineIdle(req.task))
    .map(req=>({req,status:scenarioStatus(req)})).filter(({req,status})=>!status?.terminal&&!status?.expired&&status?.status!=='referee_rejected'&&!targetClosedOnPath(index,req,status?.journal??req.seed));
  pending.sort((a,b)=>(a.status?.steps.length??0)-(b.status?.steps.length??0)||
    Number(a.req.kind==='deployment')-Number(b.req.kind==='deployment')||a.req.task.localeCompare(b.req.task));
  return pending[0]?.req;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const created=generateScenarioRequests();
  console.log(JSON.stringify({created:created.length,requests:scenarioRequests().length,next:nextScenarioRequest()?.task}));
}
