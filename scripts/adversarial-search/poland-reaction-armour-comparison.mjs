import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {directory,writeJson} from './poland-budget-root.mjs';
import {originalGraph,graphReceipt} from './poland-original-graph-replay.mjs';
import {originalChoiceRequest} from './poland-original-choice-requests.mjs';
import {readOriginalMenu} from './poland-original-menu-proof.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {facesFromRecordedRoll} from './poland-finite-dice.mjs';
import {inspectOfficialArmourChoiceV1} from '../../packages/rule-atoms/official-armour-choice-kernel-v1.mjs';

const match=new URL('equipped-match/',directory),folder=new URL('reaction-replies/',match);
const read=file=>JSON.parse(fs.readFileSync(file));
const valid=id=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id);
function armourAfter(child,line){
  assert(valid(line));const file=new URL('original-score-lines/'+line+'/'+(child.postStateRevision+1)+'.json',match);
  if(!fs.existsSync(file))return null;
  const r=read(file).receipt,{refereeSignature,journalHash,audit,...body}=r;
  assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(r.previousJournalHash,child.journalHash);assert.equal(r.preStateHash,child.postStateHash);
  assert.equal(r.matchBindingHash,child.matchBindingHash);assert.equal(r.postStateRevision,child.postStateRevision+1);
  if(r.action.actionType!=='resolve_ranged_attack_defence_pool')return null;
  const e=r.events.find(e=>e.type==='ranged_armour_pool_rolled_pending_tough');assert(e);
  const d=e.armourFacts,spec=r.chanceReveal.spec,faces=r.chanceReveal.reveals.map(x=>x.outcome);
  assert.equal(spec.kind,'fixed_roll_sequence');assert.equal(spec.faces,6);assert.equal(spec.layout.armour,spec.count);
  assert.deepEqual(faces,[...d.armour.rolls,...d.armour.unusedPreallocatedRolls]);assert.equal(d.armour.rolls.length,d.armour.dice);
  function calculate(vector){
    return inspectOfficialArmourChoiceV1({rolls:vector.slice(0,d.armour.dice),threshold:d.armour.threshold,tough:d.tough});
  }
  const actual=calculate(faces);
  assert.equal(actual.originalSaves,d.armour.saves);assert.equal(actual.maximumConvertedDice,d.maximumConvertedDice);
  assert.deepEqual(actual.failedDieIndices,d.failedDieIndices);
  return {r,d,spec,faces,calculate,target:e.targetId};
}
export function compareReactionArmour(parent){
  assert(valid(parent));const file=new URL(parent+'.json',folder);
  if(!fs.existsSync(file))return null;
  const q=read(file),g=originalGraph(),menu=readOriginalMenu(parent);
  if(!menu||q.trigger!=='before_armour_roll'||q.reactions.length!==1||menu.actions.length!==2)return null;
  assert.equal(q.root,g.data.root);assert.equal(q.binding,g.data.binding);assert.equal(q.state,menu.menu.state);
  const request=q.reactions[0];if(request.status!=='verified')return null;
  const used=originalChoiceRequest(request.task);assert.equal(used.root,q.root);
  const link=g.parents.get(q.pass);if(!link)return null;
  const pass=graphReceipt(g,link),ability=used.receipt;
  assert.equal(pass.action.actionType,'pass_reaction_family_window');assert.equal(ability.action.actionType,'resolve_reaction_family_ability');
  for(const r of [pass,ability]){
    assert.equal(r.previousJournalHash,parent);assert.equal(r.preStateHash,q.state);assert.equal(r.legalSpaceHash,menu.menu.legalSpace);
    assert.equal(r.matchBindingHash,q.binding);assert.equal(r.applyingSeatKey,q.side);
  }
  assert.deepEqual([pass.proposalHash,ability.proposalHash].sort(),[...menu.actions].sort());
  const lookup=/^original-score-lines\/([a-f0-9]{64})\/[1-9]\d*\.json$/.exec(link.edge.ref);
  if(!lookup)return null;
  const a=armourAfter(pass,lookup[1]),b=armourAfter(ability,request.task);if(!a||!b)return null;
  assert.equal(a.d.attackPlanHash,b.d.attackPlanHash);assert.equal(a.target,b.target);assert.deepEqual(a.spec,b.spec);
  assert.equal(a.d.armour.dice,b.d.armour.dice);assert.equal(a.d.armour.threshold,b.d.armour.threshold);
  const total=a.spec.faces**a.spec.count;assert(Number.isSafeInteger(total)&&total<=1000000);
  const windows=[0,0],changes=new Map();
  for(let i=0;i<total;i++){
    const faces=facesFromRecordedRoll(a.spec,a.faces,i),left=a.calculate(faces),right=b.calculate(faces);
    assert.deepEqual(left.failedDieIndices,right.failedDieIndices);
    const before=left.maximumConvertedDice,after=right.maximumConvertedDice;
    if(before>0)windows[0]++;if(after>0)windows[1]++;
    const key=left.failedDieIndices.length+'/'+before+'/'+after;
    if(!changes.has(key))changes.set(key,{failed:left.failedDieIndices.length,passMax:before,abilityMax:after,weight:0});
    changes.get(key).weight++;
  }
  const bins=[...changes.values()].sort((x,y)=>x.failed-y.failed);
  assert.equal(bins.reduce((n,v)=>n+v.weight,0),total);
  const evidence={root:q.root,binding:q.binding,parent,state:q.state,hand:q.hand,target:a.target,ability:request.ability,side:q.side,
    baseAction:pass.proposalHash,abilityAction:ability.proposalHash,pass:pass.journalHash,played:ability.journalHash,
    rolls:[a.r.journalHash,b.r.journalHash],tough:[a.d.tough,b.d.tough],effectiveDice:a.d.armour.dice,threshold:a.d.armour.threshold,
    total,conversionOpportunity:windows,bins,trainingTruth:false};
  const dest=new URL(parent+'.comparison.json',folder);
  if(fs.existsSync(dest))assert.deepEqual(read(dest),evidence);
  else writeJson(dest,evidence,{flush:true});
  return evidence;
}
function resolvedToughChoices(d){
  const parent=d.rolls[1];assert(valid(parent));
  const file=new URL('tough-replies/'+parent+'.json',match);
  if(!fs.existsSync(file))return null;
  const group=read(file),proof=readOriginalMenu(parent);
  assert.equal(group.root,d.root);assert.equal(group.binding,d.binding);assert.equal(group.parent,parent);
  assert.equal(group.hand,d.hand+2);assert.equal(group.side,d.side);assert.equal(group.state,proof.menu.state);
  assert.deepEqual(group.rows.map(r=>r.action).sort(),[...proof.actions].sort());
  function signed(line,n){
    assert(valid(line));const r=read(new URL('original-score-lines/'+line+'/'+n+'.json',match)).receipt;
    const {journalHash,refereeSignature,audit,...body}=r;
    assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
    return r;
  }
  const recorded=group.rows.filter(r=>r.recorded);assert.equal(recorded.length,1);
  const roll=signed(recorded[0].choiceTask,group.hand-1);assert.equal(roll.journalHash,parent);
  assert.equal(roll.postStateHash,group.state);assert.equal(roll.matchBindingHash,d.binding);
  const faces=roll.chanceReveal.reveals.map(r=>r.outcome);
  const rows=group.rows.map(row=>{
    const choice=row.recorded?signed(row.choiceTask,group.hand):originalChoiceRequest(row.choiceTask).receipt;
    const end=row.recorded?signed(row.terminalTask,group.hand+1):originalChoiceRequest(row.terminalTask).receipt;
    assert.equal(choice.previousJournalHash,parent);assert.equal(choice.journalHash,row.choice);assert.equal(choice.proposalHash,row.action);
    assert.equal(choice.preStateHash,group.state);assert.equal(choice.matchBindingHash,d.binding);
    assert.equal(end.previousJournalHash,row.choice);assert.equal(end.journalHash,row.settlement);
    assert.equal(end.preStateHash,choice.postStateHash);assert.equal(end.matchBindingHash,d.binding);
    assert.equal(end.action.actionType,'resolve_ranged_attack_evade_pool');assert(!end.chanceReveal);
    const converted=choice.events.find(e=>e.type==='ranged_tough_choice_committed');
    assert.equal(converted.targetId,d.target);assert.deepEqual(converted.convertedFailedArmourDieIndices,row.converted);
    const effect=end.events.find(e=>e.type==='ranged_attack_roll_resolved_pending_defender_casualty'||e.type==='ranged_attack');
    assert.equal(effect.targetPieceId??effect.targetId,d.target);
    assert.equal(effect.stages?.damage?.totalDamage??effect.damage,row.damage);
    assert.equal(effect.casualtyCount??effect.casualtyModelIds?.length,row.casualties);
    return {converted:row.converted,damage:row.damage,casualties:row.casualties,job:row.terminalTask,receipt:end.journalHash};
  });
  return {faces,hand:group.hand,rows};
}
export function savedReactionArmour(root,parent){
  if(!valid(parent))return null;
  const f=new URL(parent+'.comparison.json',folder);if(!fs.existsSync(f))return null;
  const d=read(f);assert.equal(d.root,root);assert.equal(d.parent,parent);
  assert.equal(d.bins.reduce((n,v)=>n+v.weight,0),d.total);
  assert.deepEqual(d.conversionOpportunity,['passMax','abilityMax'].map(k=>d.bins.reduce((n,v)=>n+(v[k]>0?v.weight:0),0)));
  const settled=resolvedToughChoices(d);
  return settled?{...d,settled}:d;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');const d=compareReactionArmour(process.argv[2]);assert(d);
  console.log(JSON.stringify({hand:d.hand,total:d.total,windows:d.conversionOpportunity,bins:d.bins}));
}
