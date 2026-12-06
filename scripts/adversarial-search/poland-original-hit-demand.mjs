import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {createOfficialReactionWindowOpportunityBatchV1} from '../../packages/product-composition/official-reaction-family-adapter-v1.mjs';
import {resolveOfficialArmourRollActivationIdV1} from '../../packages/rule-atoms/official-armour-roll-ordinal-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {inflateRawSync} from 'node:zlib';
import {parseArgs} from 'node:util';
import {directory,writeJson} from './poland-budget-root.mjs';
import {originalGraph,indexedOriginalReceipt} from './poland-original-graph-replay.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {facesFromRecordedRoll} from './poland-finite-dice.mjs';
import {createOfficialSelectedRosterRangedWorkChanceResolverV1,inspectOfficialSelectedRosterArmourDemandV1,inspectOfficialSelectedRosterRangedActionContextV1} from '../../packages/product-composition/official-selected-roster-ranged-action-runtime-v1.mjs';

assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
const {values}=parseArgs({options:{line:{type:'string'},hand:{type:'string'},receipt:{type:'string'},defence:{type:'boolean'}}});
assert(/^[a-f0-9]{64}$/.test(values.line)&&/^[1-9]\d*$/.test(values.hand));
const hand=Number(values.hand),match=new URL('equipped-match/',directory);
const source=new URL('original-score-lines/'+values.line+'/'+hand+'.json',match);
const graph=originalGraph(),lineRoll=JSON.parse(fs.readFileSync(source)).receipt;
const prior=JSON.parse(fs.readFileSync(new URL((hand-1)+'.json',source))).receipt;
const p=graph.rows.get(prior.journalHash);
assert(p&&p.state===prior.postStateHash&&p.revision===hand-1&&prior.matchBindingHash===graph.data.binding);
if(values.receipt)assert(/^[a-f0-9]{64}$/.test(values.receipt));
const roll=values.receipt?indexedOriginalReceipt(graph.data.root,values.receipt):lineRoll;
assert(roll&&roll.previousJournalHash===p.journal&&roll.preStateHash===p.state&&roll.matchBindingHash===graph.data.binding);
const beforeFile=new URL((hand-1)+'.deflate',source);
assert(checkedEndingCheckpoint(prior,beforeFile));
const sourceState=JSON.parse(inflateRawSync(fs.readFileSync(beforeFile))).state;
assert.equal(roll.postStateRevision,hand);
assert.equal(roll.action.actionType,'roll_ranged_attack_hit_pool');
const binary=roll.journalHash===lineRoll.journalHash?new URL(hand+'.deflate',source):new URL('ending-tree/positions/'+roll.journalHash+'.deflate',match);
const check=checkedEndingCheckpoint(roll,binary);
assert(check);
const state=JSON.parse(inflateRawSync(fs.readFileSync(binary))).state;
const parent=state.pendingOfficialRangedPrecisionChoice;
assert(parent?.armourDemand&&parent.delegateKind==='ranged'&&['defence','reaction'].includes(parent.stage));
let action=roll.action;
while(action&&action.executorId!=='starcraft-tmg-ranged-precision-choice-v1')action=action.sourceAction;
assert.deepEqual(action?.attackAction,parent.attackAction);
assert.equal(parent.attackAction.rangedPlan.activePrecisionValue,0,'A Precision player choice must be expanded separately');
const ctx=inspectOfficialSelectedRosterRangedActionContextV1(sourceState,parent.attackAction);
assert.equal(ctx.mechanicalPlan.planHash,parent.armourDemand.attackPlanHash);
assert.equal(ctx.mechanicalPlan.planHash,parent.attackAction.rangedPlan.attackPlanHash);
assert.equal(Number(ctx.attackerAbilityModifiers.precision??0),0);
const spec=roll.chanceReveal.spec,actual=roll.chanceReveal.reveals.map(r=>r.outcome);
assert.deepEqual(actual,parent.prefixRolls);
assert.equal(spec.kind,'fixed_roll_sequence');assert.equal(spec.faces,6);
assert.equal(spec.count,ctx.mechanicalPlan.chance.layout.hit+ctx.mechanicalPlan.chance.layout.surge);
assert.deepEqual(spec.layout,{hit:ctx.mechanicalPlan.chance.layout.hit,armour:0,evade:0,surge:ctx.mechanicalPlan.chance.layout.surge});
const total=6**spec.count;assert(Number.isSafeInteger(total)&&total<=1000000,'Exceeds single census budget');
const demand=faces=>inspectOfficialSelectedRosterArmourDemandV1(ctx,{chanceReveals:faces,precisionConvertedFailedHitDieIndices:[]});
assert.deepEqual(demand(actual),parent.armourDemand);
const bins=new Map(),weights=Array(spec.layout.hit+1).fill(0);
for(let ordinal=0;ordinal<total;ordinal++){
  const faces=facesFromRecordedRoll(spec,actual,ordinal);
  const d=demand(faces);assert.equal(d.hits,d.armourDice+d.bypassedArmourHits);
  weights[d.armourDice]++;
  const key=d.hits+'/'+d.armourDice;
  if(!bins.has(key))bins.set(key,{hits:d.hits,armourDice:d.armourDice,bypass:d.bypassedArmourHits,weight:0,example:faces});
  bins.get(key).weight++;
}
assert.equal(weights.reduce((sum,n)=>sum+n,0),total);
const classes=[...bins.values()].sort((a,b)=>a.hits-b.hits||a.armourDice-b.armourDice);
const folder=new URL('hit-demand/',match);fs.mkdirSync(folder,{recursive:true});
const report={schema:'original-hit-armour-demand/v1',root:graph.data.root,binding:graph.data.binding,parent:roll.previousJournalHash,
  action:roll.proposalHash,receipt:roll.journalHash,state:roll.postStateHash,checkpoint:check.checkpoint,hand,
  attacker:parent.pieceId,target:parent.attackAction.targetId,plan:ctx.mechanicalPlan.planHash,spec,actual,actualDemand:parent.armourDemand,weights,total,classes,trainingTruth:false};
