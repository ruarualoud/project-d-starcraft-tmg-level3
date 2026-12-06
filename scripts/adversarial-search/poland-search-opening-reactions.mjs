import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {parseArgs} from 'node:util';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {originalGraph,graphReceipt,indexedOriginalReceipt,describeOriginalAction} from './poland-original-graph-replay.mjs';
import {endingMenu,finitePreviewFailure} from './poland-ending-menu.mjs';
import {readOriginalMenu,saveOriginalMenu} from './poland-original-menu-proof.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {readVerifiedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';
import {coordinateBudgetStatus,coordinateRefusals} from './poland-coordinate-budget.mjs';
import {firstChoiceContinuation,originalChoiceStatus,originalChoicesAt,saveOriginalChoice,savedChoiceProgress} from './poland-original-choice-requests.mjs';
import {saveDecisionSpace,savedDecisionSpace} from './poland-decision-space.mjs';
import {signedLineEdge} from './poland-original-opening-replies.mjs';
import {commitOriginalSample,knownOriginalTransition} from './poland-original-transition.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {photonFolder,verifiedPhotonLine} from './poland-photon-source-evidence.mjs';
import {isOpeningReply} from './poland-release-profile.mjs';
import {availablePolandWriter} from './poland-opening-reply-requests.mjs';
import {entryReplyIdentity,revisedEntryOpponentMenu,revisedEntrySettlement,revisedEntryBounds,revisedEntryProgress,entryArmourEvidence,entryArmourFiles} from './poland-revised-entry-reactions.mjs';
import {rollKernel} from './poland-regress.mjs';

const match=new URL('equipped-match/',directory),folder=new URL('opening-reaction-search/',match);
const file=id=>new URL(id+'.json',folder);
const hex=id=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id);
const read=url=>JSON.parse(fs.readFileSync(url));
const budgetVersion=2;
const budgetCurrent=record=>record.budgetFinished&&record.budgetVersion===budgetVersion;
const position=id=>new URL('ending-tree/positions/'+id+'.deflate',match);
const spaceFolder=fileURLToPath(new URL('deployment-to-outcome/',directory));

function trigger(receipt){
  return receipt.events.find(e=>e.type==='reaction_window_opened'&&e.triggerKind==='reserve_entered_non_entry');
}
export function openingReactionStarts(graph=originalGraph()){
  if(!graph)return [];
  if(graph.openingReactionStarts)return graph.openingReactionStarts;
  const found=[];
  for(const a of graph.rows.get(graph.data.root).actions){
    if(a.kind!=='deploy'||a.missing||a.total!==1||a.outcomes.length!==1)continue;
    const r=indexedOriginalReceipt(graph.data.root,a.outcomes[0].child),event=trigger(r);
    if(event)found.push({placement:r.journalHash,action:r.proposalHash,unit:r.action.pieceId,trigger:event.triggerHash});
  }
  graph.openingReactionStarts=found;return found;
}
export function nextOpeningReaction(graph=originalGraph()){
  return openingReactionStarts(graph).find(s=>!fs.existsSync(file(s.placement))||!budgetCurrent(read(file(s.placement))))??null;
}

export async function verifyOpeningOption(study,cold,env,d,option,prior,accepted){
  const preview=accepted??study.engine.preview({envelope:env,seatAuthority:study.auth[d.side],proposal:option.proposal,
    expectedStateHash:env.stateHash,expectedStateRevision:env.stateRevision,expectedMatchBindingHash:env.matchBindingHash,expectedLegalSpaceHash:d.space.legalSpaceHash});
  if(!preview.ok){
    const failure=finitePreviewFailure(study,env,d.side,option.proposal);
    assert(failure&&!failure.alternative,JSON.stringify(preview));
    const restored=readVerifiedPosition(cold.engine,cold.initial,prior,position(prior.journalHash));assert(restored);
    const second=finitePreviewFailure(studyFor(restored,{},cold),restored,d.side,option.proposal);
    assert.deepEqual(second,failure,'Independent native previews disagree');
    return {refusal:{...failure,independentReplay:true}};
  }
  const p=preview.preview.core.proposal,action=hash(p);assert.deepEqual(p,option.proposal);
  const r=commitOriginalSample(study,env,d,p,'opening-reaction-'+hash([env.journalHeadHash,action]),preview.preview);
  signedLineEdge(r,prior);assert.equal(r.legalSpaceHash,d.space.legalSpaceHash);assert.equal(r.applyingSeatKey,d.side);
  const replay=cold.engine.replay({initialEnvelope:env,journal:[r]});assert(replay.ok,JSON.stringify(replay.error));assert.equal(replay.appliedCount,1);
  const after=replay.envelope;assert.equal(after.stateHash,r.postStateHash);assert.equal(after.journalHeadHash,r.journalHash);
  saveVerifiedPosition(cold.engine,after,position(r.journalHash));
  const cp=checkedEndingCheckpoint(r);assert(cp);
  return {after,r,row:{parent:r.previousJournalHash,action,journal:r.journalHash,checkpoint:cp.checkpoint,kind:r.action.actionType,
    ability:r.action.abilityName??null,unit:r.action.pieceId??null,roll:rollKernel(r)}};
}

