import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {directory} from './poland-budget-root.mjs';
import {signedHitPool,originalArmourCasualties} from './poland-hit-pool-evidence.mjs';
import {terminalClassIndex,classView} from './poland-terminal-classes.mjs';
import {terminalDecisionFrontier} from './poland-terminal-coverage.mjs';
import {formationKeys,originalChoiceKey} from './poland-original-choice-key.mjs';

const folder=new URL('equipped-match/',directory);
const file=new URL('original-action-graph.public.json',folder);
const read=url=>JSON.parse(fs.readFileSync(url));
let cached;
export function originalGraph(){
  const stat=fs.statSync(file,{throwIfNoEntry:false});if(!stat)return null;
  const version=[stat.ino,stat.mtimeMs,stat.size].join('/');
  if(cached?.version===version)return cached;
  const bytes=fs.readFileSync(file),data=JSON.parse(bytes),rows=new Map(data.coverage.map(p=>[p.journal,p])),parents=new Map();
  for(const p of rows.values())for(const a of p.actions)for(const edge of a.outcomes){
    assert(!parents.has(edge.child));parents.set(edge.child,{p,a,edge});
  }
  assert.equal(rows.get(data.root).state,data.rootState);assert.equal(rows.size,data.nodes);
  assert.equal(parents.size,data.edges);assert(!parents.has(data.root));
  cached={version,sha256:createHash('sha256').update(bytes).digest('hex'),data,rows,parents,receipts:new Map(),receiptBytes:0};return cached;
}
const auditFile=new URL('original-action-graph-audit.public.json',folder);
let cachedAudit;
export function hasOriginalValueAudit(graph){
  const stat=fs.statSync(auditFile,{throwIfNoEntry:false});
  if(!stat||!graph?.sha256)return false;
  const version=[stat.ino,stat.mtimeMs,stat.size].join('/');
  if(cachedAudit?.version!==version)cachedAudit={version,data:read(auditFile)};
  const audit=cachedAudit.data;
  return audit.graphSha256===graph.sha256&&audit.root===graph.data.root&&audit.binding===graph.data.binding&&
    audit.allPublishedNodeAndActionBoundsMatched===true&&audit.allBestActionLabelsMatched===true;
}
export function graphReceipt(graph,{p,a,edge}){
  const known=graph.receipts.get(edge.child);
  if(known)return known.receipt;
  const [file,section]=edge.ref.split('#');
  assert(/^(?:[a-z0-9.-]+\/)*[a-z0-9.-]+\.json$/.test(file)&&!file.includes('..'));
  const data=read(new URL(file,folder));
  let r=data.receipt??data;
  if(section){
    if(/^original-graph-requests\/[a-f0-9]{64}\.json$/.test(file)&&/^signed-parent-(0|[1-9]\d*)$/.test(section)){
      const parents=data.signedParents??(data.signedParent?[data.signedParent]:[]);
      r=parents[Number(section.slice('signed-parent-'.length))];
    }else if(file==='score-opening-comparison.public.json')r=data[section].receipts.find(x=>x.journalHash===edge.child);
    else if(file==='original-opening-replies.public.json')r=data.groups[section].receipts.find(x=>x.journalHash===edge.child);
    else if(file==='ending-orders.public.json'&&section==='receipts')r=data.receipts.find(x=>x.journalHash===edge.child);
    else if(file.startsWith('original-table-deployment/')&&file.endsWith('.replies.json')){
      assert(['finish','replies'].includes(section));r=section==='finish'?data.finish:data.group.receipts.find(x=>x.journalHash===edge.child);
    }else throw Error('Unknown original receipt source');
  }
  assert(r);const {journalHash,refereeSignature,audit,...body}=r;
  assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(journalHash,edge.child);assert.equal(r.matchBindingHash,graph.data.binding);
  assert.equal(r.previousJournalHash,p.journal);assert.equal(r.preStateHash,p.state);assert.equal(r.preStateRevision,p.revision);
  assert.equal(r.postStateHash,graph.rows.get(edge.child).state);assert.equal(r.postStateRevision,p.revision+1);
  assert.equal(hash(r.proposal),a.action);assert.equal(r.proposalHash,a.action);assert.equal(r.applyingSeatKey,p.side);
  const size=Buffer.byteLength(JSON.stringify(r));
  const limit=8*1024*1024;
  if(size<=limit){
    while(graph.receiptBytes+size>limit){
      const oldest=graph.receipts.keys().next().value;
      graph.receiptBytes-=graph.receipts.get(oldest).size;graph.receipts.delete(oldest);
    }
    graph.receipts.set(edge.child,{receipt:r,size});graph.receiptBytes+=size;
  }
  return r;
}
export function indexedOriginalReceipt(root,leaf){
  const graph=originalGraph();if(graph?.data.root!==root)return null;
  const link=graph.parents.get(leaf);return link?graphReceipt(graph,link):null;
}
export function indexedOriginalRound(root,leaf,round){
  const graph=originalGraph();assert.equal(graph.data.root,root);assert(graph.rows.has(leaf));
  const receipts=[];
  for(let id=leaf;id!==root;){
    const link=graph.parents.get(id),r=graphReceipt(graph,link);
    if(r.preGameClock.round!==round){assert(r.preGameClock.round<round);break;}
    receipts.push(r);id=link.p.journal;
  }
  return receipts.reverse();
}
export function indexedOriginalPath(root,leaf){
  const graph=originalGraph();
  if(!graph||root!==graph.data.root||!graph.parents.has(leaf))return null;
  const receipts=[],refs=[];
  for(let id=leaf;id!==root;){
    const link=graph.parents.get(id);assert(link);
    receipts.push(graphReceipt(graph,link));refs.push(link.edge.ref);id=link.p.journal;
    assert(receipts.length<=graph.rows.size);
  }
  return {receipts:receipts.reverse(),refs:refs.reverse(),req:{root,binding:graph.data.binding}};
}
// Keep only the most recently used coordinate menu; long replay lines can revisit the same parent.
const spaces=fileURLToPath(new URL('deployment-to-outcome/',directory));
let coordinateMenu;
function coordinateDomain(r){
  if(coordinateMenu?.parent!==r.previousJournalHash)coordinateMenu=savedDecisionSpace(spaces,r.previousJournalHash);
  if(!coordinateMenu)return null;
  const s=coordinateMenu.space;
  assert.equal(s.stateHash,r.preStateHash);assert.equal(s.matchBindingHash,r.matchBindingHash);
  assert.equal(s.legalSpaceHash,r.legalSpaceHash);assert.equal(s.sideKey,r.applyingSeatKey);
  const domain=s.parameterDomains.find(d=>d.domainId===r.proposal.domainId);
  assert(domain);if(domain.pieceId)assert.equal(domain.pieceId,r.action.pieceId);
  return domain;
}
export function describeOriginalAction(r){
  const params=r.proposal.parameters??{},point=params.path?.at(-1),coordinate=params.coordinate;
  const relocation=Boolean(point&&r.action.actionType==='resolve_relocation_ability');
  const domain=(coordinate||relocation)&&r.proposal.kind==='parameterized'?coordinateDomain(r):null;
  const paymentFor=domain?.constraints?.opensPaymentReactionBeforeSettlement?domain.abilityName:null;
  const lost=params.casualtySelectionHash?r.events.find(e=>e.type==='ranged_attack'&&Array.isArray(e.casualtyModelIds))?.casualtyModelIds:null;
  const window=paymentFor&&r.events.find(e=>e.type==='reaction_window_opened'&&e.triggerKind==='ability_cost_payment');
  const stim=r.events.find(e=>e.type==='stimpack_resolved'&&e.targetPieceId===r.action.pieceId);
  const exhaustedCards=coordinate||relocation||Array.isArray(params.paymentCardInstanceIds)?[...new Set(r.events.flatMap(e=>{
    if(e.type==='tactical_card_exhausted'||e.type==='ability_source_card_exhausted')return [e.cardInstanceId];
    return e.type==='ability_resource_paid'?e.exhaustedCardInstanceIds??[]:[];
  }))]:[];
  return {journal:r.journalHash,before:r.preStateHash,after:r.postStateHash,hash:r.proposalHash,side:r.applyingSeatKey,
    choiceKey:originalChoiceKey(hash(r.action),r.proposal),kind:r.action.actionType,unit:r.action.pieceId??null,
    ability:r.action.abilityName??domain?.abilityName??null,
    ...(relocation?{leader:params.leadingModelId,path:params.path.map(m=>[m.xMilliInches/1000,m.yMilliInches/1000]),sourceInstance:domain?.sourceInstanceId}:{}),
    ...(stim?{selfDamage:{unit:stim.targetPieceId,before:stim.damageMarkerBefore,after:stim.damageMarkerAfter}}:{}),...(lost?{removed:lost}:{}),...(Array.isArray(params.convertedFailedArmourDieIndices)?{convertedArmour:params.convertedFailedArmourDieIndices}:{}),...(exhaustedCards.length?{exhaustedCards}:{}),
    ...(paymentFor?{paymentFor}:{}),...(window?{paymentPriority:window.prioritySideKey}:{}),target:r.action.targetId??params.targetUnitId??params.targetId??null,payment:params.paymentCardInstanceIds,
    first:r.action.chosenFirstActorSideKey??params.firstActorSideKey,edgeSide:params.edgeSide,
    abilityPoint:coordinate?[coordinate.xMilliInches/1000,coordinate.yMilliInches/1000]:null,
    point:point?[point.xMilliInches/1000,point.yMilliInches/1000]:null,
    formation:params.placements?.map(m=>({model:m.modelId,x:m.xMilliInches/1000,y:m.yMilliInches/1000,rotation:m.rotationDegrees??0}))};
}
// Index witnessed terminal journals by the precise first proposal on their original path.
export function terminalFrontiersAfter(graph,parent,action){
  if(!graph.frontiersByChoice){
    const byChoice=new Map(),rootRevision=graph.rows.get(graph.data.root).revision;
    for(const r of terminalDecisionFrontier(graph.data).rows){
      const row={parent:r.parent,hand:r.hand,side:r.side,legal:r.legal,tried:r.tried,exact:r.exactActions,
        child:r.witnesses[0].child,step:r.hand-1-rootRevision};
      for(let link=graph.parents.get(r.parent);link;link=graph.parents.get(link.p.journal)){
        const key=link.p.journal+'/'+link.a.action;
        if(!byChoice.has(key))byChoice.set(key,[]);
        byChoice.get(key).push(row);
      }
    }
    graph.frontiersByChoice=byChoice;
  }
  return graph.frontiersByChoice.get(parent+'/'+action)??[];
}