const file=new URL(roll.journalHash+'.json',folder);
if(fs.existsSync(file))assert.deepEqual(JSON.parse(fs.readFileSync(file)),report);
else writeJson(file,report,{flush:true});
console.log(JSON.stringify({hand,total,weights,classes:classes.length,receipt:roll.journalHash}));

// In this pinned component beginDefence opens a window if and only if the pool
// needs armour and the pre-roll reaction projection contains an ability.
const ruleFile=new URL('../../packages/product-composition/official-ranged-precision-choice-runtime-v1.mjs',import.meta.url);
const ruleHash=createHash('sha256').update(fs.readFileSync(ruleFile)).digest('hex');
if(ruleHash==='e2c0938c65dbfeff89a741b6647960544e375ece8ce2d617f9f1c487f4138537'&&
  parent.schema==='starcraft_tmg_ranged_armour_reaction_checkpoint_v1'&&!sourceState.pendingOfficialAttackTargetReaction?.nativeChoices){
  const attack=parent.attackAction;
  const input={triggerKind:'before_armour_roll',activeSideKey:attack.sideKey,phase:sourceState.phase,
    activationId:resolveOfficialArmourRollActivationIdV1(sourceState,attack.pieceId),
    sourceActionHash:hash(attack),resumeActionHash:hash(attack),context:{attackerPieceId:attack.pieceId,targetPieceId:attack.targetId,
      enemyReactionAllowed:attack.rangedPlan.reactionPolicy?.enemyDeclarationAllowed!==false}};
  const opp=createOfficialReactionWindowOpportunityBatchV1({state:sourceState,bundle:sourceState.officialReactionFamilySourceBundle}).projectWindow(input);
  const abilities=[...opp.activeLegal.parameterDomains,...opp.defenderLegal.parameterDomains]
    .filter(d=>d.actionType==='resolve_reaction_family_ability').map(d=>({side:d.sideKey,unit:d.pieceId??null,ability:d.abilityName??null,source:d.sourceInstanceId??null}));
  const opened=abilities.length>0&&parent.armourDemand.armourDice>0;
  assert.equal(opened,parent.stage==='reaction');
  if(opened){
    const window=state.pendingOfficialReactionWindow;
    assert.equal(window.triggerKind,input.triggerKind);assert.equal(window.sourceActionHash,input.sourceActionHash);
    assert.equal(window.triggerHash,parent.armourReactionTriggerHash);
  }
  const opens=abilities.length?total-weights[0]:0;
  const result={root:report.root,binding:report.binding,parent:report.parent,action:report.action,receipt:roll.journalHash,
    checkpoint:check.checkpoint,plan:report.plan,ruleHash,total,opens,skips:total-opens,observed:opened,abilities,trainingTruth:false};
  const dest=new URL(roll.journalHash+'.reaction.json',folder);
  if(fs.existsSync(dest))assert.deepEqual(JSON.parse(fs.readFileSync(dest)),result);
  else writeJson(dest,result,{flush:true});
  console.log(JSON.stringify({hand,opens,skips:total-opens,observed:opened,abilities}));
}