async function exploreOpening(graph,placement,rooms){
  const seed=indexedOriginalReceipt(graph.data.root,placement),event=trigger(seed);
  assert(seed.previousJournalHash===graph.data.root&&event);
  const room=rooms.native??=restoreEquippedPolandRoom().room,cold=rooms.cold??=restoreEquippedPolandRoom({reuse:false}).room;
  const env=readVerifiedPosition(cold.engine,cold.initial,seed,new URL('original-table-deployment/'+seed.proposalHash+'.deflate',match))??
    readVerifiedPosition(cold.engine,cold.initial,seed,position(placement));
  assert(env&&env.state.pendingOfficialReactionWindow?.triggerHash===event.triggerHash);
  const study=studyFor(env,{},room),point=seed.proposal.parameters.path.at(-1);
  const record=fs.existsSync(file(placement))?openingReactionView(graph.data.root,placement).data:{root:graph.data.root,binding:seed.matchBindingHash,placement,action:seed.proposalHash,unit:seed.action.pieceId,
    point:[point.xMilliInches/1000,point.yMilliInches/1000],trigger:event.triggerHash,menus:[],budgetFinished:false,trainingTruth:false};
  const persist=()=>writeJson(file(placement),record,{flush:true});
  record.budgetVersion=budgetVersion;record.budgetFinished=false;persist();
  // At the handoff and the opponent's turn exhaust only certified, finite reaction menus.
  // After each response, inspect its next original position and play a singleton when available.
  async function visit(at,prior,depth){
    if(at.state.gameOver)return;
    const existing=at.state.pendingOfficialReactionWindow,decision=study.menu(at);
    const plan=endingMenu(study,at,decision);await saveDecisionSpace(spaceFolder,at,decision);
    const rows=plan.proposals,scope=depth<2?'reaction':'successor';
    let m=record.menus.find(v=>v.parent===at.journalHeadHash);
    if(!m){m={parent:at.journalHeadHash,state:at.stateHash,hand:at.stateRevision+1,side:decision.side,scope,
      menu:decision.space.legalSpaceHash,finite:plan.menu.finite.length,domains:plan.menu.domains.length,
      legal:plan.menu.covered&&rows?rows.length:null,options:[],status:'inspected'};
      record.menus.push(m);persist();
    }else{assert.equal(m.scope,scope);assert.equal(m.menu,decision.space.legalSpaceHash);assert.equal(m.side,decision.side);}
    const sameWindow=existing?.triggerKind===event.triggerKind&&existing.triggerHash===event.triggerHash;
    const reactionKinds=new Set(['pass_reaction_family_window','resolve_reaction_family_ability']);
    if(!plan.menu.covered||!rows?.length||!(depth<2?sameWindow&&rows.every(o=>reactionKinds.has(o.kind)):rows.length===1))return;
    const next=[];
    for(const option of rows){
      const saved=m.options.find(o=>o.action===hash(option.proposal));
      if(saved){
        const r=knownOriginalTransition(m.parent,saved.action);signedLineEdge(r,prior);assert.equal(r.journalHash,saved.journal);
        const restored=readVerifiedPosition(cold.engine,at,r,position(saved.journal));
        if(restored){next.push({r,after:restored});continue;}
      }
      const hit=await verifyOpeningOption(study,cold,at,decision,option,prior);
      if(hit.refusal){
        assert.equal(m.options.length,0);m.refusal=hit.refusal;m.status='referee_rejected';persist();return;
      }
      if(!m.options.length){const proof=await saveOriginalMenu(plan,hit.r);assert.equal(proof.actions.length,rows.length);m.legal=proof.actions.length;m.proof=proof.ref;}
      if(saved)assert.deepEqual(saved,hit.row);else m.options.push(hit.row);
      persist();next.push(hit);
      if(scope==='reaction'&&decision.side!==seed.applyingSeatKey)queueOpponentChoice(graph,prior,hit.r);
    }
    assert.equal(new Set(m.options.map(o=>o.action)).size,rows.length);
    m.status='all_inputs_executed';persist();
    if(depth<2)for(const hit of next){
      // A sampled random outcome leaves its other positive-mass outcomes open.
      await visit(hit.after,hit.r,depth+1);
    }
  }
  await visit(env,seed,0);record.budgetFinished=true;persist();
  console.log('Opening reaction budget',placement,record.menus.map(m=>[m.hand,m.side,m.legal,m.options.length,m.status]));
}
export function openingReactionView(root,placement){
  if(!hex(root)||!hex(placement)||!fs.existsSync(file(placement)))return null;
  const graph=originalGraph();if(graph.data.root!==root)return null;
  const data=read(file(placement)),seed=indexedOriginalReceipt(root,placement);
  if(!seed||seed.previousJournalHash!==root)return null;
  assert.equal(data.root,root);assert.equal(data.binding,seed.matchBindingHash);
  assert.equal(data.placement,placement);assert.equal(data.action,seed.proposalHash);assert.equal(data.trigger,trigger(seed)?.triggerHash);
  const point=seed.proposal.parameters.path.at(-1);assert.equal(data.unit,seed.action.pieceId);
  assert.deepEqual(data.point,[point.xMilliInches/1000,point.yMilliInches/1000]);
  const receipts=new Map([[placement,seed]]);
  for(const m of data.menus){
    const prior=receipts.get(m.parent);assert(prior&&m.state===prior.postStateHash&&m.hand===prior.postStateRevision+1);
    const proof=m.proof?readOriginalMenu(m.parent):null;
    if(proof){assert.equal(proof.ref,m.proof);assert.equal(proof.actions.length,m.legal);assert.equal(proof.menu.legalSpace,m.menu);assert.equal(proof.menu.side,m.side);}
    if(m.refusal){
      const f=m.refusal,space=savedDecisionSpace(spaceFolder,m.parent)?.space,other=m.side==='player1'?'player2':'player1';
      assert.equal(m.status,'referee_rejected');assert.equal(m.options.length,0);
      assert.equal(f.independentReplay,true);assert.equal(f.terminal,false);assert.equal(f.binding,seed.matchBindingHash);
      assert.equal(f.journal,m.parent);assert.equal(f.state,m.state);assert.equal(f.revision,m.hand-1);assert.equal(f.seat,m.side);
      assert.equal(f.menus[m.side].hash,m.menu);assert.equal(f.menus[other].domains+f.menus[other].finite,0);
      assert.equal(space.legalSpaceHash,m.menu);assert.equal(space.parameterDomains.length,0);
      assert.deepEqual(f.failures.map(x=>[x.proposal.actionKey,x.action]),space.finiteActions.map(x=>[x.actionKey,x.action.actionType]));
      assert(f.failures.length&&f.failures.every(x=>x.proposal.kind==='finite'&&x.reason==='PROPOSAL_INVALID'&&typeof x.detail==='string'));
    }
    for(const row of m.options){
      assert(proof?.actions.includes(row.action));
      const r=knownOriginalTransition(m.parent,row.action);signedLineEdge(r,prior);
      assert.equal(r.journalHash,row.journal);assert.equal(r.legalSpaceHash,m.menu);assert.equal(r.applyingSeatKey,m.side);
      assert.equal(r.action.actionType,row.kind);assert.equal(r.action.abilityName??null,row.ability);assert.equal(r.action.pieceId??null,row.unit);
      assert.deepEqual(row.roll,rollKernel(r));receipts.set(row.journal,r);
    }
    if(m.status==='all_inputs_executed')assert.deepEqual([...proof.actions].sort(),m.options.map(o=>o.action).sort());
  }
  return {data,receipts};
}

