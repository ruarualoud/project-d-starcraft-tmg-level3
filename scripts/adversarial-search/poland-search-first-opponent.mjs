import {setTimeout as delay} from 'node:timers/promises';
import {opponentBudgets} from './poland-opponent-budgets.mjs';
import {opponentGridStatus,openOpponentGrid} from './poland-opponent-position-grid.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {originalChoiceRequest,originalChoiceStatus,choiceParentReceipts,saveOriginalChoice} from './poland-original-choice-requests.mjs';
import {originalReplyRequest,originalReplyProgress,availablePolandWriter} from './poland-opening-reply-requests.mjs';
import {signedLineEdge} from './poland-original-opening-replies.mjs';
import {originalGraph} from './poland-original-graph-replay.mjs';
import {occupiedFormationRequests} from './poland-occupied-formation-evidence.mjs';
import {firstOpponentTurn} from './poland-first-opponent-turn.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {readVerifiedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';
import {saveDecisionSpace,savedDecisionSpace} from './poland-decision-space.mjs';
import {commitOriginalSample} from './poland-original-transition.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';

const match=new URL('equipped-match/',directory),spaces=fileURLToPath(new URL('deployment-to-outcome/',directory));
const folder=new URL('first-opponent-scans/',match);
const record=(f)=>JSON.parse(fs.readFileSync(f));
function donorAt(task,root,witness){
  const req=originalReplyRequest(task);assert.equal(req.root,root);
  let prior=req.seed.at(-1);
  if(prior.postStateRevision>witness.postStateRevision)return null;
  const head=originalReplyProgress(task,req);
  if((head.revision??prior.postStateRevision)<witness.postStateRevision)return null;
  const dir=new URL('original-score-lines/'+task+'/',match);
  for(let n=prior.postStateRevision+1;n<=witness.postStateRevision;n++){
    const {receipt}=record(new URL(n+'.json',dir));signedLineEdge(receipt,prior);prior=receipt;
  }
  if(prior.proposal.kind!=='parameterized'||prior.applyingSeatKey!==witness.applyingSeatKey||
    hash(prior.preGameClock)!==hash(witness.preGameClock))return null;
  return prior;
}
function requestAt(task){
  return fs.existsSync(new URL('original-graph-requests/'+task+'.json',match))?originalChoiceRequest(task):originalReplyRequest(task);
}
function plan(req,donors,gridTarget=0){
  const progress=req.receipt?originalChoiceStatus(req):originalReplyProgress(req.task,req);
  const turn=firstOpponentTurn(req,progress);if(!turn?.receipt)return null;
  const {receipt:r,prior}=turn,inputs=donors.map(id=>donorAt(id,req.root,r)).filter(Boolean);
  const file=new URL(prior.journalHash+'.json',folder);
  const saved=fs.existsSync(file)?record(file):null;
  const spatial=gridTarget>0&&r.action.actionType==='deploy'&&r.proposal.kind==='parameterized'&&r.proposal.parameters.path?.length;
  const grid=spatial?opponentGridStatus(req.root,prior.journalHash,r.proposalHash,r.journalHash):null;
  const missingMenus=turn.path.slice(1).some(r=>!savedDecisionSpace(spaces,r.previousJournalHash));
  const gridReady=spatial&&(!grid||grid.through<Math.min(gridTarget,grid.capacity));
  if(saved){
    const {digest,...body}=saved;assert.equal(hash(body),digest);assert.equal(body.parent,prior.journalHash);
    assert.equal(body.root,req.root);assert.equal(body.menu,r.legalSpaceHash);
    if(!missingMenus&&!gridReady&&body.finite.every(k=>body.checked[k])&&inputs.every(d=>d.proposalHash===r.proposalHash||body.checked[d.proposalHash]))return null;
  }
  return {req,turn,inputs,file,spatial,through:grid?.through??0};
}
export function nextOccupiedOpponentScan({requestedOnly=false,includeBusy=false}={}){
  const graph=originalGraph(),pending=[];
  for(const b of opponentBudgets(graph.data.root)){
    const req=requestAt(b.task),work=plan(req,[],b.through);
    if(work&&work.turn.prior.journalHash===b.parent&&(includeBusy||availablePolandWriter(new URL(work.file.href+'.sqlite'))))pending.push({task:b.task,donors:[],through:work.through,target:b.through,requested:true});
  }
  for(const req of requestedOnly?[]:occupiedFormationRequests()){
    const work=plan(req,req.formationSources,Number.MAX_SAFE_INTEGER);
    if(work&&availablePolandWriter(new URL(work.file.href+'.sqlite')))pending.push({task:req.task,donors:req.formationSources,through:work.through,target:work.through+4,requested:false});
  }
  return pending.sort((a,b)=>Number(b.requested)-Number(a.requested)||a.through-b.through||a.task.localeCompare(b.task))[0]??null;
}
async function search(task,donors,budget,gridTarget){
  const req=requestAt(task),work=plan(req,donors,gridTarget);if(!work)return;
  const {turn,inputs,file}=work,{receipt:witness,prior}=turn;
  const graph=originalGraph();assert.equal(graph.data.root,req.root);
  const parents=[...(req.receipt?choiceParentReceipts(req):req.seed.slice(0,-1)),...turn.path];
  while(parents.length&&graph.rows.has(parents[0].journalHash))parents.shift();
  assert(graph.rows.has(parents[0]?.previousJournalHash??prior.journalHash));
  fs.mkdirSync(folder,{recursive:true});
  const lock=new DatabaseSync(fileURLToPath(new URL(file.href+'.sqlite')));
  let lane;
  try{
    try{lock.exec('BEGIN IMMEDIATE');}catch(e){if((e.errcode&255)===5)return;throw e;}
    const room=restoreEquippedPolandRoom().room,cold=restoreEquippedPolandRoom({reuse:false}).room;
    for(let i=1;i<turn.path.length;i++){
      const before=turn.path[i-1],r=turn.path[i];if(savedDecisionSpace(spaces,before.journalHash))continue;
      const old=readVerifiedPosition(cold.engine,cold.initial,before,new URL(before.postStateRevision+'.deflate',turn.folder));
      assert(old);const menu=studyFor(old,{},room).menu(old);
      assert.equal(menu.side,r.applyingSeatKey);assert.equal(menu.space.legalSpaceHash,r.legalSpaceHash);
      await saveDecisionSpace(spaces,old,menu);
    }
    const env=readVerifiedPosition(room.engine,room.initial,prior,new URL(prior.postStateRevision+'.deflate',turn.folder));
    assert(env);const study=studyFor(env,{},room),decision=study.menu(env);
    assert.equal(decision.side,witness.applyingSeatKey);assert.equal(decision.space.legalSpaceHash,witness.legalSpaceHash);
    await saveDecisionSpace(spaces,env,decision);
    const finite=decision.space.finiteActions.map(a=>({kind:'finite',actionKey:a.actionKey}));
    const actions=new Map();
    for(const p of finite)actions.set(hash(p),{p});
    for(const d of inputs)actions.set(d.proposalHash,{p:d.proposal,donor:d});
    lane=work.spatial?openOpponentGrid(req.root,env,decision.space,witness):null;
    if(lane)for(let rank=lane.through+1;rank<=Math.min(gridTarget,lane.total-1,lane.through+budget);rank++){
      const item=lane.input(rank),key=hash(item.p);
      // Visit ranks in order even when a donor independently supplied the same point.
      const prior=actions.get(key);actions.delete(key);actions.set(key,{...prior,...item});
    }
    const saved=fs.existsSync(file)?record(file):null;
    if(saved){const {digest,...body}=saved;assert.equal(hash(body),digest);assert.equal(body.menu,witness.legalSpaceHash);}
    const result={root:req.root,parent:prior.journalHash,menu:witness.legalSpaceHash,side:decision.side,hand:witness.postStateRevision,
      finite:finite.map(p=>hash(p)),domains:decision.space.parameterDomains.length,checked:saved?.checked??{}};
    const publish=()=>writeJson(file,{...result,digest:hash(result)},{flush:true});
    for(const [key,{p,donor,grid}] of actions){
      if(result.checked[key]){if(grid)lane.save(grid,key,result.checked[key]);continue;}
      if(key===witness.proposalHash){result.checked[key]={status:'observed',receipt:witness.journalHash};continue;}
      if(budget<=0)break;
      budget--;
      const args={envelope:env,seatAuthority:study.auth[decision.side],proposal:p,expectedStateRevision:env.stateRevision,
        expectedStateHash:env.stateHash,expectedMatchBindingHash:env.matchBindingHash,expectedLegalSpaceHash:decision.space.legalSpaceHash};
      if(donor&&!decision.space.parameterDomains.some(d=>d.domainId===p.domainId)){
        result.checked[key]={status:'no_matching_domain',source:donor.journalHash};
      }else{
        const v=study.engine.preview(args);
        if(!v.ok){
          const other=studyFor(env,{},cold);assert.equal(other.menu(env).space.legalSpaceHash,witness.legalSpaceHash);
          const again=other.engine.preview({...args,seatAuthority:other.auth[decision.side]});
          assert(!again.ok);assert.deepEqual(again.error??again.reason,v.error??v.reason);
          const code=v.error?.code??v.reason;
          assert(['PARAMETER_DOMAIN_VIOLATION','PARAMETER_INVALID','PROPOSAL_INVALID'].includes(code));
          const domain=decision.space.parameterDomains.find(d=>d.domainId===p.domainId);
          const explain=referee=>{if(!domain)return null;try{referee.preflight(env.state,domain,p.parameters);return null;}catch(error){return error.message;}};
          const detail=explain(study);assert.equal(explain(other),detail);
          result.checked[key]={status:'rejected',code,...(detail?{detail}:{}),independent:true};
        }else{
          const core=v.preview.core;assert.deepEqual(core.proposal,p);
          if(donor){assert.equal(core.action.actionType,donor.action.actionType);assert.equal(core.action.pieceId,donor.action.pieceId);}
          if(core.result.chancePending)result.checked[key]={status:'chance_open'};
          else{
            const r=commitOriginalSample(study,env,decision,p,'first-opponent-'+hash([prior.journalHash,key]),v.preview);
            signedLineEdge(r,prior);assert.equal(r.proposalHash,key);assert.equal(r.postStateHash,core.result.postStateHash);
            const replay=cold.engine.replay({initialEnvelope:env,journal:[r]});assert(replay.ok);assert.equal(replay.appliedCount,1);
            assert.equal(replay.envelope.stateHash,r.postStateHash);assert.equal(replay.envelope.journalHeadHash,r.journalHash);
            saveVerifiedPosition(cold.engine,replay.envelope,new URL('ending-tree/positions/'+r.journalHash+'.deflate',match));
            assert(checkedEndingCheckpoint(r));const next=saveOriginalChoice(graph,r,null,parents);
            result.checked[key]={status:'verified',receipt:r.journalHash,task:next.task,...(donor?{source:donor.journalHash}:{})};
          }
        }
      }
      if(grid){
        lane.save(grid,key,result.checked[key]);
        if(!donor&&!result.finite.includes(key))delete result.checked[key];
      }
      publish();console.log('Opponent input',witness.postStateRevision,key,grid?'grid rank '+grid.rank:result.checked[key].status);
    }
    publish();return true;
  }finally{lane?.close();lock.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv[2]==='--requested'){
    assert.equal(process.argv.length,3);
    for(;;){
      const work=nextOccupiedOpponentScan({requestedOnly:true});
      if(work){
        if(!await search(work.task,work.donors,8,work.target))await delay(3000);
      }else if(nextOccupiedOpponentScan({requestedOnly:true,includeBusy:true}))await delay(10000);
      else break;
    }
  }else{
    const [task,count,...args]=process.argv.slice(2);
    const flag=args.find(a=>a.startsWith('--grid=')),gridTarget=flag?Number(flag.slice(7)):0,donors=args.filter(a=>a!==flag);
    assert(Number.isSafeInteger(gridTarget)&&gridTarget>=0);assert([task,...donors].every(s=>/^[a-f0-9]{64}$/.test(s)));
    const budget=Number(count);assert(Number.isSafeInteger(budget)&&budget>0);
    await search(task,donors,budget,gridTarget);
  }
}