if(values.defence){
  assert.equal(roll.journalHash,lineRoll.journalHash);
  assert.equal(parent.stage,'defence');assert.equal(parent.armourDemand.armourDice,0);assert.equal(parent.toughValue,0);
  assert.equal(parent.evadeChance.count,0);assert(!parent.usesBeforeEvadeReaction);
  const readPart=n=>JSON.parse(fs.readFileSync(new URL(n+'.json',source))).receipt;
  const armour=readPart(hand+1),end=readPart(hand+2),event=end.events.find(e=>e.type==='ranged_attack_roll_resolved_pending_defender_casualty');
  assert(checkedEndingCheckpoint(armour,new URL((hand+1)+'.deflate',source)));
  assert(checkedEndingCheckpoint(end,new URL((hand+2)+'.deflate',source)));
  assert.equal(armour.previousJournalHash,roll.journalHash);assert.equal(armour.preStateHash,roll.postStateHash);
  assert.equal(end.previousJournalHash,armour.journalHash);assert.equal(end.preStateHash,armour.postStateHash);
  assert.equal(armour.action.actionType,'resolve_ranged_attack_defence_pool');
  assert.equal(end.action.actionType,'resolve_ranged_attack_evade_pool');assert(!end.chanceReveal&&event);
  const defenceSpec=armour.chanceReveal.spec,shown=armour.chanceReveal.reveals.map(v=>v.outcome);
  assert.equal(defenceSpec.kind,'fixed_roll_sequence');assert.equal(defenceSpec.faces,6);
  assert.deepEqual(defenceSpec.layout,{hit:0,surge:0,evade:0,armour:defenceSpec.count});
  const mass=defenceSpec.faces**defenceSpec.count;assert(Number.isSafeInteger(mass)&&mass<=1000000);
  const resolver=createOfficialSelectedRosterRangedWorkChanceResolverV1(sourceState,parent.attackAction,ctx);
  const groups=new Map();
  for(let i=0;i<mass;i++){
    const faces=facesFromRecordedRoll(defenceSpec,shown,i);
    const {resolution}=resolver.resolvePool({chanceReveals:[...actual,...faces],precisionConvertedFailedHitDieIndices:[],toughConvertedFailedArmourDieIndices:[]});
    const d=resolver.casualtyDomainForResolution(resolution),stages=resolution.stages;
    assert.equal(stages.armour.dice,0);assert.deepEqual(stages.armour.unusedPreallocatedRolls,faces);
    assert.equal(stages.evade.dice,0);assert.equal(stages.armour.maximumConvertedDice??0,0);
    assert(d.legalSelectionCount===d.legalSelections.length&&d.targetPieceId===parent.attackAction.targetId);
    if(i===0){
      assert.deepEqual(stages,event.stages);assert.equal(resolution.resolutionHash,event.attackResolutionHash);
      assert.equal(d.domainHash,event.casualtyDomainHash);assert.equal(d.casualtyCount,event.casualtyCount);
    }
    const material={damage:stages.damage.totalDamage,removedCount:d.casualtyCount,remainingMarker:d.postDamageMarker,
      legal:d.legalSelectionCount,removedSets:d.legalSelections.map(s=>s.casualtyModelIds).sort((a,b)=>a.join().localeCompare(b.join()))};
    const key=JSON.stringify(material);
    if(!groups.has(key))groups.set(key,{...material,weight:0,example:faces});
    groups.get(key).weight++;
  }
  const outcomes=[...groups.values()];assert.equal(outcomes.reduce((sum,g)=>sum+g.weight,0),mass);
  const summary={schema:'original-bypassed-armour-casualties/v1',root:graph.data.root,binding:graph.data.binding,
    parent:roll.journalHash,action:armour.proposalHash,receipt:armour.journalHash,hand:hand+1,
    settlement:end.journalHash,settlementAction:end.proposalHash,defender:event.defenderSideKey,target:event.targetPieceId,
    priorDamage:sourceState.pieces.find(p=>p.id===parent.attackAction.targetId).damageMarker??0,
    spec:defenceSpec,total:mass,outcomes,trainingTruth:false};
  const dest=new URL(armour.journalHash+'.casualties.json',folder);
  if(fs.existsSync(dest))assert.deepEqual(JSON.parse(fs.readFileSync(dest)),summary);
  else writeJson(dest,summary,{flush:true});
  console.log(JSON.stringify({hand:hand+1,target:summary.target,total:mass,outcomes}));
}
