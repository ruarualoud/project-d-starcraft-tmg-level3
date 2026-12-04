import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {matchesStarcraftTmgParameterizedPreviewActionV1 as matches} from '../packages/client-domain/staged-ranged-preview-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),proof=JSON.parse(await fs.readFile(path.join(root,'docs/development/wave4/evidence/terran-charge-native.public.json'),'utf8')),
  row=proof.results.find(r=>r.id==='use'),directory=path.join(root,row.directoryRef),fixtures={},checks=[];
for(const file of(await fs.readdir(directory)).filter(f=>f.startsWith('operation-'))){const v=JSON.parse(await fs.readFile(path.join(directory,file),'utf8'));
  if(['resolve_impact','fight'].includes(v.domain?.actionType)&&v.preview?.core.action.actionType==='roll_melee_attack_hit_pool')fixtures[v.domain.actionType]??=v;}
function staged(a,edit){if(a.sourceAction){staged(a.sourceAction,edit);a.sourceActionHash=hash(a.sourceAction);}else edit(a);}
function editAttack(a,edit){staged(a,s=>{edit(s.attackAction,s);const p=s.attackAction.impactPlan||s.attackAction.meleePlan,k=s.attackAction.impactPlan?'impactPlanHash':'fightPlanHash';
  if(p){const b={...p};delete b[k];p[k]=hash(b);}s.attackActionHash=hash(s.attackAction);});}
function check(name,fn){fn();checks.push(name);}
for(const [type,v]of Object.entries(fixtures)){const a=v.preview.core.action,e=v.domain,p=v.preview.core.proposal.parameters;
  check(type+': exact signed Native stage accepted',()=>assert.equal(matches(a,e,p),true));
  check(type+': request row order normalized',()=>assert.equal(matches(a,e,{...p,allocations:[...p.allocations].reverse()}),true));
  for(const field of ['pieceId','sideKey','phase'])check(type+': different '+field+' rejected',()=>assert.equal(matches(a,{...e,[field]:'other'},p),false));
  check(type+': incomplete request rejected',()=>assert.equal(matches(a,e,{}),false));
  check(type+': malformed row rejected',()=>assert.equal(matches(a,e,{...p,allocations:[null]}),false));
  check(type+': changed selected allocation rejected',()=>{const q=structuredClone(p);q.allocations[0].dice++;assert.equal(matches(a,e,q),false);});
  check(type+': broken wrapper seal rejected',()=>{const b=structuredClone(a);b.sourceAction.pieceId='other';assert.equal(matches(b,e,p),false);});
  check(type+': forged executor rejected',()=>{const b=structuredClone(a);staged(b,s=>s.executorId='other');assert.equal(matches(b,e,p),false);});
  check(type+': resealed first target rejected',()=>{const b=structuredClone(a);staged(b,s=>s.targetId='other');assert.equal(matches(b,e,p),false);});
  check(type+': resealed attack actor rejected',()=>{const b=structuredClone(a);editAttack(b,x=>x.pieceId='other');assert.equal(matches(b,e,p),false);});
  if(type==='resolve_impact'){
    check(type+': pending witness mismatch rejected',()=>assert.equal(matches(a,{...e,constraints:{...e.constraints,pendingHash:'other'}},p),false));
    check(type+': resealed model allocation rejected',()=>{const b=structuredClone(a);editAttack(b,x=>x.modelAllocations[0].modelId='other');assert.equal(matches(b,e,p),false);});
    check(type+': resealed plan target rejected',()=>{const b=structuredClone(a);editAttack(b,x=>x.impactPlan.targets[0].targetUnitId='other');assert.equal(matches(b,e,p),false);});
    check(type+': resealed hit threshold rejected',()=>{const b=structuredClone(a);editAttack(b,x=>x.impactPlan.effectiveHitThreshold++);assert.equal(matches(b,e,p),false);});
  }else{
    let hitStage=a;
    while(hitStage.sourceAction)hitStage=hitStage.sourceAction;
    const source=hitStage.attackAction;
    const targetUnitIds=source.meleePlan.allocations.map(row=>row.targetUnitId);
    const declaration={actionType:'declare_melee_attack_before_target_reaction',executorId:'starcraft-tmg-melee-target-reaction-v1',
      pieceId:source.pieceId,sideKey:source.sideKey,phase:source.phase,weaponName:source.weaponName,
      targetId:targetUnitIds[0],targetUnitIds,sourceAction:source,sourceActionHash:hash(source)};
    check('fight: target reaction declaration accepted',()=>assert.equal(matches(declaration,e,p),true));
    check('fight: unrelated reaction target rejected',()=>assert.equal(matches({...declaration,targetId:'other'},e,p),false));
    check(type+': different weapon rejected',()=>assert.equal(matches(a,{...e,weaponName:'other'},p),false));
    check(type+': different profile rejected',()=>assert.equal(matches(a,{...e,profileKey:'other'},p),false));
    check(type+': different close ranks rejected',()=>assert.equal(matches(a,e,{...p,closeRanksMode:'move'}),false));
    check(type+': broken inner plan seal rejected',()=>{const b=structuredClone(a);editAttack(b,x=>x.meleePlan.fightChancePlan.fightChancePlanHash='other');assert.equal(matches(b,e,p),false);});
  }
}
assert.equal(Object.keys(fixtures).length,2);
await atomicWrite(path.join(root,'docs/development/wave4/evidence/terran-charge-staged-preview.public.json'),JSON.stringify({
  schema:'starcraft_tmg_wave4_staged_melee_preview_v1',status:'passed_component',checks,sourceRoomId:row.roomId,
  nativeRulesChanged:false,newSignedActions:0,modelCalls:0,trainingTruth:false},null,2)+'\n');
console.log(JSON.stringify({status:'passed_component',checks:checks.length}));
