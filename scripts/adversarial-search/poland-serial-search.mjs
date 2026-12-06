import {nextOccupiedOpponentScan} from './poland-search-first-opponent.mjs';
import {occupiedFormationRequests,nextOccupiedFormationLine} from './poland-occupied-formation-evidence.mjs';
import {nextRevisedNearbyTarget} from './poland-revised-nearby-actions.mjs';
import {nextOpeningStatusAbility} from './poland-opening-status-abilities.mjs';
import {nextCoordinateReplyBudget,nextCoordinateReplyDepth} from './poland-coordinate-reply-evidence.mjs';
import {nextBoundAlternative} from './poland-bound-alternative-budget.mjs';
import {nextCasualtyReply,nextCasualtyContinuation} from './poland-casualty-budget.mjs';
import {diceIndex} from './poland-photon-dice-branches.mjs';
import {nextDiceKey} from './poland-photon-dice-lines.mjs';
import {openingQueueReady} from './poland-photon-opening-inputs.mjs';
import {photonSourceVersion} from './poland-release-profile.mjs';
import {certifiedGridBases,nextGridCertificate} from './poland-certified-deployment-grid.mjs';
import {nextScoreCounterplay,nextScoreResponse} from './poland-search-score-counterplay.mjs';
import {nextRevisedEntryBudget,nextOpeningReaction,nextEntryReactionPair} from './poland-search-opening-reactions.mjs';
import {nextCoordinatePosition} from './poland-search-coordinate-actions.mjs';
import {nextOpeningMenuProbe,nextTerminalMenuProbe,nextTerminalTail} from './poland-certify-line-menus.mjs';
import {finiteChoiceRequests} from './poland-finite-choice-requests.mjs';
import {finiteEndingGaps} from './poland-ending-subtree.mjs';
import {nextFiniteFork,nextRequestedFiniteWork} from './poland-complete-finite-fork.mjs';
import {nextFormationReplyLine,nextMatchedReplyLine,nextSharedDeployment} from './poland-match-opening-replies.mjs';
import {unopenedReplyPlacement,nextEntryCoverageJob} from './poland-table-opening-replies.mjs';
import {nextSpatialBudget} from './poland-original-spatial-budget.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {Worker} from 'node:worker_threads';
import {setTimeout as wait} from 'node:timers/promises';
import {originalChoiceStamp,openingReactionStamp} from './poland-original-inputs.mjs';
import {generateScenarioRequests,nextScenarioRequest} from './poland-terminal-scenarios.mjs';
import {nextTerminalReplyStep} from './poland-refine-terminal-reply.mjs';
import {originalChoiceRequest,originalChoiceRequests,originalChoiceStatus,playerOpeningRequests,savedChoiceProgress} from './poland-original-choice-requests.mjs';
import {reconcileOpeningReplyRequests,requestedOriginalReplies,originalReplyProgress,originalLineIdle,availablePolandWriter,replyTask,nextRequestedReplyBudget} from './poland-opening-reply-requests.mjs';
import {atomicWrite} from '../lib/development-context.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const build=path.join(root,'build'),v2=path.join(build,'fixed-match-budget-v2'),v1=path.join(build,'fixed-match-budget');
const revised=path.join(v2,'equipped-revisions',photonSourceVersion);
const output=path.join(v2,'deployment-to-outcome'),progress=path.join(output,'serial-search.json');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const match=(base,name)=>path.join(base,'equipped-match',name);
const opening=read(match(v2,'opening-segments.public.json'));
const grid=path.join(output,'opening-grid.sqlite');
function queued(table){
  const db=new DatabaseSync(grid,{readOnly:true});
  try{
    db.exec('PRAGMA busy_timeout=2500');
    const sql=table==='handoff'?"SELECT 1 FROM handoff_request WHERE version=? AND status IN ('queued','running') LIMIT 1":
      "SELECT 1 FROM request WHERE version=? AND status IN ('queued','running') LIMIT 1";
    return Boolean(db.prepare(sql).get(opening.version));
  }finally{db.close();}
}
const stage=(script,args=[],release='v2')=>({script,args,release});
const fixedPairOnly=process.argv.includes('--fixed-pair-only');
// A user may already be continuing this exact line. The selected worker still acquires its own lock.
function automaticOpeningGroups(){
  const file=match(v2,'original-table-deployment/index.public.json');
  if(!fixedPairOnly||!fs.existsSync(file))return [];
  const groups=[];
  for(const [key,entry] of Object.entries(read(file).actions)){
    if(!entry.autonomous)continue;
    const file=match(v2,'original-table-deployment/'+key+'.replies.json');
    const doc=fs.existsSync(file)?read(file):null;
    if(doc?.status==='own_followup_open'||doc?.status==='same_seat_continues')continue;
    groups.push({key,doc,attempts:doc?.group?.automatic?.attempts.length??0});
  }
  return groups.sort((a,b)=>a.attempts-b.attempts||a.key.localeCompare(b.key));
}
function sampleOpeningReplies(group){
  return group&&stage('table-opening-replies',['--auto-only','--placement='+group.key,'--replies='+(group.attempts+4)]);
}
function graphAuditStage(evidence,script,accept=()=>true){
  const graph=match(v2,'original-action-graph.public.json'),audit=match(v2,evidence);
  if(!fs.existsSync(graph))return false;
  const digest=createHash('sha256').update(fs.readFileSync(graph)).digest('hex');
  const saved=fs.existsSync(audit)?read(audit):null;
  return (saved?.graphSha256!==digest||!accept(saved))&&stage(script);
}
const jobs={
  play(){
    const head=read(match(v2,'head.json'));
    if(head.state.gameOver)return !fs.existsSync(match(v2,'match.public.json'))&&stage('play',['--equipped']);
    const verified=read(match(v2,'verified-head.public.json'));
    assert.equal(head.matchBindingHash,verified.binding);assert(verified.revision<=head.stateRevision);
    const until=verified.revision+24;
    return head.stateRevision<until&&stage('play',['--equipped','--until='+until]);
  },
  replay(){const h=read(match(v2,'head.json')),v=read(match(v2,'verified-head.public.json'));
    return (v.revision<h.stateRevision||h.state.gameOver&&!fs.existsSync(match(v2,'replay.public.json')))&&
      stage('replay',['--equipped','--resume-verified','--until='+h.stateRevision]);},
  values(){
    const head=read(match(v2,'verified-head.public.json')),values=read(match(v2,'source-values.public.json'));
    const file=match(v2,'fixed-pair-progress.public.json'),search=fs.existsSync(file)?read(file):null;
    const changed=search?.binding===head.binding&&search.reverseDigest&&values.scoreEvidence!==search.reverseDigest;
    return (head.revision!==values.verified||changed||values.nativeInputStamp!==originalChoiceStamp(path.join(v2,'equipped-match')))&&stage('recorded-values');
  },
  auditOriginalValues(){
    return graphAuditStage('original-action-graph-audit.public.json','audit-original-action-graph');
  },
  auditOpeningBounds(){
    if(!fixedPairOnly||graphAuditStage('original-action-graph-audit.public.json','audit-original-action-graph'))return false;
    const evidence='opening-bound-requirements.public.json',script='audit-opening-bound-requirements';
    const missing=graphAuditStage(evidence,script);
    if(missing||!fs.existsSync(match(v2,evidence)))return missing;
    return read(match(v2,evidence)).entryReactionStamp!==openingReactionStamp(match(v2,''))&&stage(script);
  },
  auditTerminalClasses(){
    return fixedPairOnly&&graphAuditStage('terminal-class-search-audit.public.json','audit-scenario-classes',saved=>{
      const seats=saved.ancestorSearch?.winningSeats;
      return seats?.player1&&seats.player2;
    });
  },
  finalScoreLines(){
    if(!fixedPairOnly)return false;
    const head=read(match(v2,'verified-head.public.json'));
    if(!head.terminal||head.round!==5)return false;
    for(const [file,args] of [['final-supply-alternative.public.json',[]],['final-marker-alternative.public.json',['--before-marker']]]){
      const at=match(v2,file),current=fs.existsSync(at)?read(at):null;
      if(current)assert.equal(current.binding,head.binding);
      if(current?.terminal||current?.open)continue;
      return stage('search-final-supply',args);
    }
    return false;
  },
  verifiedEnding(){
    const head=read(match(v2,'verified-head.public.json'));
    if(!head.terminal)return false;
    const file=match(v2,'terminal-suffix.public.json');
    if(fs.existsSync(file)){
      const tail=read(file);
      if(tail.binding===head.binding&&tail.journal===head.journal)return false;
    }
    return stage('certify-only-actions',['--terminal-suffix']);
  },
  scoreCounterplay(){
    return fixedPairOnly&&nextScoreCounterplay()&&stage('search-score-counterplay',['--next-line']);
  },
  scoreCounterResponse(){
    return fixedPairOnly&&nextScoreResponse(Infinity)&&stage('search-score-counterplay',['--next-reply']);
  },
  counterResponseLines(){
    const folder=match(v2,'score-counterplay'),ready=[];
    if(!fixedPairOnly||!fs.existsSync(folder))return false;
    for(const name of fs.readdirSync(folder).filter(f=>/^[a-f0-9]{64}-[a-f0-9]{64}\.replies\.json$/.test(f))){
      for(const a of read(path.join(folder,name)).accepted){
        if(!originalLineIdle(a.task))continue;
        const req=originalChoiceRequest(a.task);
        const progress=originalChoiceStatus(req);
        if(['queued','waiting_for_budget'].includes(progress.status))ready.push(progress);
      }
    }
    ready.sort((a,b)=>(b.revision??0)-(a.revision??0)||a.task.localeCompare(b.task));
    return ready.length>0&&stage('score-original-line',['--choice='+ready[0].task,'--steps=10']);
  },
  refineTerminalReplies(){
    const next=fixedPairOnly&&nextTerminalReplyStep();
    return next&&stage(next.script,next.args);
  },
  photonArmour(){
    if(!fixedPairOnly||!fs.existsSync(path.join(revised,'verified.public.json')))return false;
    const file=path.join(revised,'armour-outcomes.public.json');
    const saved=fs.existsSync(file)?read(file):null;
    if(saved?.remaining===0||!availablePolandWriter(path.join(revised,'armour-outcomes.sqlite')))return false;
    return stage('photon-armour-outcomes',['12']);
  },
  photonDiceLines(){
    if(!fixedPairOnly)return false;
    const f=path.join(revised,'armour-outcomes.public.json');
    if(!fs.existsSync(f)||read(f).remaining!==0)return false;
    const index=diceIndex();
    if(!index)return stage('photon-dice-lines',['--index']);
    return nextDiceKey(index)&&stage('photon-dice-lines',['--steps=6']);
  },
  revisedOpeningReplies(){
    if(!fixedPairOnly||!fs.existsSync(path.join(revised,'opening-comparison.public.json')))return false;
    return availablePolandWriter(path.join(revised,'paired-continuations','opening-replies-writer.sqlite'))&&stage('revised-opening-replies',['4']);
  },
  revisedNearbyActions(){
    const target=fixedPairOnly&&nextRevisedNearbyTarget();
    return target&&stage('revised-nearby-actions',[target.label,'2']);
  },
  revisedOpeningValues(){
    if(!fixedPairOnly||!fs.existsSync(path.join(revised,'opening-comparison.public.json')))return false;
    if(!availablePolandWriter(path.join(revised,'value-writer.sqlite')))return false;
    const file=path.join(revised,'opening-values.public.json');
    if(fs.existsSync(file)){
      const doc=read(file);
      const pending=Object.values(doc.positions).some(p=>p.actions.length&&!p.menu);
      const heads=path.join(revised,'paired-continuations');
      const changed=fs.readdirSync(heads).filter(s=>s==='overcharge'||s==='pass'||s==='ownentry'||/^[dr][a-f0-9]{64}x$/.test(s)).some(label=>{
        const status=path.join(heads,label,'status.public.json');
        if(!fs.existsSync(status))return false;
        const s=read(status);return s.choice&&!doc.lines.some(l=>l.label===label&&l.head===s.journal);
      });
      if(doc.independentValues?.bestLabelsChecked&&!pending&&!changed)return false;
    }
    return stage('revised-search-menus',['8']);
  },
  revisedEntryReactions(){
    const next=fixedPairOnly&&nextRevisedEntryBudget();
    return next&&stage(next.script,next.args);
  },
  photonResponseLines(){
    if(!fixedPairOnly||!fs.existsSync(path.join(revised,'verified.public.json')))return false;
    const folder=path.join(revised,'paired-continuations');
    const ended=['pass','overcharge'].every(label=>{
      const file=path.join(folder,label,'status.public.json');
      return fs.existsSync(file)&&read(file).terminal===true;
    });
    return !ended&&availablePolandWriter(path.join(folder,'writer.sqlite'))&&stage('photon-paired-lines',['--steps=8']);
  },
  photonPlayerDeployments(){
    return fixedPairOnly&&openingQueueReady()&&stage('photon-paired-lines',['--queued','--steps=8']);
  },
  photonOwnEntry(){
    if(!fixedPairOnly||!fs.existsSync(path.join(revised,'verified.public.json')))return false;
    const folder=path.join(revised,'paired-continuations'),head=path.join(folder,'ownentry/status.public.json');
    if(fs.existsSync(head)&&read(head).hand>=3&&!fs.existsSync(path.join(revised,'opening-comparison.public.json')))
      return stage('photon-opening-comparison');
    if(fs.existsSync(head)&&read(head).terminal)return false;
    return availablePolandWriter(path.join(folder,'own-entry-writer.sqlite'))&&stage('photon-paired-lines',['--own-entry','--steps=8']);
  },
  terminalScenarios(){
    if(!fixedPairOnly)return false;
    generateScenarioRequests();
    const req=nextScenarioRequest();
    return req&&originalLineIdle(req.task)&&stage('score-original-line',['--scenario='+req.task,'--steps=8']);
  },
  certifyTerminalFrontiers(){
    return fixedPairOnly&&(nextTerminalMenuProbe()||nextTerminalTail())&&stage('certify-line-menus',['--frontier=3']);
  },
  terminalAncestorFork(){
    return fixedPairOnly&&nextFiniteFork(undefined,{ancestorOnly:true})&&stage('complete-finite-fork',['--ancestors','--batches=2']);
  },
  finiteEndingFork(){
    return fixedPairOnly&&nextFiniteFork()&&stage('complete-finite-fork',['--batches=2']);
  },
  originalEndOrders(){
    const h=read(match(v2,'verified-head.public.json'));
    if(!h.terminal||h.round!==5||!fs.existsSync(match(v2,'ending-key.json')))return false;
    return !fs.existsSync(match(v2,'ending-orders.public.json'))&&stage('ending-orders');
  },
  closeEndingPayments(state){
    if(!fixedPairOnly)return false;
    const file=match(v2,'fixed-pair-progress.public.json');if(!fs.existsSync(file))return false;
    const report=read(file),menu=report.originalGraph?.endingDecision;
    if(!menu||!report.path.terminal)return false;
    // Prefer finishing a finite payment tree to repeatedly starting unrelated payments.
    if(!availablePolandWriter(match(v2,'ending-tree/writer.sqlite')))return false;
    const requested=new Set(finiteChoiceRequests().filter(q=>q.root===report.originalGraph.root&&q.binding===report.binding).map(q=>q.parent));
    const candidates=[],subtrees=[];
    for(const row of menu.rows){
      const payment=row.parameters?.paymentCardInstanceIds?.length;
      if(!['open','untried'].includes(row.status))continue;
      const file=match(v2,'ending-tree/case-'+row.action+'.json');
      if(fs.existsSync(file)){
        const proof=read(file);assert.equal(proof.action,row.action);assert.equal(proof.binding,report.binding);
        const gaps=finiteEndingGaps(proof.tree,sub=>subtrees.push({...sub,action:row.action}));
        if(payment&&gaps>0&&Number.isFinite(gaps))candidates.push({row,payment,gaps});
      }else if(payment&&row.status==='untried')candidates.push({row,payment,gaps:Infinity});
    }
    candidates.sort((a,b)=>(a.gaps===b.gaps?0:a.gaps-b.gaps)||b.payment-a.payment||a.row.action.localeCompare(b.row.action));
    if(subtrees.length&&(state.lastEndingScope!=='parent'||!candidates.length)){
      subtrees.sort((a,b)=>Number(requested.has(b.parent))-Number(requested.has(a.parent))||a.gaps-b.gaps||
        b.settled-a.settled||a.parent.localeCompare(b.parent)||a.action.localeCompare(b.action));
      const next=subtrees[0];
      return {...stage('ending-tree',['--action='+next.action,'--parent='+next.parent,'--depth=12','--edges=36']),endingScope:'parent'};
    }
    if(!candidates.length)return false;
    const first=candidates[0].row,cards=JSON.stringify(first.parameters.paymentCardInstanceIds);
    // Compare the same card payment on another eligible unit without rebuilding the parent position.
    const peer=candidates.find(({row})=>row.unit!==first.unit&&row.ability===first.ability&&
      JSON.stringify(row.parameters.paymentCardInstanceIds)===cards)?.row;
    const batch=peer?[first,peer]:[first];
    return {...stage('ending-tree',[...batch.map(row=>'--action='+row.action),'--retry-open','--cases='+batch.length,'--depth=12','--edges=36']),endingScope:'root'};
  },
  originalEndAbilities(){
    const tail=match(v2,'terminal-suffix.public.json');
    if(!fs.existsSync(tail)||!fs.existsSync(match(v2,'ending-orders.public.json')))return false;
    const revision=read(tail).earliestSelection?.revision;
    if(!Number.isSafeInteger(revision))return false;
    const row=read(match(v2,'source-values.public.json')).positions[revision];
    if(!row||(row.endingTrees&&row.endingTrees.resolved===row.endingTrees.total))return false;
    return stage('ending-tree',['--remaining','--retry-open','--cases=1','--depth=9','--edges=3']);
  },
  scoreOriginalMovement(){
    const snapshot=match(v2,'fixed-pair-progress.public.json');if(!fs.existsSync(snapshot))return false;
    const groups=read(snapshot).reverse.filter(r=>r.terminalGoal);
    const trial=groups.flatMap(r=>r.comparisons).find(c=>(!c.originalLine||['open','score_pending_ruling'].includes(c.originalLine.status))&&originalLineIdle(c.task));
    return trial&&stage('score-original-line',['--trial='+trial.task,'--steps=6']);
  },
  scoreTrials(){
    const head=read(match(v2,'verified-head.public.json'));
    if(!head.terminal)return false;
    const earlier=[];
    for(const round of [5,4,3,2]){
      if(round>head.round)continue;
      const file=match(v2,'score-trials-round-'+round+'.public.json');
      const trial=fs.existsSync(file)?read(file):null;
      const goalFile=match(v2,'regression-round-'+round+'.public.json');
      const goal=fs.existsSync(goalFile)?read(goalFile):null;
      if(round===head.round&&round>=4&&goal?.journal!==head.journal){
        const end=read(match(v2,'steps/'+head.revision+'.json')).receipt;
        assert.equal(end.journalHash,head.journal);
        if(end.events.some(e=>e.type==='mission_end_game_checked'&&e.terminal&&e.round===round))
          return stage('score-task-runner');
      }
      if(!goal?.scoring||goal.binding!==head.binding||goal.revision>head.revision)continue;
      const current=trial?.version===opening.version&&trial.goalJournal===goal.journal;
      if(current&&trial.remaining===0)continue;
      earlier.push({round,updated:current?fs.statSync(file).mtimeMs:0});
    }
    earlier.sort((a,b)=>a.updated-b.updated||b.round-a.round);
    return earlier.length>0&&stage('score-task-runner',['--round='+earlier[0].round]);
  },
  scoreDeployments(){
    const planFile=match(v2,'score-tasks-round-2.public.json');
    if(!fs.existsSync(planFile))return false;
    const plan=read(planFile);
    if(!plan.deploymentSources?.length)return false;
    const first=match(v2,'score-opening-comparison.public.json');
    if(!fs.existsSync(first)||read(first).goalJournal!==plan.goalJournal||read(first).version!==opening.version)
      return stage('score-opening-comparison');
    const report=match(v2,'fixed-pair-progress.public.json');
    const rounds=fs.existsSync(report)?read(report).reverse:[];
    for(const round of [2,5,4,3]){
      const file=match(v2,'score-tasks-round-'+round+'.public.json');
      if(!fs.existsSync(file))continue;
      const goal=round===2?plan:read(file);
      if(!goal.deploymentSources?.length)continue;
      const rows=rounds.find(r=>r.goalJournal===goal.goalJournal)?.deploymentWork;
      if(!rows||rows.some(r=>!['signed_and_queued','no_accepted_candidate'].includes(r.status)))
        return stage('score-deployments',['--next','--round='+round]);
    }
    return false;
  },
  scoreReplies(){
    for(const round of [5,4,3,2]){
      const file=match(v2,'score-trials-round-'+round+'.public.json');
      if(!fs.existsSync(file))continue;
      const trials=read(file);
      if(trials.version!==opening.version)continue;
      for(const {task} of trials.completed){
        assert(/^[a-f0-9]{64}$/.test(task));
        const result=match(v2,'score-replies-'+task+'.public.json');
        if(fs.existsSync(result)){
          const packet=read(result);
          if(packet.version===trials.version&&packet.goalJournal===trials.goalJournal&&packet.completeProbe)continue;
        }
        return stage('score-trial-replies',[task]);
      }
    }
    return false;
  },
  ending(){if(fixedPairOnly)return false;const r=read(match(v1,'source-values.public.json')).positions[290].endingTrees;
    return (!r||r.resolved<r.total)&&stage('ending-tree',['--remaining','--cases=2'],'v1');},
  endingValues(){if(fixedPairOnly)return false;const dir=match(v1,'ending-tree'),report=match(v1,'source-values.public.json'),since=fs.statSync(report).mtimeMs;
    return fs.readdirSync(dir).some(name=>/^case-[a-f0-9]{64}\.json$/.test(name)&&fs.statSync(path.join(dir,name)).mtimeMs>since)&&stage('recorded-values',[],'v1');},
  handoff:()=>queued('handoff')&&stage('opening-handoff',['--next']),
  coordinates:()=>queued('grid')&&stage('search-opening-grid',['--next']),
  decisions:()=>stage('long-search',['--batch','1','--equipped']),
  scoredDeploymentsToTerminal(){
    if(!fixedPairOnly)return false;
    const file=match(v2,'fixed-pair-progress.public.json');if(!fs.existsSync(file))return false;
    const report=read(file),round=report.reverse.find(r=>r.goalRound===2);
    if(!report.originalGraph)return false;
    const ready=[];
    for(const c of round?.deploymentComparisons??[]){
      const dir=match(v2,'original-score-lines/'+c.task),file=path.join(dir,'status.public.json');
      if(!fs.existsSync(file))continue;
      const line=read(file);
      assert.equal(line.binding,report.binding);assert.equal(line.task,c.task);assert.equal(line.candidate,c.alternative.receipt);
      if(line.status!=='scored'||line.terminal)continue;
      const r=read(path.join(dir,line.revision+'.json')).receipt;
      assert.equal(line.goal.journal,line.journal);assert.equal(r.journalHash,line.journal);
      const next=savedChoiceProgress(report.binding,report.originalGraph.root,r.previousJournalHash,r.proposalHash,r.journalHash);
      if(!next)return stage('score-original-line',['--register-deployment-endings']);
      if(['queued','waiting_for_budget'].includes(next.status)&&originalLineIdle(next.task))ready.push(next);
    }
    // Reserve continuation budget for these ten deployments while other table drafts arrive.
    ready.sort((a,b)=>(b.round??0)-(a.round??0)||(b.revision??0)-(a.revision??0)||a.task.localeCompare(b.task));
    return ready.length>0&&stage('score-original-line',['--choice='+ready[0].task,'--steps=16']);
  },
  casualtyReplies(){
    if(!fixedPairOnly)return false;
    const target=nextCasualtyReply();
    return target&&stage('search-casualty-replies',['--line='+target.line,'--hand='+target.hand]);
  },
  casualtyContinuations(){
    if(!fixedPairOnly)return false;
    const target=nextCasualtyContinuation();
    return target&&stage('score-original-line',['--choice='+target.task,'--steps=8']);
  },
  boundAlternatives(state){
    if(!fixedPairOnly)return false;
    const target=nextBoundAlternative(state.lastBoundAlternative?.child);
    return target&&{...stage('score-original-line',['--choice='+target.task,'--steps=8']),boundAlternative:target};
  },
  scoreOriginalLines(){
    const file=match(v2,'fixed-pair-progress.public.json');
    if(!fs.existsSync(file))return false;
    const round=read(file).reverse.find(r=>r.goalRound===2);
    const open=round?.deploymentComparisons?.some(c=>!c.originalLine||c.originalLine.status==='open');
    return open&&stage('score-original-line',['--pending-deployment-scores','--steps=32']);
  },
  autonomousOpenings(){
    if(!fixedPairOnly)return false;
    const f=match(v2,'original-table-deployment/index.public.json');
    const index=fs.existsSync(f)?read(f):{actions:{}};
    const waiting=Object.entries(index.actions).filter(([key,r])=>r.autonomous&&
      !fs.existsSync(match(v2,'original-table-deployment/'+key+'.replies.json')));
    return waiting.length<4&&stage('original-table-deployment',['--autonomous=2']);
  },
  scoreGuidedOpenings(){
    if(!fixedPairOnly)return false;
    const file=match(v2,'fixed-pair-progress.public.json');
    if(!fs.existsSync(file)||!read(file).originalGraph?.scoreCounterplay.some(g=>g.lines.some(l=>l.terminal&&l.control?.owner===g.side)))return false;
    return stage('original-table-deployment',['--score-guided=2']);
  },
  deploymentEndpointGrids(){
    return fixedPairOnly&&certifiedGridBases().length>0&&stage('original-table-deployment',['--endpoint-grid=4']);
  },
  boundedOpeningGrids(){
    return fixedPairOnly&&certifiedGridBases().length>0&&stage('original-table-deployment',['--bounded-grid=2']);
  },
  certifyOpeningGrid(){
    if(!fixedPairOnly||!availablePolandWriter(match(v2,'original-deployment-boundaries/writer.sqlite')))return false;
    if(nextGridCertificate({groupsOnly:true}))return stage('audit-original-deployment-coverage',['--groups=2']);
    const base=nextGridCertificate();
    return base&&stage('audit-original-deployment-coverage',[base]);
  },
  autonomousOpeningReplies(){
    const requested=fixedPairOnly&&nextEntryCoverageJob();
    if(requested)return stage('table-opening-replies',['--entry-goal='+requested,'--entry-steps=4']);
    return sampleOpeningReplies(automaticOpeningGroups().find(g=>g.attempts===0));
  },
  nativeOpeningReactions(){
    if(!fixedPairOnly||!availablePolandWriter(match(v2,'opening-reaction-search/writer.sqlite')))return false;
    const next=nextOpeningReaction();
    return next&&stage('search-opening-reactions',['--placement='+next.placement,'--budget=1']);
  },
  entryReactionLines(state){
    const preferDeep=!state.lastEntryReactionDeep,target=fixedPairOnly&&nextEntryReactionPair(undefined,preferDeep);
    if(!target)return false;
    const input=[target.placement,target.reference,target.key].join(',');
    return {...stage('score-original-line',['--paired-entry-reactions='+input,'--steps=16']),entryReactionDeep:preferDeep};
  },
  openingCoordinateActions(state){
    if(!fixedPairOnly)return false;
    const modes=state.lastOpeningGeometry==='relocation'?['coordinate','relocation']:['relocation','coordinate'];
    for(const mode of modes){
      const target=nextCoordinatePosition(mode);
      if(target)return {...stage('search-coordinate-actions',['--mode='+mode,'--job='+target.job,'--parent='+target.parent,'--budget=8']),openingGeometry:mode};
    }
    return false;
  },
  openingStatusAbilities(){
    const target=fixedPairOnly&&nextOpeningStatusAbility();
    return target&&stage('opening-status-abilities',[target.parent,'4',...(target.task?[target.task]:[])]);
  },
  coordinateReplyMatches(){
    const target=fixedPairOnly&&nextCoordinateReplyBudget();
    return target&&stage('compare-coordinate-replies',[...target.tasks,'4']);
  },
  coordinateReplyLines(state){
    const preferDeep=!state.lastCoordinateReplyDeep;
    const target=fixedPairOnly&&nextCoordinateReplyDepth(undefined,preferDeep);
    return target&&{...stage('score-original-line',['--paired-scan-replies='+target.tasks.join(','),'--steps=16']),coordinateReplyDeep:preferDeep};
  },
  certifyOpeningMenus(){
    return fixedPairOnly&&nextOpeningMenuProbe()&&stage('certify-line-menus',['--opening-prefixes=4']);
  },
  openNewReplyMenus(){
    return fixedPairOnly&&unopenedReplyPlacement()&&stage('table-opening-replies',['--unopened=3','--replies=2']);
  },
  matchOpeningReplies(){
    return fixedPairOnly&&nextSharedDeployment()&&stage('match-opening-replies',['--budget=3']);
  },
  occupiedOpponentChoices(){
    const work=fixedPairOnly&&nextOccupiedOpponentScan();
    return work&&stage('search-first-opponent',[work.task,'8','--grid='+work.target,...work.donors]);
  },
  occupiedFormationLines(){
    if(!fixedPairOnly)return false;
    return nextOccupiedFormationLine(occupiedFormationRequests())&&stage('score-original-line',['--occupied-formation-lines','--steps=16']);
  },
  formationReplyLines(state){
    const budget=state.lastFormationBatch?.budget==='coverage'?'depth':'coverage';
    const next=fixedPairOnly&&nextFormationReplyLine(undefined,budget);
    if(!next)return false;
    const paired=budget==='depth'&&next.kind==='reply'&&next.peerKind==='reply';
    const input=paired?'--paired-replies='+next.task+','+next.peer:'--'+next.kind+'='+next.task;
    return {...stage('score-original-line',[input,'--steps=12']),formation:next};
  },
  matchedReplyLines(){
    const next=fixedPairOnly&&nextMatchedReplyLine();
    return next&&stage('score-original-line',['--reply='+next.task,'--steps=12']);
  },
  autonomousWidenReplies(){
    return sampleOpeningReplies(automaticOpeningGroups().find(g=>g.attempts>0));
  },
  autonomousReplyLines(){
    // Preserve a depth budget while the general queue shares budget across shallow lines.
    const ready=[];
    for(const {doc} of automaticOpeningGroups()){
      for(const attempt of doc?.group?.automatic?.attempts??[]){
        if(!attempt.receipt)continue;
        const task=replyTask(doc.binding,doc.root,doc.placement,attempt.receipt);
        if(!fs.existsSync(match(v2,'original-reply-requests/'+task+'.json'))||!originalLineIdle(task))continue;
        const progress=originalReplyProgress(task);
        if(['queued','waiting_for_budget'].includes(progress.status))ready.push(progress);
      }
    }
    ready.sort((a,b)=>(b.revision??0)-(a.revision??0)||a.task.localeCompare(b.task));
    return ready.length>0&&stage('score-original-line',['--reply='+ready[0].task,'--steps=12']);
  },
  originalTableDeployment:()=>stage('original-table-deployment',['--requests=2']),
  originalReplyLines(){
    if(fixedPairOnly)reconcileOpeningReplyRequests();
    const rows=[
      ...requestedOriginalReplies().map(r=>({...originalReplyProgress(r.task),start:r.seed.at(-1).postStateRevision,mode:'reply'})),
      ...originalChoiceRequests().map(r=>({...originalChoiceStatus(r),start:r.receipt.postStateRevision,mode:'choice'}))
    ];
    const advanced=r=>r.status==='queued'?-1:Math.max(0,r.revision-r.start);
    const next=rows.filter(r=>['queued','waiting_for_budget'].includes(r.status)&&originalLineIdle(r.task))
      .sort((a,b)=>advanced(a)-advanced(b)||a.task.localeCompare(b.task))[0];
    return next&&stage('score-original-line',['--'+next.mode+'='+next.task,'--steps=6']);
  },
  tableOpeningReplies(){
    const file=match(v2,'original-table-deployment/index.public.json');if(!fs.existsSync(file))return false;
    const seed=read(match(v2,'score-opening-comparison.public.json'));
    const known=new Set([seed.observed.receipts[0].journalHash,seed.alternative.receipts[0].journalHash]);
    const playerChoices=new Set(playerOpeningRequests(seed.binding,seed.sourceJournal).map(req=>req.receipt.proposalHash));
    const pending=Object.entries(read(file).actions).filter(([k,a])=>{
      if(a.autonomous||known.has(a.journal))return false;
      const f=match(v2,'original-table-deployment/'+k+'.replies.json');return !fs.existsSync(f)||(read(f).budgetChecked??0)<4;
    });
    const target=pending.find(([k])=>playerChoices.has(k))??pending[0];
    return target&&stage('table-opening-replies',['--placement='+target[0],'--replies=4']);
  },
  originalOpeningReplies(){
    const seed=match(v2,'score-opening-comparison.public.json');
    if(!fs.existsSync(seed))return false;
    const packet=match(v2,'original-opening-replies.public.json'),saved=fs.existsSync(packet)?read(packet):null;
    const budget=4;
    return ['observed','alternative'].some(k=>(saved?.groups[k]?.budgetChecked??0)<budget)&&
      stage('original-opening-replies',['--per-opening='+budget]);
  },
  originalSpatialReplies(){
    const queued=nextSpatialBudget();return queued&&stage(queued.script,queued.args);
  },
  scoreOpeningLines(){
    const file=match(v2,'score-opening-comparison.public.json');
    if(!fs.existsSync(file))return false;
    const saved=read(file);
    if(saved.version!==opening.version)return false;
    const db=new DatabaseSync(path.join(output,'queue.sqlite'),{readOnly:true});
    try{
      const starts=[];
      for(const row of [saved.observed,saved.alternative]){
        const status=db.prepare('SELECT status FROM line_request WHERE job=? AND start=?').get(row.job,row.studyLeaf);
        if(status&&status.status!=='terminal')starts.push(row.job+'/'+row.studyLeaf);
      }
      return starts.length>0&&stage('continue-line',['--focus','--steps=4',...starts]);
    }finally{db.close();}
  },
  pairedLines(){
    const pair=read(match(v2,'opening-handoff-pair-2d322ca9abfa.public.json'));
    assert.equal(pair.version,opening.version);assert.equal(pair.source,opening.source);
    const starts=pair.common.flatMap(choice=>['first','second'].map(side=>pair[side].job+'/'+choice[side].receipt));
    return starts.length>0&&stage('continue-line',['--focus','--steps=4',...starts]);
  },
  reactions(){
    const job='d42d9a6eb76ffa48d088b8bdbd016598d7227b056069132cb50e0c26b6f6756a',packet=read(match(v2,'opening-handoff-'+job+'.public.json'));
    const i=packet.path.findIndex(p=>p.kind==='pass_reaction_family_window'&&p.side===packet.opponent);
    assert(i>=0&&packet.version===opening.version);
    const parent=i?packet.path[i-1].journal:packet.deployment;
    const db=new DatabaseSync(path.join(output,job+'.sqlite'),{readOnly:true});
    try{
      const rows=db.prepare('SELECT child FROM edge WHERE parent=? ORDER BY child').all(parent);
      return rows.length>0&&stage('continue-line',['--focus','--steps=4',...rows.map(r=>job+'/'+r.child)]);
    }finally{db.close();}
  },
  lines:()=>stage('continue-line',['--batch','3'])
};
const order=Object.keys(jobs),mode=process.argv[2]??'--work';
assert(mode==='--work'||mode==='--once');
const lock=new DatabaseSync(path.join(output,'serial-worker-lock.sqlite'));
let worker,stopping=false;
async function runStage(task){
  const at=new URL('./poland-'+task.script+'.mjs',import.meta.url);
  worker=new Worker(at,{argv:task.args,execArgv:[],env:{...process.env,POLAND_SEARCH_RELEASE:task.release,POLAND_COMPACT_SEARCH:'1'}});
  try{await new Promise((resolve,reject)=>{
    worker.once('error',reject);
    worker.once('exit',code=>code===0?resolve():reject(Error('Worker exited '+code)));
  });}finally{worker=null;}
}
async function publishBounds(){
  await runStage(stage('recorded-values'));
  if(!stopping){const audit=jobs.auditOriginalValues();if(audit)await runStage(audit);}
  if(!stopping){const opening=jobs.auditOpeningBounds();if(opening)await runStage(opening);}
}
function stop(){stopping=true;worker?.terminate();}
process.once('SIGINT',stop);process.once('SIGTERM',stop);
try{
  // A process crash releases the SQLite writer lock and ends its worker threads.
  lock.exec('BEGIN IMMEDIATE');
  const saved=fs.existsSync(progress)?read(progress):null;
  const first=process.argv.slice(3).find(arg=>arg.startsWith('--start-at='))?.slice('--start-at='.length);
  let cursor=first??saved?.next??'play';assert(order.includes(cursor));
  const state={...saved,scope:fixedPairOnly?'v2-fixed-pair':'mixed-history',version:opening.version,next:cursor,results:saved?.results??{}};
  assert(!saved||saved.version===opening.version);
  const save=()=>atomicWrite(progress,JSON.stringify(state,null,2)+'\n');
  do{
    const name=cursor,idx=order.indexOf(name);
    if(fixedPairOnly&&!stopping){
      try{
        const previousKind=state.results.requestedFiniteInput?.lastKind;
        const pair=state.lastRequestedInput!=='pair'&&nextRequestedReplyBudget();
        const work=pair?{pair}:nextRequestedFiniteWork({preferContinuation:previousKind!=='continuation'});
        if(work){
          state.active=pair?'requestedReplyPair':'requestedFiniteInput';state.next=name;state.updated=new Date().toISOString();await save();
          if(pair)await runStage(stage('score-original-line',['--requested-reply-budgets','--steps=16']));
          else if(work==='search')await runStage(stage('complete-finite-fork',['--requested','--batches=1']));
          else if(work.task)await runStage(stage('score-original-line',['--choice='+work.task,'--steps=8']));
          if(!pair&&!stopping&&(work==='publish'||nextRequestedFiniteWork()==='publish')){
            await publishBounds();
            if(!stopping)await runStage(stage('fixed-pair-progress'));
          }
          if(pair)state.results.requestedReplyPair={status:'ran',firstTask:pair.task,requestedThrough:pair.through,maxSteps:16,updated:new Date().toISOString()};
          else state.results.requestedFiniteInput={status:'ran',lastKind:work==='publish'?previousKind:work.task?'continuation':'search',updated:new Date().toISOString()};
          state.lastRequestedInput=pair?'pair':'finite';
        }else state.lastRequestedInput=null;
      }catch(error){
        if(!stopping){const key=state.active==='requestedReplyPair'?'requestedReplyPair':'requestedFiniteInput';
          state.results[key]={status:'error',message:error.message.slice(0,500),updated:new Date().toISOString()};
          console.error(key,error.message);if(mode==='--once')process.exitCode=1;}
      }
    }
    if(stopping){state.active=null;state.next=name;await save();break;}
    state.next=name;state.active=name;state.updated=new Date().toISOString();await save();
    try{
      const task=jobs[name](state);
      if(task){
        await runStage(task);
        if(name==='nativeOpeningReactions'&&!stopping)await publishBounds();
        if(task.openingGeometry&&!stopping)state.lastOpeningGeometry=task.openingGeometry;
        if(typeof task.coordinateReplyDeep==='boolean'&&!stopping)state.lastCoordinateReplyDeep=task.coordinateReplyDeep;
        if(typeof task.entryReactionDeep==='boolean'&&!stopping)state.lastEntryReactionDeep=task.entryReactionDeep;
        if(task.formation&&!stopping)state.lastFormationBatch=task.formation;
        if(task.endingScope&&!stopping)state.lastEndingScope=task.endingScope;
        if(task.boundAlternative&&!stopping)state.lastBoundAlternative=task.boundAlternative;
        if(['play','autonomousOpenings','scoreGuidedOpenings','deploymentEndpointGrids','boundedOpeningGrids','certifyOpeningGrid','nativeOpeningReactions','entryReactionLines','openingCoordinateActions','openingStatusAbilities','coordinateReplyMatches','coordinateReplyLines','certifyOpeningMenus','autonomousOpeningReplies','autonomousWidenReplies','openNewReplyMenus','matchOpeningReplies','formationReplyLines','matchedReplyLines','autonomousReplyLines','scoreCounterplay','scoreCounterResponse','counterResponseLines','refineTerminalReplies','photonArmour','photonDiceLines','revisedOpeningReplies','revisedNearbyActions','revisedOpeningValues','revisedEntryReactions','photonResponseLines','photonOwnEntry','photonPlayerDeployments','terminalScenarios','auditTerminalClasses','auditOpeningBounds','certifyTerminalFrontiers','terminalAncestorFork','finiteEndingFork','finalScoreLines','scoreTrials','scoreDeployments','scoreOriginalMovement','closeEndingPayments','originalEndAbilities','handoff','coordinates','decisions','scoredDeploymentsToTerminal','casualtyReplies','casualtyContinuations','boundAlternatives','scoreOriginalLines','originalTableDeployment','originalReplyLines','tableOpeningReplies','originalOpeningReplies','originalSpatialReplies','scoreOpeningLines','pairedLines','reactions','lines'].includes(name)){
          if(!stopping)await runStage(stage('fixed-pair-progress'));
        }
        state.results[name]={status:'ran',updated:new Date().toISOString()};
      }else state.results[name]={status:'up-to-date',updated:new Date().toISOString()};
    }catch(error){
      if(!stopping){state.results[name]={status:'error',message:error.message.slice(0,500),updated:new Date().toISOString()};console.error(name,error.message);if(mode==='--once')process.exitCode=1;}
    }finally{worker=null;}
    if(!stopping){
      cursor=order[(idx+1)%order.length];
      if(name==='values'&&!read(match(v2,'head.json')).state.gameOver&&
        ['play','replay','values'].every(k=>state.results[k]?.status!=='error'))cursor='play';
    }
    state.active=null;state.next=cursor;state.updated=new Date().toISOString();await save();
    if(!stopping&&idx===order.length-1&&mode==='--work')await wait(3000);
  }while(!stopping&&mode==='--work');
}finally{lock.close();}