// Follow only signed actions descended from this deployment, including before the next global publication.
export function openingReactionPath(placement,leaf){
  if(!hex(placement)||!hex(leaf)||!fs.existsSync(file(placement)))return null;
  const graph=originalGraph(),view=openingReactionView(graph.data.root,placement);
  if(!view?.receipts.has(leaf))return null;
  const receipts=[],refs=[];
  for(let id=leaf;id!==graph.data.root;){
    const r=view.receipts.get(id);assert(r);
    receipts.push(r);refs.push(id===placement?graph.parents.get(placement).edge.ref:'ending-tree/edge-'+hash([r.previousJournalHash,r.proposalHash])+'.json');
    id=r.previousJournalHash;
  }
  return {req:{root:graph.data.root,binding:graph.data.binding},receipts:receipts.reverse(),refs:refs.reverse()};
}
function witnessedOptions(graph,view,menu){
  const options=[...menu.options],parent=graph.rows.get(menu.parent);
  if(menu.scope==='successor'){
    function append(r,replayJob,line){
      if(options.some(o=>o.action===r.proposalHash))return;
      signedLineEdge(r,view.receipts.get(menu.parent));assert.equal(r.legalSpaceHash,menu.menu);assert.equal(r.applyingSeatKey,menu.side);
      const description=describeOriginalAction(r);
      options.push({parent:menu.parent,action:r.proposalHash,journal:r.journalHash,replayJob,kind:r.action.actionType,
        ability:description.ability,unit:description.unit,point:description.abilityPoint,
        exhaustedCards:description.exhaustedCards,paymentFor:description.paymentFor,paymentPriority:description.paymentPriority,payment:description.payment??null,roll:rollKernel(r),line});
    }
    for(const q of originalChoicesAt(graph.data.root,menu.parent))append(q.receipt,q.task,originalChoiceStatus(q));
    const prior=view.receipts.get(menu.parent);
    const follow=firstChoiceContinuation(prior.matchBindingHash,graph.data.root,prior.previousJournalHash,prior.proposalHash,prior.journalHash);
    if(follow)append(follow.r,follow.status.task,follow.status);
    return options;
  }
  if(!parent||menu.status==='all_inputs_executed')return options;
  for(const a of parent.actions){
    if(options.some(o=>o.action===a.action)||a.total!==1||a.missing||a.outcomes.length!==1||a.outcomes[0].outcome!=='forced')continue;
    const r=indexedOriginalReceipt(graph.data.root,a.outcomes[0].child);
    if(!['pass_reaction_family_window','resolve_reaction_family_ability'].includes(r.action.actionType))continue;
    signedLineEdge(r,view.receipts.get(menu.parent));assert.equal(r.legalSpaceHash,menu.menu);assert.equal(r.applyingSeatKey,menu.side);
    options.push({parent:menu.parent,action:r.proposalHash,journal:r.journalHash,replayJob:graph.data.root,kind:r.action.actionType,
      ability:r.action.abilityName??null,unit:r.action.pieceId??null,roll:rollKernel(r)});
  }
  return options;
}
// A signed native input can arrive after the value graph was built.
export function openingReactionPublication(graph,view){
  if(!view)return [];
  return view.data.menus.filter(m=>m.scope==='reaction').map(m=>{
    const parent=graph.rows.get(m.parent);
    if(parent){assert.equal(parent.state,m.state);assert.equal(parent.revision+1,m.hand);}
    const edges=m.options.map(o=>{
      const link=graph.parents.get(o.journal);
      if(link){
        assert.equal(link.p.journal,m.parent);assert.equal(link.a.action,o.action);
        const signed=graphReceipt(graph,link);
        assert.equal(signed.journalHash,view.receipts.get(o.journal).journalHash);
        assert.equal(signed.legalSpaceHash,m.menu);assert.equal(link.a.total,o.roll.total);
        assert(o.roll.outcomes.length<=1);
        const observed=o.roll.outcomes[0]??{id:'unknown',weight:0};
        assert.equal(link.edge.outcome,observed.id);assert.equal(link.edge.weight,observed.weight);
      }
      return {action:o.action,journal:o.journal,published:!!link};
    });
    const complete=m.status==='all_inputs_executed',proof=m.proof??null;
    const menuPublished=Boolean(complete&&proof&&parent?.nativeMenuEvidence===proof&&
      ['verified_finite','verified_singleton'].includes(parent.menu));
    if(menuPublished){
      assert(edges.every(e=>e.published));assert.equal(m.legal,edges.length);
      assert.deepEqual(parent.actions.map(a=>a.action).sort(),edges.map(e=>e.action).sort());
    }
    return {parent:m.parent,hand:m.hand,side:m.side,legal:proof?m.legal:null,proof,complete,menuPublished,edges};
  });
}

