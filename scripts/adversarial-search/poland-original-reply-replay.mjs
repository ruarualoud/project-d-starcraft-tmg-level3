import {openingStatusBudget} from './poland-opening-status-budget.mjs';
import {fileURLToPath} from 'node:url';
import {openingReactionAt,openingReactionPath} from './poland-search-opening-reactions.mjs';
import {coordinateSource,coordinateBudgetStatus,coordinateRefusals} from './poland-coordinate-budget.mjs';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {readOriginalLineStatus} from './poland-original-line-ledger.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory} from './poland-budget-root.mjs';
import {rollKernel} from './poland-regress.mjs';
import {signedHitPool,originalArmourCasualties} from './poland-hit-pool-evidence.mjs';
import {readOriginalMenu} from './poland-original-menu-proof.mjs';
import {choiceParentReceipts,firstChoiceContinuation,originalChoiceRequest,originalChoicesAt,originalChoiceStatus,savedChoiceProgress} from './poland-original-choice-requests.mjs';
import {originalReplyRequest,originalReplyProgress} from './poland-opening-reply-requests.mjs';
import {createEquippedReplayReader,endingDecisionRevision,recordedMenuWitness} from './poland-equipped-history.mjs';
import {pendingEndingProof} from './poland-ending-prefix.mjs';
import {endingChoicePath,endingPositionInCase,verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {originalGraph,indexedOriginalReceipt,indexedOriginalPath,describeOriginalAction,originalPositionChoices} from './poland-original-graph-replay.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {terminalStateValues} from './poland-terminal-outcome.mjs';
import {readVerifiedPosition} from './poland-verified-positions.mjs';

const folder=new URL('equipped-match/',directory);
const hex=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
const read=url=>JSON.parse(fs.readFileSync(url));
function endingSuffix(job,leaf){
  if(!fs.existsSync(new URL('ending-tree/case-'+job+'.json',folder))){
    if(job===originalGraph()?.data.root)return null;
    const menu=new URL('ending-tree/root-menu.json',folder);
    if(!fs.existsSync(menu)||!fs.existsSync(new URL('ending-tree/edge-'+hash([read(menu).journal,job])+'.json',folder)))return null;
  }
  const revision=endingDecisionRevision();
  if(!Number.isSafeInteger(revision))return null;
  const origin=recordedMenuWitness(revision),suffix=endingChoicePath(job,leaf,origin,pendingEndingProof);
  if(suffix||!leaf)return suffix;
  const graph=originalGraph();
  if(!graph?.parents.has(leaf)||!endingChoicePath(job,undefined,origin,pendingEndingProof))return null;
  for(let cursor=origin.previousJournalHash;graph.parents.has(cursor);cursor=graph.parents.get(cursor).p.journal){
    if(cursor===leaf)return {parent:leaf,binding:origin.matchBindingHash,receipts:[],refs:[]};
  }
  return null;
}
function packet(job,leaf){
  if(!hex(job)||(leaf!==undefined&&!hex(leaf)))return null;
  const graphTask=fs.existsSync(new URL('original-graph-requests/'+job+'.json',folder));
  let req,refs,seed;
  if(graphTask){
    const c=originalChoiceRequest(job),r=c.receipt;
    let path=indexedOriginalPath(c.root,r.journalHash);
    const scoreDir=c.deploymentScoreLine?'original-score-lines/'+c.deploymentScoreLine+'/':null;
    const scoreCheckpoint=scoreDir?new URL(scoreDir+r.postStateRevision+'.deflate',folder):undefined;
    if(!path&&checkedEndingCheckpoint(r,scoreCheckpoint)){
      const graph=originalGraph(),chain=choiceParentReceipts(c),first=chain[0]??r,anchor=first.previousJournalHash,ancestor=graph.rows.get(anchor);
      assert.equal(graph.data.root,c.root);assert.equal(ancestor.state,first.preStateHash);assert.equal(ancestor.revision,first.preStateRevision);
      const prefix=c.root===anchor?{receipts:[],refs:[],req:{root:c.root,binding:graph.data.binding}}:indexedOriginalPath(c.root,anchor);
      assert(prefix);
      const suffix=[...chain,r];
      path={...prefix,receipts:[...prefix.receipts,...suffix],refs:[...prefix.refs,...suffix.map(edge=>scoreDir?scoreDir+edge.postStateRevision+'.json':'original-graph-requests/'+c.task+'.json')]};
    }
    assert(path);assert.equal(path.receipts.at(-1).journalHash,c.receipt.journalHash);
    req=path.req;refs=path.refs;seed=path.receipts;
  }else{
    if(!fs.existsSync(new URL('original-reply-requests/'+job+'.json',folder))){
      const ending=endingSuffix(job,leaf);
      if(!ending)return indexedOriginalPath(job,leaf)??openingReactionPath(job,leaf);
      const graph=originalGraph();if(!graph?.parents.has(ending.parent))return null;
      const prefix=indexedOriginalPath(graph.data.root,ending.parent);
      assert(prefix);assert.equal(prefix.req.binding,ending.binding);if(!ending.receipts.length)return prefix;
      assert.equal(prefix.receipts.at(-1).postStateHash,ending.receipts[0].preStateHash);
      return {req:prefix.req,receipts:prefix.receipts.concat(ending.receipts),refs:prefix.refs.concat(ending.refs)};
    }
    req=originalReplyRequest(job);seed=req.seed;
  }
  const dir=new URL('original-score-lines/'+job+'/',folder),receipts=[...seed];
  const file=new URL('status.public.json',dir);
  if(fs.existsSync(file)&&!receipts.some(r=>r.journalHash===leaf)){
    const s=readOriginalLineStatus(dir,graphTask?()=>originalChoiceRequest(job):req);
    assert.equal(s.task,job);assert.equal(s.binding,req.binding);
    const offset=graphTask?seed.length-1:0,first=seed[offset];
    assert.equal(s.sourceJournal,first.previousJournalHash);assert.equal(s.candidate,first.journalHash);
    if(graphTask){assert.equal(s.graphRoot,req.root);assert.equal(s.sourceChoice,first.journalHash);}
    else assert.equal(s.sourceReply,req.reply);
    for(const [i,item] of s.steps.entries()){
      assert.equal(item.revision,first.postStateRevision+i);
      if(offset+i<seed.length){assert.equal(item.journal,seed[offset+i].journalHash);continue;}
      const r=read(new URL(item.revision+'.json',dir)).receipt,previous=receipts.at(-1);
      assert.equal(item.revision,previous.postStateRevision+1);assert.equal(r.postStateRevision,item.revision);
      assert.equal(r.preStateRevision,previous.postStateRevision);assert.equal(r.previousJournalHash,previous.journalHash);
      assert.equal(r.preStateHash,previous.postStateHash);assert.equal(r.roomId,previous.roomId);
      assert.equal(r.matchBindingHash,req.binding);assert.equal(r.postStateHash,item.state);assert.equal(r.journalHash,item.journal);
      const {journalHash,refereeSignature,audit,...body}=r;
      assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
      assert.equal(hash(r.proposal),r.proposalHash);receipts.push(r);refs?.push('original-score-lines/'+job+'/'+item.revision+'.json');
      if(item.journal===leaf)break;
    }
  }
  if(leaf){const i=receipts.findIndex(r=>r.journalHash===leaf);if(i===-1)return null;receipts.length=i+1;}
  return {req,receipts,dir,refs};
}
export function unpublishedChoiceParents(root,job,leaf){
  const graph=originalGraph();if(graph?.data.root!==root)return null;
  if(graph.rows.has(leaf))return [];
  const path=packet(job,leaf);
  if(!path||path.req.root!==root||path.req.binding!==graph.data.binding||path.receipts.at(-1)?.journalHash!==leaf)return null;
  const start=path.receipts.findIndex(r=>!graph.rows.has(r.journalHash));
  if(start<0)return [];
  const remaining=path.receipts.slice(start);
  assert(graph.rows.has(remaining[0].previousJournalHash));
  return remaining;
}
export function originalReplyReceipt(job,leaf){
  if(!hex(job)||!hex(leaf))return null;
  if(!fs.existsSync(new URL('original-reply-requests/'+job+'.json',folder))&&!fs.existsSync(new URL('original-graph-requests/'+job+'.json',folder))){
    const indexed=indexedOriginalReceipt(job,leaf);if(indexed)return indexed;
    const ending=endingSuffix(job,leaf);
    if(ending)return ending.receipts.at(-1)??indexedOriginalReceipt(originalGraph().data.root,ending.parent);
    return openingReactionPath(job,leaf)?.receipts.at(-1)??null;
  }
  return packet(job,leaf)?.receipts.at(-1)??null;
}
export function originalReplyLine(job,leaf){
  const p=packet(job,leaf);if(!p)return null;
  const {req,receipts}=p,first=receipts[0];
  const steps=receipts.map(describeOriginalAction),last=receipts.at(-1);
  const checks=last.events.filter(e=>e.type==='mission_end_game_checked'&&e.terminal);
  let signedEnding;
  if(checks.length){
    const event=receipts.findLast(r=>r.events.some(e=>e.type==='mission_victory_points_scored'))?.events.findLast(e=>e.type==='mission_victory_points_scored');
    const scores=event?.resultingScores;
    if(Number.isFinite(scores?.player1)&&Number.isFinite(scores?.player2)){
      const values=terminalStateValues({gameOver:true,winner:checks[0].winnerSideKey,scores,log:[{events:last.events}]});
      signedEnding={journal:last.journalHash,state:last.postStateHash,round:last.postGameClock.round,scores,...values};
    }
  }
  return {originalClock:true,job,leaf:steps.at(-1).journal,rootRevision:first.preStateRevision,...(signedEnding?{signedEnding}:{}),
    sourceRoom:first.roomId,binding:req.binding,rootJournal:req.root,rootState:first.preStateHash,steps};
}
function indexedCheckpoint(ref,r){
  if(ref?.startsWith('original-score-lines/'))return new URL(ref.replace(/\.json$/,'.deflate'),folder);
  if(ref?.startsWith('ending-tree/')||ref?.startsWith('original-graph-requests/'))return new URL('ending-tree/positions/'+r.journalHash+'.deflate',folder);
  return null;
}
export function directOriginalPosition(root,journal,room){
  const graph=originalGraph();assert.equal(graph.data.root,root);assert.equal(graph.data.binding,room.initial.matchBindingHash);
  const p=graph.rows.get(journal);if(!p)return null;
  const link=graph.parents.get(journal);
  if(!link||link.edge.ref==='steps/'+p.revision+'.json'){
    const env=createEquippedReplayReader(room).at(p.revision);
    assert.equal(env.journalHeadHash,journal);assert.equal(env.stateHash,p.state);return env;
  }
  const r=indexedOriginalReceipt(root,journal),ref=link.edge.ref.split('#')[0];
  const dest=indexedCheckpoint(ref,r);
  return dest?readVerifiedPosition(room.engine,room.initial,r,dest):null;
}
export function restoreOriginalReply(scene,room){
  const {job,leaf,step}=scene.branch,p=packet(job,leaf);
  if(!p)return null;
  assert(Number.isSafeInteger(step)&&step>=0&&step<=p.receipts.length);
  const reader=createEquippedReplayReader(room),root=reader.at(p.receipts[0].preStateRevision);
  assert.equal(root.journalHeadHash,p.req.root);assert.equal(root.matchBindingHash,p.req.binding);
  let position=root,start=0;
  for(let i=step;i>0;i--){
    const r=p.receipts[i-1];
    const ref=p.refs?.[i-1]?.split('#')[0];
    if(ref==='steps/'+r.postStateRevision+'.json'){
      position=reader.at(r.postStateRevision);
      assert.equal(position.journalHeadHash,r.journalHash);assert.equal(position.stateHash,r.postStateHash);start=i;break;
    }
    const candidates=p.dir?[new URL(r.postStateRevision+'.deflate',p.dir)]:[];
    const indexed=indexedCheckpoint(ref,r);if(indexed)candidates.push(indexed);
    if(p.refs)candidates.push(new URL('original-opening-reply-positions/'+r.journalHash+'.deflate',folder));
    if(r.journalHash===p.req.reply)candidates.push(new URL('original-opening-reply-positions/'+r.journalHash+'.deflate',folder));
    if(i===1)candidates.push(new URL('original-table-deployment/'+r.proposalHash+'.deflate',folder));
    if(i===2&&r.action.actionType==='finish_activation')candidates.push(new URL('original-table-deployment/'+p.receipts[0].proposalHash+'.finish.deflate',folder));
    for(const file of candidates){
      const restored=readVerifiedPosition(room.engine,root,r,file);
      if(restored){position=restored;start=i;break;}
    }
    if(start)break;
  }
  for(const r of p.receipts.slice(start,step)){
    const checked=room.engine.replay({initialEnvelope:position,journal:[r]});assert(checked.ok,JSON.stringify(checked.error));
    position=checked.envelope;assert.equal(position.stateHash,r.postStateHash);assert.equal(position.journalHeadHash,r.journalHash);
  }
  return position;
}
const menuSummaries=new Map();
function nativeMenuSummary(graph,p){
  if(!p||p.menu!=='open'||p.declaredLegalActions||!p.actions.length)return null;
  const cached=menuSummaries.get(p.journal);if(cached)return cached;
  const saved=savedDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),p.journal);
  if(!saved)return null;
  const {space}=saved,r=indexedOriginalReceipt(graph.data.root,p.actions[0].outcomes[0].child);
  assert.equal(r.legalSpaceHash,space.legalSpaceHash);assert.equal(space.matchBindingHash,graph.data.binding);
  assert.equal(space.stateHash,p.state);assert.equal(space.sideKey,p.side);
  const families=new Map();
  for(const d of space.parameterDomains){
    const family=families.get(d.actionType)??{kind:d.actionType,domains:0,units:new Set()};
    family.domains++;if(d.pieceId)family.units.add(d.pieceId);families.set(d.actionType,family);
  }
  const result={menu:space.legalSpaceHash,finite:space.finiteActions.length,domains:space.parameterDomains.length,
    families:[...families.values()].map(f=>({...f,units:[...f.units].sort()})).sort((a,b)=>a.kind.localeCompare(b.kind))};
  if(menuSummaries.size>=64)menuSummaries.delete(menuSummaries.keys().next().value);
  menuSummaries.set(p.journal,result);return result;
}