export function reachedEndings(graph){
  if(graph.endingWitnesses)return graph.endingWitnesses;
  const result=new Map();
  for(const end of graph.data.endings){
    let cursor=end.journal,num=1n,den=1n,diceSteps=0,known=true;
    while(cursor!==graph.data.root){
      const {p,a,edge}=graph.parents.get(cursor);
      if(edge.outcome==='unknown'||!edge.weight)known=false;
      if(a.total>1||edge.outcome==='unknown')diceSteps++;
      if(known&&a.total!==edge.weight){
        num*=BigInt(edge.weight);den*=BigInt(a.total);
        let x=num,y=den;while(y){const rem=x%y;x=y;y=rem;}num/=x;den/=x;
      }
      const key=p.journal+'/'+a.action;
      let group=result.get(key);
      if(!group){group=new Map();result.set(key,group);}
      const prior=group.get(end.outcome),count=(prior?.count??0)+1;
      if(!prior||end.revision<prior.hand||end.revision===prior.hand&&end.journal<prior.journal){
        group.set(end.outcome,{outcome:end.outcome,count,hand:end.revision,journal:end.journal,scores:end.scores,
          steps:end.revision-p.revision,diceSteps,routeWeight:known?num+'/'+den:null});
      }else prior.count=count;
      cursor=p.journal;
    }
  }
  graph.endingWitnesses=result;return result;
}
function objectiveOpenings(graph,p){
  if(p.journal!==graph.data.root)return null;
  const file=new URL('autonomous-openings.public.json',folder),stat=fs.statSync(file,{throwIfNoEntry:false});
  if(!stat)return null;
  const version=[stat.ino,stat.mtimeMs,stat.size].join('/');
  if(graph.openingObjectives?.version===version)return graph.openingObjectives.rows;
  const packet=read(file),rows=new Map();
  if(packet.root===p.journal&&packet.binding===graph.data.binding){
    for(const candidate of packet.rows.filter(c=>c.objective&&c.checkpoint)){
      const {objective:o}=candidate,goal=o.goal;
      const placement=p.actions.find(a=>a.action===candidate.action&&a.outcomes.some(e=>e.child===candidate.receipt));
      const base=p.actions.find(a=>a.action===o.base&&a.outcomes.some(e=>e.child===o.baseReceipt));
      const end=graph.data.endings.find(e=>e.journal===goal.end),ref=graph.data.endings.find(e=>e.journal===goal.reference);
      if(!placement||!base||!end||!ref)continue;
      const parent=graph.rows.get(goal.parent),arrived=graph.rows.get(goal.move);
      if(!parent||!arrived||!graph.rows.has(goal.score))continue;
      const r=indexedOriginalReceipt(graph.data.root,o.baseReceipt),point=r.proposal.parameters.path.at(-1);
      const hint={marker:goal.marker,point:o.target,parent:goal.parent,move:goal.move,moveHand:arrived.revision,end:end.journal,
        reference:ref.journal,score:goal.score,scoreHand:graph.rows.get(goal.score).revision,referenceScores:ref.scores,scores:end.scores,
        baseAction:o.base,baseReceipt:o.baseReceipt,basePoint:[point.xMilliInches/1000,point.yMilliInches/1000],baseBounds:base.bounds,
        baseDistance:Math.sqrt(o.previousDistanceSquared)/1000,distance:Math.sqrt(o.distanceSquared)/1000};
      const list=rows.get(placement.action)??[];
      if(!list.some(h=>h.move===hint.move&&h.baseAction===hint.baseAction))list.push(hint);
      rows.set(placement.action,list);
    }
  }
  graph.openingObjectives={version,rows};return rows;
}
// Attach a downstream comparison only to choices on its actual signed prefix.
function finiteEndingComparisons(graph){
  if(graph.finiteEndingComparisons)return graph.finiteEndingComparisons;
  const index=new Map(),ends=new Map(graph.data.endings.map(e=>[e.journal,e]));
  const add=(journal,action,comparison)=>{
    const key=journal+'/'+action,list=index.get(key)??[];list.push(comparison);index.set(key,list);
  };
  for(const line of graph.data.finiteEndingRoutes??[]){
    const old=graph.parents.get(line.source.child),alt=graph.parents.get(line.child);
    const original=ends.get(line.source.journal),end=line.end?ends.get(line.end):null;
    assert(old&&alt&&original&&(!line.end||end));
    assert.equal(old.p.journal,line.parent);assert.equal(alt.p.journal,line.parent);
    assert.notEqual(old.a.action,alt.a.action);assert.equal(alt.a.action,line.action);assert.equal(original.outcome,line.source.outcome);
    const option=(link,terminal)=>({choice:describeOriginalAction(graphReceipt(graph,link)),bounds:link.a.bounds,bestFor:link.a.bestFor??[],
      end:terminal?{journal:terminal.journal,hand:terminal.revision,outcome:terminal.outcome,scores:terminal.scores}:null});
    const p=old.p,comparison={parent:p.journal,hand:p.revision+1,side:p.side,before:p.bounds,
      parentStep:p.revision-graph.rows.get(graph.data.root).revision,legal:p.declaredLegalActions.length,tried:p.actions.length,
      strongestKnown:p.actions.some(a=>a.bestFor?.includes(p.side)),
      source:option(old,original),alternative:option(alt,end),head:line.head};
    add(line.parent,old.a.action,comparison);add(line.parent,alt.a.action,comparison);
    for(let id=line.parent;graph.parents.has(id);){
      const edge=graph.parents.get(id);add(edge.p.journal,edge.a.action,comparison);id=edge.p.journal;
    }
  }
  graph.finiteEndingComparisons=index;return index;
}
export function forcedOpeningPath(graph,placement){
  let p=graph.rows.get(placement);
  const steps=[];
  while(p){
    const only=p.declaredLegalActions?.length===1?p.declaredLegalActions[0]:
      p.menu==='verified_singleton'?p.onlyAction:
      p.menu==='verified_finite'&&p.actions.length===1?p.actions[0].action:null;
    const a=only&&p.actions.find(row=>row.action===only);
    if(!a||p.actions.length!==1||a.missing!==0||a.outcomes.length!==1)break;
    const edge=a.outcomes[0];
    if(edge.outcome!=='forced'||edge.weight!==a.total||a.total!==1)break;
    const next=graph.rows.get(edge.child);
    assert(next&&next.revision===p.revision+1);
    assert.deepEqual(p.bounds,a.bounds);assert.deepEqual(next.bounds,p.bounds);
    steps.push({hand:next.revision,side:p.side,kind:a.kind,action:only,parent:p.journal,receipt:edge.child,
      menuEvidence:p.nativeMenuEvidence??p.menuEvidence??null,ref:edge.ref});
    p=next;
  }
  return steps.length?{steps,...openingMenuAt(p)}:null;
}
function openingMenuAt(p){
  return {through:p.journal,hand:p.revision+1,side:p.side,bounds:p.bounds,menu:p.menu,
    legal:p.menu==='terminal'?0:p.declaredLegalActions?.length??(p.menu==='verified_finite'?p.actions.length:null),
    tried:p.actions.length,...(p.openingMenu?{openingMenu:p.openingMenu,responses:p.actions.flatMap(a=>a.outcomes.map(edge=>({kind:a.kind,ability:a.ability??null,edgeSide:a.edgeSide??null,unit:a.unit,
      action:a.action,receipt:edge.child,outcome:edge.outcome,weight:edge.weight,bounds:a.bounds,coveredWeight:a.total-a.missing,totalWeight:a.total})))}:{})};
}
export function deepestOriginalDescendants(data){
  const heads=new Map();
  for(const p of [...data.coverage].sort((a,b)=>b.revision-a.revision)){
    let head={hand:p.revision,journal:p.journal,terminal:p.menu==='terminal'};
    for(const a of p.actions)for(const e of a.outcomes){
      if(e.weight<=0||e.outcome==='unknown')continue;
      const child=heads.get(e.child);assert(child);
      if(child.hand>head.hand||child.hand===head.hand&&child.journal<head.journal)head=child;
    }
    heads.set(p.journal,head);
  }
  return heads;
}
export function originalPositionChoices(graph,p){
  const classes=terminalClassIndex(graph.data);
  if(p.journal===graph.data.root)graph.deepestHeads??=deepestOriginalDescendants(graph.data);
  const choices=graph.data.forks.find(f=>f.journal===p.journal)?.choices??[],guided=objectiveOpenings(graph,p);
  return p.actions.map(a=>{
    const edge=a.outcomes[0],r=graphReceipt(graph,{p,a,edge});
    const choice=choices.find(c=>c.action===a.action),pool=signedHitPool(r,edge.ref);
    const endingComparisons=finiteEndingComparisons(graph).get(p.journal+'/'+a.action);
    const opening=p.journal===graph.data.root&&a.kind==='deploy',after=opening?graph.rows.get(edge.child):null;
    const path=opening?forcedOpeningPath(graph,edge.child):null;
    const opponentMenus=opening?graph.data.openingReplyMenus?.[a.action]?.map(menu=>({...menu,
      replies:menu.replies.map(reply=>({...reply,deepest:graph.deepestHeads.get(reply.receipt)}))})):null;
    const reaction=opening?r.events.find(e=>e.type==='reaction_window_opened'):null;
    const start=path?{forcedOpening:path}:after?.openingMenu?{openingDecision:{steps:[],...openingMenuAt(after)}}:{};
    return {...describeOriginalAction(r),...start,...(opening?{entryReaction:reaction?.triggerKind??null,formationKeys:formationKeys(r.proposal)}:{}),...(endingComparisons?{endingComparisons}:{}),...(p.journal===graph.data.root&&graph.data.openingFollowups?.[a.action]?{ownFollowup:graph.data.openingFollowups[a.action]}:{}),...(opponentMenus?{opponentMenus}:{}),...(guided?.has(a.action)?{deploymentGoals:guided.get(a.action)}:{}),...(pool?{hitPool:pool}:{}),...(r.action.actionType==='resolve_ranged_attack_defence_pool'?{armourCasualties:originalArmourCasualties(r)}:{}),...(a.sources?.length?{sources:a.sources}:{}),action:a.action,parent:p.journal,receipt:edge.child,
      depth:p.revision-graph.rows.get(graph.data.root).revision,interval:a.bounds.player1,protossInterval:a.bounds.player2,
      terminalClasses:classView(classes,classes.choices.get(p.journal)?.get(a.action)),
      reached:[...(reachedEndings(graph).get(p.journal+'/'+a.action)?.values()??[])],
      outcomes:a.outcomes.length,outcomeReceipts:a.outcomes.map(o=>({journal:o.child,outcome:o.outcome,weight:o.weight})),
      totalWeight:a.total,coveredWeight:a.total-a.missing,provedBestFor:a.bestFor??choice?.bestFor??
        (p.menu==='verified_singleton'||p.menu==='verified_finite'&&p.actions.length===1?['player1','player2']:[])};
  });
}