export function openingReactionCoverage(root,binding,placements){
  const graph=originalGraph();assert.equal(graph.data.root,root);assert.equal(graph.data.binding,binding);
  return openingReactionStarts(graph).filter(s=>placements.has(s.placement)).map(s=>{
    const view=openingReactionView(root,s.placement),menus=view?.data.menus??[];
    const first=menus.find(m=>m.parent===s.placement),owner=view?.receipts.get(s.placement).applyingSeatKey;
    const forced=first?.legal===1&&first.status==='all_inputs_executed'&&first.side===owner&&
      first.options[0]?.roll.total===1&&first.options[0].roll.outcomes[0]?.id==='forced';
    const response=menus.find(m=>m.scope==='reaction'&&m.side!==owner);
    const coordinateBudgets=menus.filter(m=>m.scope==='successor'&&m.domains>0).map(m=>({
      parent:m.parent,hand:m.hand,...coordinateBudgetStatus(m.parent)
    })).filter(b=>b.attempted>0);
    const pair=view?pairedReactionMenu(graph,view.receipts.get(s.placement),view):null;
    const completeReactionMenu=pair?.complete?hash([s.unit,pair.handoff,pair.side,pair.hand,[...pair.choices.keys()].sort()]):null;
    const responseLines=pair?.complete?[...pair.choices.values()].map(({branch})=>{
      const revised=branch.refusal?revisedEntrySettlement(root,branch.journal):null;
      const armour=revised?entryArmourEvidence(revised):null;
      const menu=revised?revisedEntryOpponentMenu(revised):null;
      return {journal:branch.journal,hand:pair.hand,verifiedThrough:branch.line?.revision??pair.hand,
        terminal:branch.line?.terminal===true,refused:Boolean(branch.refusal||branch.line?.rejection),
        revised:revised?{...revised,point:view.data.point,through:revisedEntryProgress(revised)?.hand??8,
          covered:armour?.covered??0,total:216,opponentMenu:menu&&{parent:menu.parent,scene:menu.scene,
            legal:menu.legal,signed:menu.signed,complete:menu.complete,inspected:menu.inspected}}:null};
    }):[];
    return {placement:s.placement,unit:s.unit,point:view?.data.point??null,forcedHandoff:!!forced,coordinateBudgets,completeReactionMenu,responseLines,
      opponentHand:response?.hand??null,legal:response?.proof?response.legal:null,tried:response?witnessedOptions(graph,view,response).length:0,
      refusedAt:menus.filter(m=>m.refusal).map(m=>m.hand),file:view?'opening-reaction-search/'+s.placement+'.json':null};
  });
}
export function nextRevisedEntryBudget(graph=originalGraph()){
  if(!graph||!verifiedPhotonLine())return null;
  const root=graph.data.root,lines=[];
  for(const start of openingReactionStarts(graph)){
    const view=openingReactionView(root,start.placement);
    for(const menu of view?.data.menus??[]){
      if(!menu.refusal?.failures.some(f=>f.detail==='ARMOUR_ROLL_ACTIVATION_REQUIRED')||
        !graph.rows.has(menu.parent))continue;
      const settled=revisedEntrySettlement(root,menu.parent);
      if(settled){
        const replies=revisedEntryOpponentMenu(settled);
        if((!replies?.inspected||replies.legal!=null&&!replies.complete)&&
          availablePolandWriter(new URL('paired-continuations/opening-replies-writer.sqlite',photonFolder))){
          const prefix=settled.reactionScene.slice(0,-1);
          return {script:'revised-opening-replies',args:['4','--finite='+prefix+'3','--finite='+prefix+'4']};
        }
        for(const action of replies?.actions??[]){
          const line=action.line;
          if(!line||line.terminal||!isOpeningReply(line.label))continue;
          if(line.hand===5&&availablePolandWriter(new URL('paired-continuations/opening-replies-writer.sqlite',photonFolder)))
            return {script:'revised-opening-replies',args:['2','--line='+line.label]};
          lines.push(line);
        }
        if(!replies){
          const line=revisedEntryProgress(settled);
          if(line&&!line.terminal&&line.label!=='overcharge')lines.push(line);
        }
        const evidence=entryArmourEvidence(settled);
        if((evidence?.covered??0)<216&&availablePolandWriter(entryArmourFiles(menu.parent).lock))
          return {script:'photon-armour-outcomes',args:['24',menu.parent]};
      }else{
        const lock=new URL('paired-continuations/source-'+menu.parent+'.sqlite',photonFolder);
        if(availablePolandWriter(lock))return {script:'photon-paired-lines',args:['--entry-reaction='+menu.parent]};
      }
    }
  }
  lines.sort((a,b)=>a.hand-b.hand||a.label.localeCompare(b.label));
  if(lines.length&&availablePolandWriter(new URL('paired-continuations/opening-replies-writer.sqlite',photonFolder)))
    return {script:'revised-opening-replies',args:['8','--line='+lines[0].label]};
  return null;
}