export function originalReplyBounds(line,verifiedChoices){
  const graph=originalGraph(),raw=graph.data;
  assert.equal(raw.root,line.rootJournal);assert.equal(raw.rootState,line.rootState);assert.equal(raw.binding,line.binding);
  const unknown={player1:['0/1','1/1'],player2:['0/1','1/1']},p=graph.rows.get(line.journal);
  if(p)assert.equal(p.state,line.state);
  const next=line.steps[line.step],a=p?.actions.find(a=>a.action===next?.hash);
  if(a)assert(a.outcomes.some(o=>o.child===next.journal));
  const opening={player1:raw.player1,player2:raw.player2};
  const result={originalClock:true,graphRoot:raw.root,journal:line.journal,state:line.state,binding:line.binding,owner:p?.side??null,
    choices:p?originalPositionChoices(graph,p):[],legalCount:p?.declaredLegalActions?.length??(p?.menu==='verified_singleton'?1:p?.legalActions?.length??null),
    nativeMenu:nativeMenuSummary(graph,p),opening,before:p?.bounds??(line.step===0?opening:unknown),terminal:p?.menu==='terminal',
    knownActions:p?.actions.length??0,menuOpen:!p||p.menu==='open'||p.menu==='frontier'};
  const statusBudget=openingStatusBudget(raw.root,line.journal,line.state,raw.binding);
  if(statusBudget)result.statusAbilityDomains=statusBudget.domains;
  for(const mode of ['coordinate','relocation']){
    const stats=coordinateBudgetStatus(line.journal,mode);
    if(!stats.attempted)continue;
    const saved=savedDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),line.journal);
    const refusals=coordinateRefusals(line.journal,saved.space,mode).map(r=>{
      const domain=saved.space.parameterDomains.find(d=>d.domainId===r.domain);assert(domain);
      return {...r,ability:domain.abilityName,source:domain.sourceInstanceId};
    });
    result[mode==='coordinate'?'coordinateSearch':'relocationSearch']={...stats,refusals};
  }
  if(p?.declaredLegalActions?.length>1&&fs.existsSync(new URL('original-menu-proofs/'+p.journal+'.json.gz',folder)))result.finiteSearch=true;
  const signed=line.signedEnding;
  if(signed?.journal===line.journal){
    assert.equal(signed.state,line.state);
    if(!result.terminal){
      assert(!p?.actions.length);
      Object.assign(result,{terminal:true,menuOpen:false,legalCount:0,before:{player1:signed.player1,player2:signed.player2},
        ruling:{outcome:signed.outcome,scores:signed.scores,round:signed.round}});
    }
  }
  if(result.terminal&&!result.ruling){
    const ending=raw.endings.find(e=>e.journal===line.journal);
    assert(ending);assert.equal(ending.state,line.state);
    result.ruling={outcome:ending.outcome,scores:ending.scores,round:ending.round};
  }
  for(const c of result.choices){
    const path=c.forcedOpening??c.openingDecision;
    for(const r of path?.responses??[]){
      const status=savedChoiceProgress(raw.binding,raw.root,path.through,r.action,r.receipt);
      if(status)r.line=status;
    }
  }
  for(const c of result.choices)for(const o of c.outcomeReceipts){
    o.terminal=graph.rows.get(o.journal).menu==='terminal';
    if(o.terminal)o.winner=raw.endings.find(e=>e.journal===o.journal)?.outcome??'unknown';
    const status=savedChoiceProgress(raw.binding,raw.root,p.journal,c.action,o.journal);
    if(status)o.line=status;
  }
  const deploy=line.steps[0];
  const local=line.step>0&&deploy?.kind==='deploy'?openingReactionAt(raw.root,deploy.journal,line.journal):null;
  if(local){
    assert.equal(local.state,line.state);assert.equal(local.hand,line.rootRevision+line.step+1);
    if(result.legalCount!==null&&local.legal!==null)assert.equal(local.legal,result.legalCount);
    result.owner=local.side;
    result.knownActions=new Set([...(p?.actions??[]).map(a=>a.action),...local.options.map(o=>o.action)]).size;
    if(local.legal!==null)result.legalCount=local.legal;
    result.openingReaction={receipt:deploy.journal,unit:deploy.unit,point:deploy.point,side:deploy.side,hand:local.hand};
    const option=next&&local.options.find(o=>o.action===next.hash&&o.journal===next.journal);
    if(option&&!a&&option.roll.outcomes.length){
      Object.assign(result,{chosen:option.bounds??unknown,onlyAction:local.legal===1,
        coveredWeight:option.roll.outcomes.reduce((sum,o)=>sum+o.weight,0),totalWeight:option.roll.total});
    }
  }
  function addLiveChoice(r,job,sources,status){
    assert.equal(r.previousJournalHash,line.journal);assert.equal(r.preStateHash,line.state);
    assert.equal(r.preStateRevision,line.rootRevision+line.step);assert.equal(r.matchBindingHash,raw.binding);
    if(result.owner)assert.equal(result.owner,r.applyingSeatKey);else result.owner=r.applyingSeatKey;
    if(p?.declaredLegalActions)assert(p.declaredLegalActions.includes(r.proposalHash));
    verifiedChoices?.set(r.journalHash,r);
    const roll=rollKernel(r),seen=roll.outcomes[0],terminal=signed?.journal===r.journalHash?signed:null;
    const bounds=terminal&&roll.total===1&&seen?.weight===1?terminal:unknown;
    const pool=signedHitPool(r,hex(job)?'original-score-lines/'+job+'/'+r.postStateRevision+'.json':null);
    const armour=originalArmourCasualties(r);
    result.choices.push({...describeOriginalAction(r),...(pool?{hitPool:pool}:{}),...(armour?{armourCasualties:armour}:{}),parent:line.journal,action:r.proposalHash,receipt:r.journalHash,
      sources,replayJob:job,depth:line.step,interval:bounds.player1,protossInterval:bounds.player2,bestFor:[],provedBestFor:[],reached:[],
      outcomes:1,outcomeReceipts:[{journal:r.journalHash,outcome:seen?.id??null,weight:seen?.weight??0,line:status,
        ...(terminal?{terminal:true,winner:terminal.outcome}:{})}],
      totalWeight:roll.total,coveredWeight:seen?.weight??0});
  }
  for(const request of originalChoicesAt(raw.root,line.journal)){
    const r=request.receipt;
    if(result.choices.some(c=>c.action===r.proposalHash))continue;
    const sources=[coordinateSource(request)].filter(Boolean);
    if(request.playerDraft)sources.push({kind:'player_draft',ref:'original-graph-requests/'+request.task+'.json'});
    addLiveChoice(r,request.task,sources,originalChoiceStatus(request));
  }
  const sourceLabels={native_policy_sample:'search_policy',same_recorded_proposal:'search_replayed_choice'};
  const previous=line.steps[line.step-1];
  if(previous){
    const prior=line.steps[line.step-2]?.journal??raw.root;
    const follow=firstChoiceContinuation(raw.binding,raw.root,prior,previous.hash,line.journal);
    if(follow&&!result.choices.some(c=>c.action===follow.r.proposalHash)){
      const kind=sourceLabels[follow.decision];
      addLiveChoice(follow.r,follow.status.task,kind?[{kind,ref:follow.ref}]:[],follow.status);
    }
  }
  if(next&&!result.choices.some(c=>c.action===next.hash)){
    const ref='original-score-lines/'+line.job+'/'+(line.rootRevision+line.step+1)+'.json';
    if(fs.existsSync(new URL(ref,folder))){
      const step=read(new URL(ref,folder)),r=originalReplyReceipt(line.job,next.journal);
      assert(r);assert.equal(r.journalHash,step.receipt.journalHash);assert.equal(r.proposalHash,next.hash);
      const origin=sourceLabels[step.decision];
      const req=fs.existsSync(new URL('original-graph-requests/'+line.job+'.json',folder))?
        originalChoiceRequest(line.job):originalReplyRequest(line.job);
      addLiveChoice(r,line.job,origin?[{kind:origin,ref}]:[],originalReplyProgress(line.job,req));
    }
  }
  if(statusBudget){
    for(const row of statusBudget.attempts.filter(r=>r.status==='verified')){
      const choice=result.choices.find(c=>c.action===row.action);
      assert(choice&&choice.outcomeReceipts.some(o=>o.journal===row.receipt));
      assert.deepEqual(choice.payment,row.proposal.parameters.paymentCardInstanceIds);
      if(!choice.sources?.some(s=>s.kind==='search_status_payment')){
        choice.sources=[...(choice.sources??[]),{kind:'search_status_payment',ref:'opening-status-abilities/'+line.journal+'.json'}];
      }
    }
  }
  // A case may reach a value before the merged game graph is republished.
  let casePosition=null;
  if(line.rootRevision+line.step>0&&line.job!==raw.root){
    const revision=endingDecisionRevision();
    if(Number.isSafeInteger(revision)&&line.rootRevision+line.step>revision&&line.steps[revision-line.rootRevision]?.hash===line.job){
      casePosition=endingPositionInCase(line.job,line.journal,recordedMenuWitness(revision),pendingEndingProof);
    }
  }
  if(casePosition){
    assert.equal(casePosition.state,line.state);
    if(result.legalCount!=null)assert.equal(result.legalCount,casePosition.legal);
    result.owner=casePosition.side;result.legalCount=casePosition.legal;result.menuOpen=false;
    // This native proof has only unit-weight decisions. Its nontrivial evidence is an exact boundary value.
    const refine=(prior,value)=>{
      if(value[0]!==value[1]){assert.deepEqual(value,['0/1','1/1']);return prior;}
      assert(['0/1','1/1'].includes(value[0]));assert.equal(prior[value[0]==='0/1'?0:1],value[0]);return value;
    };
    result.before=Object.fromEntries(['player1','player2'].map(side=>[side,refine(result.before[side],casePosition.before[side])]));
    for(const move of casePosition.moves){
      let choice=result.choices.find(c=>c.action===move.action);
      if(!choice){
        const r=originalReplyReceipt(line.job,move.receipt);assert(r);
        addLiveChoice(r,line.job,[],null);choice=result.choices.at(-1);
      }
      assert(choice.outcomeReceipts.some(o=>o.journal===move.receipt));
      choice.interval=refine(choice.interval,move.player1);choice.protossInterval=refine(choice.protossInterval,move.player2);
      if(casePosition.moves.length===casePosition.legal){
        const best=['player1','player2'].filter(side=>{
          const maximize=side===casePosition.side,guarantee=move[side][maximize?0:1];
          return guarantee===(maximize?'1/1':'0/1')||casePosition.moves.every(other=>
            other===move||guarantee===other[side][maximize?1:0]);
        });
        choice.provedBestFor=[...new Set([...(choice.provedBestFor??[]),...best])];
      }
    }
  }
  const selected=next&&result.choices.find(c=>c.action===next.hash&&c.outcomeReceipts.some(o=>o.journal===next.journal));
  if(selected&&!a&&(!result.chosen||casePosition))Object.assign(result,{chosen:{player1:selected.interval,player2:selected.protossInterval},
    onlyAction:result.legalCount===1,coveredWeight:selected.coveredWeight,totalWeight:selected.totalWeight});
  result.knownActions=Math.max(result.knownActions,result.choices.length);
  const hasRecentMenu=p?fs.existsSync(new URL('original-menu-proofs/'+line.journal+'.json.gz',folder)):
    fs.existsSync(new URL('casualty-replies/'+line.journal+'/choices.public.json',folder));
  if(!result.finiteSearch&&hasRecentMenu){
    const menu=readOriginalMenu(line.journal);
    assert.equal(menu?.menu.state,line.state);assert.equal(menu.menu.binding,line.binding);
    assert(result.choices.every(c=>menu.actions.includes(c.action)));
    result.legalCount=menu.actions.length;result.owner=menu.menu.side;result.finiteSearch=true;
    result.menuOpen=false;
  }
  if(next&&a)Object.assign(result,{chosen:casePosition&&selected?{player1:selected.interval,player2:selected.protossInterval}:a.bounds??unknown,owner:p.side,onlyAction:result.legalCount===1,
    coveredWeight:a.total-a.missing,totalWeight:a.total});
  return result;
}