export function openingReactionAt(root,placement,parent){
  if(!hex(placement)||!fs.existsSync(file(placement))||!read(file(placement)).menus.some(m=>m.parent===parent))return null;
  return openingReactionReport(root,placement)?.menus.find(m=>m.parent===parent)??null;
}
function checkedReactionSpace(m){
  const space=savedDecisionSpace(spaceFolder,m.parent)?.space;assert(space&&space.stateHash===m.state);
  assert.equal(space.sideKey,m.side);assert.equal(space.legalSpaceHash,m.menu);
  assert.equal(space.finiteActions.length,m.finite);assert.equal(space.parameterDomains.length,m.domains);
  return space;
}
function nativeReactionDomains(space){
  return space.parameterDomains.map(d=>{
    const schema=d.parameterSchema??{},payments=schema.paymentCardInstanceIds;
    return {domain:d.domainId,kind:d.actionType,ability:d.abilityName??null,unit:d.pieceId??null,
      point:schema.coordinate?.type==='world_point_milli_inches',edge:schema.required?.includes('edgeSide')??false,
      paymentChoices:Array.isArray(payments?.enum)?payments.enum.length:Array.isArray(payments?.const)?1:schema.paymentCardInstanceIdsByChoice?.default?.length??null};
  });
}

export function openingReactionReport(root,placement){
  if(!hex(root)||!hex(placement))return null;
  const graph=originalGraph();if(graph?.data.root!==root)return null;
  const seed=indexedOriginalReceipt(root,placement);
  if(!seed||seed.previousJournalHash!==root||!trigger(seed))return null;
  const selected=graph.rows.get(root).actions.find(a=>a.action===seed.proposalHash);
  const info={root,placement,unit:seed.action.pieceId,before:graph.rows.get(root).bounds,selected:selected.bounds};
  const view=openingReactionView(root,placement);if(!view)return {...info,status:'awaiting_budget',menus:[]};
  const menus=view.data.menus.map(m=>{
    const domainDetails=nativeReactionDomains(checkedReactionSpace(m));
    const p=graph.rows.get(m.parent);if(p)assert.equal(p.state,m.state);
    const coordinates=m.scope==='successor'&&domainDetails.some(d=>d.point)?coordinateBudgetStatus(m.parent):null;
    return {...m,domainDetails,coordinates,bounds:p?.bounds??null,legal:m.proof?m.legal:null,
      options:witnessedOptions(graph,view,m).map(o=>{
        const a=p?.actions.find(c=>c.action===o.action);
        const line=m.scope==='reaction'&&m.side!==seed.applyingSeatKey?savedChoiceProgress(seed.matchBindingHash,root,m.parent,o.action,o.journal):o.line??null;
        return {...o,bounds:a?.bounds??null,bestFor:a?.bestFor??[],missing:a?.missing??null,total:a?.total??null,line};
      })};
  });
  return {...info,status:budgetCurrent(view.data)?'budget_finished':'searching',menus};
}

// The native adapter scopes each proposal to its own window. Compare the inputs,
// then use each window's own signed proposal and receipt for values and replay.
function reactionInput(receipt){
  const proposal=receipt.proposal;
  if(proposal.kind!=='parameterized')return null;
  const wrappers=[];
  let action=receipt.action;
  while(action.sourceAction){
    const {sourceAction,sourceActionHash,...wrapper}=action;
    wrappers.push(wrapper);
    action=sourceAction;
  }
  const {reactionPlan,...adapter}=action;
  if(adapter.executorId!=='official-reaction-family-adapter-v1'||adapter.executorVersion!=='1.0.0'||
    reactionPlan?.schema!=='starcraft_tmg_official_reaction_family_plan_v1'||reactionPlan.semanticVersion!=='1.0.0')return null;
  const {windowHash,domainId,planHash,...plan}=reactionPlan;
  if(![windowHash,domainId,planHash].every(hex)||hash(proposal.parameters)!==hash(plan.canonicalParameters))return null;
  const {domainId:proposalDomain,...input}=proposal;
  if(typeof proposalDomain!=='string')return null;
  return {key:hash([receipt.matchBindingHash,receipt.applyingSeatKey,wrappers,adapter,plan,input]),
    source:plan.sourceInstanceId,parameters:plan.canonicalParameters};
}

function pairedReactionMenu(graph,seed,view=openingReactionView(graph.data.root,seed.journalHash)){
  const placement=seed.journalHash;
  if(!view)return null;
  const menus=view.data.menus,first=menus.find(m=>m.parent===placement&&m.scope==='reaction');
  const pass=first?.options[0];
  if(!first?.proof||first.status!=='all_inputs_executed'||first.legal!==1||first.side!==seed.applyingSeatKey||
    pass?.kind!=='pass_reaction_family_window'||pass.roll.total!==1||pass.roll.outcomes.length!==1||
    pass.roll.outcomes[0].id!=='forced'||pass.roll.outcomes[0].weight!==1)return null;
  const handoff=reactionInput(view.receipts.get(pass.journal));
  if(!handoff)return null;
  const menu=menus.find(m=>m.parent===pass.journal&&m.scope==='reaction'&&m.side!==first.side);
  if(!menu?.proof)return null;
  const choices=new Map(),actions=graph.rows.get(menu.parent)?.actions??[];
  for(const option of menu.options){
    const input=reactionInput(view.receipts.get(option.journal));
    if(!input)continue;
    // An ambiguous input must never be joined to an arbitrary native action.
    if(choices.has(input.key)){choices.set(input.key,null);continue;}
    const value=actions.find(a=>a.action===option.action);
    choices.set(input.key,{...input,kind:option.kind,ability:option.ability,branch:{
      parent:menu.parent,action:option.action,journal:option.journal,bounds:value?.bounds??null,bestFor:value?.bestFor??[],
      line:savedChoiceProgress(graph.data.binding,graph.data.root,menu.parent,option.action,option.journal),
      refusal:menus.find(m=>m.parent===option.journal)?.refusal?.failures.map(f=>f.detail)??null
    }});
  }
  return {handoff:handoff.key,side:menu.side,hand:menu.hand,legal:menu.legal,choices,
    complete:menu.status==='all_inputs_executed'&&[...choices.values()].filter(Boolean).length===menu.legal};
}

function reactionProofStatus(graph,view,row){
  const menus=openingReactionPublication(graph,view);
  const checked=new Map((row?.reactionMenus??[]).map(m=>[m.parent,m]));
  let signed=0,published=0,audited=0;
  for(const m of menus){
    const audit=checked.get(m.parent);
    const receipts=new Set(audit?.edges.filter(e=>e.published&&e.queries?.length===4).map(e=>e.journal));
    for(const e of m.edges){
      signed++;
      if(e.published){published++;if(receipts.has(e.journal))audited++;}
    }
  }
  const requirements=(row?.queries??[]).filter(q=>menus.some(m=>m.menuPublished&&m.side!==graph.rows.get(graph.data.root).side&&
    m.parent===q.parent&&m.legal===q.legal&&checked.get(m.parent)?.menuPublished&&['all_actions','one_action'].includes(q.mode)));
  return {graph:graph.sha256,signed,published,audited,queries:requirements.map(q=>({
    parent:q.parent,hand:q.hand,owner:q.owner,side:q.side,direction:q.direction,mode:q.mode,legal:q.legal,listed:q.listed,openMenu:q.openMenu,unresolved:q.unresolved
  }))};
}

export function compareOpeningReactions(root,placement,reference,withGraphProof=false){
  if(![root,placement,reference].every(hex)||placement===reference)return null;
  const graph=originalGraph();if(graph?.data.root!==root)return null;
  const seeds=[placement,reference].map(id=>indexedOriginalReceipt(root,id));
  if(!seeds.every(s=>s?.previousJournalHash===root&&s.action.pieceId&&trigger(s))||
    seeds[0].action.pieceId!==seeds[1].action.pieceId||seeds[0].applyingSeatKey!==seeds[1].applyingSeatKey)return null;
  const views=seeds.map(s=>openingReactionView(root,s.journalHash));
  const auditFile=new URL('opening-bound-requirements.public.json',match);
  const audit=withGraphProof&&fs.existsSync(auditFile)?read(auditFile):null;
  const audited=audit?.graphSha256===graph.sha256&&audit.binding===graph.data.binding&&audit.root===root?audit.rows:[];
  const [selected,other]=seeds.map((s,i)=>{
    const p=s.proposal.parameters.path.at(-1);
    const proof=withGraphProof?reactionProofStatus(graph,views[i],audited.find(row=>row.receipt===s.journalHash)):null;
    return {placement:s.journalHash,point:[p.xMilliInches/1000,p.yMilliInches/1000],...(proof?{proof}:{})};
  });
  const [a,b]=seeds.map((s,i)=>pairedReactionMenu(graph,s,views[i]));
  const result={selected,reference:other,choices:[],legal:[a?.legal??null,b?.legal??null],complete:false};
  if(!a||!b)return {...result,status:'awaiting_menus'};
  if(a.handoff!==b.handoff||a.side!==b.side||a.hand!==b.hand)return {...result,status:'different_handoff'};
  const revisedMenus=[a,b].map(menu=>{
    if(!withGraphProof)return null;
    const photon=[...menu.choices.values()].find(c=>c?.ability==='Photon Overcharge'&&c.branch.refusal);
    const settled=photon&&revisedEntrySettlement(root,photon.branch.journal);
    return settled?revisedEntryOpponentMenu(settled):null;
  });
  for(const [i,side] of [selected,other].entries())if(revisedMenus[i])side.revisedMenu=revisedMenus[i];
  function responseEvidence(branch,slot){
    const placement=seeds[slot].journalHash;
    const revisedMenu=revisedMenus[slot];
    if(revisedMenu&&branch.parent===revisedMenu.originalParent){
      const receipt=indexedOriginalReceipt(root,branch.journal);
      const counterpart=revisedMenu.actions.find(a=>a.identity===entryReplyIdentity(receipt));
      if(counterpart)branch={...branch,revisedReply:{...counterpart,before:revisedMenu.before,version:revisedMenu.version}};
    }
    if(withGraphProof&&branch.refusal){
      const revised=revisedEntrySettlement(root,branch.journal);
      if(revised)branch={...branch,revised:{...revised,armour:entryArmourEvidence(revised),line:revisedEntryProgress(revised),bounds:revisedEntryBounds(revised)}};
    }
    const menu=withGraphProof&&views[slot]?.data.menus.find(m=>m.scope==='successor'&&m.parent===branch.journal);
    if(menu){
      const space=checkedReactionSpace(menu),coordinates=nativeReactionDomains(space).filter(d=>d.point),at=graph.rows.get(menu.parent);
      const rejected=coordinates.length?coordinateRefusals(menu.parent,space).map(sample=>{
        const d=coordinates.find(d=>d.domain===sample.domain);assert(d);
        const p=sample.parameters.coordinate;
        return {ability:d.ability,kind:d.kind,point:[p.xMilliInches/1000,p.yMilliInches/1000],reason:sample.reason};
      }):[];
      const samples=coordinates.length?witnessedOptions(graph,views[slot],menu).filter(o=>o.point).map(o=>({
        ability:o.ability,kind:o.kind,point:o.point,payment:o.payment,paymentFor:o.paymentFor,
        job:o.replayJob??placement,journal:o.journal,bounds:audited.length?(at?.actions.find(a=>a.action===o.action)?.bounds??null):null
      })):[];
      branch={...branch,nativeNext:{hand:menu.hand,side:menu.side,finite:menu.finite,domains:menu.domains,coordinates,samples,rejected,
        budget:coordinates.length?coordinateBudgetStatus(menu.parent):null}};
    }
    const checked=audited.find(row=>row.receipt===placement)?.reactionMenus?.find(m=>m.parent===branch.parent)?.edges.find(e=>e.journal===branch.journal&&e.action===branch.action);
    if(checked?.published&&checked.queries?.length===4)branch={...branch,queries:checked.queries,before:graph.rows.get(branch.parent).bounds};
    else if(withGraphProof)branch={...branch,bounds:null,bestFor:[]};
    if(!(branch.line?.revision>a.hand))return branch;
    const next=firstChoiceContinuation(graph.data.binding,root,branch.parent,branch.action,branch.journal);
    if(!next)return branch;
    const r=next.r,move=describeOriginalAction(r);
    return {...branch,first:{hand:r.postStateRevision,side:move.side,kind:move.kind,ability:move.ability,unit:move.unit,
      point:move.abilityPoint??move.point,journal:r.journalHash}};
  }
  for(const [key,left] of a.choices){
    const right=b.choices.get(key);if(!left||!right)continue;
    result.choices.push({key,kind:left.kind,ability:left.ability,source:left.source,parameters:left.parameters,
      selected:responseEvidence(left.branch,0),reference:responseEvidence(right.branch,1)});
  }
  return {...result,status:'compared',side:a.side,hand:a.hand,complete:a.complete&&b.complete};
}

// Group by the forced handoff and the full native input once per deployment.
export function nextEntryReactionPair(graph=originalGraph(),preferDeep=false){
  if(!graph)return null;
  const groups=new Map();
  for(const start of openingReactionStarts(graph)){
    const seed=indexedOriginalReceipt(graph.data.root,start.placement);
    const view=openingReactionView(graph.data.root,start.placement);
    const menu=pairedReactionMenu(graph,seed,view);
    if(!menu)continue;
    for(const [key,choice] of menu.choices){
      const branch=choice?.branch,line=branch?.line;
      if(!line||branch.refusal||(line.recovery?.latestReceipt>line.recovery?.verifiedThrough))continue;
      const ready=['queued','waiting_for_budget'].includes(line.status);
      if(!ready&&line.status!=='terminal')continue;
      const group=hash([start.unit,menu.side,menu.hand,menu.handoff,key]);
      if(!groups.has(group))groups.set(group,[]);
      groups.get(group).push({key,placement:start.placement,hand:line.revision??menu.hand,ready});
    }
  }
  const rank=(a,b)=>(preferDeep?b.hand-a.hand:a.hand-b.hand)||a.placement.localeCompare(b.placement);
  const pairs=[];
  for(const candidates of groups.values()){
    candidates.sort(rank);
    const active=candidates.find(p=>p.ready);
    if(!active)continue;
    const other=candidates.find(p=>p!==active&&p.ready)??candidates.find(p=>p!==active);
    if(other)pairs.push({...active,reference:other.placement,hand:Math.min(active.hand,other.hand)});
  }
  pairs.sort(rank);
  return pairs[0]??null;
}

function queueOpponentChoice(graph,parent,r){
  if(savedChoiceProgress(graph.data.binding,graph.data.root,r.previousJournalHash,r.proposalHash,r.journalHash))return false;
  saveOriginalChoice(graph,r,null,graph.rows.has(parent.journalHash)?null:parent);
  return true;
}
// Reconcile incomplete ledgers after a restart, including before the next graph publication.
export function registerOpeningReactionChoices(graph=originalGraph()){
  if(!graph||!fs.existsSync(folder))return 0;
  let added=0;
  for(const name of fs.readdirSync(folder).filter(n=>/^[a-f0-9]{64}\.json$/.test(n))){
    const placement=name.slice(0,64),view=openingReactionView(graph.data.root,placement);if(!view)continue;
    const owner=view.receipts.get(placement).applyingSeatKey;
    for(const m of view.data.menus){
      if(m.scope!=='reaction'||m.side===owner)continue;
      for(const o of m.options){
        const r=view.receipts.get(o.journal);
        if(queueOpponentChoice(graph,view.receipts.get(m.parent),r))added++;
      }
    }
  }
  return added;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
  const {values}=parseArgs({options:{placement:{type:'string',multiple:true},budget:{type:'string',default:'1'}}});
  assert(/^[1-9]\d*$/.test(values.budget));const budget=Number(values.budget);assert(Number.isSafeInteger(budget));
  if(values.placement)assert(values.placement.every(hex));
  const graph=originalGraph(),all=openingReactionStarts(graph),allowed=new Set(values.placement??all.map(c=>c.placement));
  for(const id of allowed)assert(all.some(c=>c.placement===id),'Expected a signed opening reaction trigger');
  fs.mkdirSync(folder,{recursive:true});
  const lock=new DatabaseSync(fileURLToPath(new URL('writer.sqlite',folder)));
  try{
    lock.exec('PRAGMA busy_timeout=2000; BEGIN IMMEDIATE');
    const rooms={};let n=0;
    for(const placement of allowed){
      if(n>=budget)break;
      if(fs.existsSync(file(placement))&&budgetCurrent(openingReactionView(graph.data.root,placement).data))continue;
      await exploreOpening(graph,placement,rooms);openingReactionView(graph.data.root,placement);n++;
    }
    registerOpeningReactionChoices(originalGraph());
  }finally{lock.close();}
}
