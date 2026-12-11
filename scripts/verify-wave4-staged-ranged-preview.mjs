import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {matchesStarcraftTmgParameterizedPreviewActionV1 as matches} from '../packages/client-domain/staged-ranged-preview-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const proof=JSON.parse(await fs.readFile(path.join(root,'docs/development/wave4/evidence/tal-darim-threshold.public.json'),'utf8'));
const row=proof.results.find(r=>r.id==='ranged-6'), directory=path.join(root,row.directoryRef);
let fixture, archivedEvidence=false;
if (process.argv[2]) {
  fixture = JSON.parse(await fs.readFile(process.argv[2], 'utf8'));
} else {
  const files = await fs.readdir(directory).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  for (const file of files.filter(name=>name.startsWith('operation-'))) {
    const value=JSON.parse(await fs.readFile(path.join(directory,file),'utf8'));
    if(value.domain?.actionType==='ranged_attack'&&value.preview.core.action.actionType==='roll_ranged_attack_hit_pool'){
      fixture=value; archivedEvidence=true; break;
    }
  }
  if (!fixture && files.length) throw Error('ARCHIVED_STAGED_RANGED_PREVIEW_MISSING');
}
function precisionContractFixture(){
  const actor={pieceId:'unit-A',sideKey:'player1',phase:'assault'};
  const targetUnitId='unit-B', weaponName='rifle', parameters={targetUnitId};
  const body={activePrecisionValue:1, targetUnitId, profileKey:'profile', domainId:'source-domain',
    attackPlanHash:hash('plan'), canonicalParameters:{targetUnitId,pointDefenseSourcePieceIds:[],pointDefenseRemovedDieIds:[]}};
  const attackAction={...actor,actionType:'ranged_attack',weaponName,targetId:targetUnitId,
    rangedPlan:{...body,rangedPlanHash:hash(body)}};
  const stage={...actor,actionType:'roll_ranged_attack_hit_pool',executorId:'starcraft-tmg-ranged-precision-choice-v1',
    precisionValue:1,weaponName,targetId:targetUnitId,attackPlanHash:body.attackPlanHash,attackAction,attackActionHash:hash(attackAction)};
  const action={...actor,actionType:stage.actionType,sourceAction:stage,sourceActionHash:hash(stage)};
  const domain={...actor,actionType:'ranged_attack',parameterKind:'official_selected_roster_ranged_target_v1',
    weaponName,profileKey:body.profileKey,sourceDomain:{domainId:body.domainId},constraints:{targetPlans:[{targetUnitId,attackPlanHash:body.attackPlanHash}]}};
  return {domain,preview:{core:{action,proposal:{parameters}}}};
}
fixture ??= precisionContractFixture();
const action=fixture.preview.core.action,entry=fixture.domain,parameters=fixture.preview.core.proposal.parameters,cases=[];
const check=(name,fn)=>{fn();cases.push(name);};
function staged(a,edit){if(a.sourceAction){staged(a.sourceAction,edit);a.sourceActionHash=hash(a.sourceAction);}else edit(a);}
check('Native precision hit-pool Preview matches its selected target/weapon/plan',()=>assert.equal(matches(action,entry,parameters),true));
check('existing direct action type remains accepted',()=>assert.equal(matches({actionType:'pass'},{actionType:'pass'},{}),true));
check('unregistered staged action name rejected',()=>assert.equal(matches({...action,actionType:'roll_arbitrary_pool'},entry,parameters),false));
check('changed source wrapper without matching seal rejected',()=>{const a=structuredClone(action);a.sourceAction.pieceId='other';assert.equal(matches(a,entry,parameters),false);});
check('changed selected target rejected',()=>assert.equal(matches(action,entry,{...parameters,targetUnitId:'other'}),false));
check('different weapon domain rejected',()=>assert.equal(matches(action,{...entry,weaponName:'Stomp'},parameters),false));
check('resealed forged parent target rejected',()=>{const a=structuredClone(action);staged(a,s=>{s.attackAction.targetId='other';s.attackActionHash=hash(s.attackAction);});assert.equal(matches(a,entry,parameters),false);});
check('resealed changed attack plan rejected',()=>{const a=structuredClone(action);staged(a,s=>{s.attackAction.rangedPlan.attackPlanHash=hash('other');s.attackActionHash=hash(s.attackAction);});assert.equal(matches(a,entry,parameters),false);});
check('zero Precision conflicts with a positive plan',()=>{const a=structuredClone(action);staged(a,s=>{s.precisionValue=0;});assert.equal(matches(a,entry,parameters),false);});
for(const [value,accepted] of [[0,true],[-1,false],[0.5,false]]){
  check('matching Precision '+value+' has the expected preview result',()=>{
    const candidate=structuredClone(action);
    staged(candidate,stage=>{
      stage.precisionValue=value;
      const plan=stage.attackAction.rangedPlan;
      plan.activePrecisionValue=value;
      const {rangedPlanHash,...body}=plan;
      plan.rangedPlanHash=hash(body);
      stage.attackActionHash=hash(stage.attackAction);
    });
    assert.equal(matches(candidate,entry,parameters),accepted);
  });
}
check('stale inner ranged plan rejected even when outer actions are sealed',()=>{
  const a=structuredClone(action);
  staged(a,s=>{s.attackAction.rangedPlan.rangedPlanHash=hash('stale');s.attackActionHash=hash(s.attackAction);});
  assert.equal(matches(a,entry,parameters),false);
});
check('staged shot cannot confirm a different submitted model selection',()=>{
  assert.equal(matches(action,entry,{...parameters,attackerModelIds:['unselected-model']}),false);
});
check('batch preview binds changed pool to the exact model selection and native domain',()=>{
  const domain=structuredClone(entry), chosen=structuredClone(action);
  const target=domain.constraints.targetPlans.find(t=>t.targetUnitId===parameters.targetUnitId);
  const model='model-chosen';
  target.eligibleAttackerModelIds=[model,'optional-model'];
  target.requiredAttackerModelIds=[model];
  let nativeDomain=domain;while(nativeDomain.sourceDomain)nativeDomain=nativeDomain.sourceDomain;
  nativeDomain.parameterSchema={...nativeDomain.parameterSchema,attackerModelIds:{type:'array'}};
  const differentPool=hash({model,target:target.targetUnitId});
  staged(chosen,s=>{
    const plan=s.attackAction.rangedPlan;
    plan.canonicalParameters={...plan.canonicalParameters,attackerModelIds:[model]};
    plan.activePrecisionValue=0;s.precisionValue=0;
    plan.attackPlanHash=differentPool;s.attackPlanHash=differentPool;
    const {rangedPlanHash,...body}=plan;plan.rangedPlanHash=hash(body);
    s.attackActionHash=hash(s.attackAction);
  });
  const selected={...parameters,attackerModelIds:[model]};
  assert.equal(matches(chosen,domain,selected),true);
  assert.equal(matches(chosen,domain,parameters),false);
  assert.equal(matches(chosen,domain,{...selected,attackerModelIds:['optional-model']}),false);
  const stale=structuredClone(domain);
  let leaf=stale;while(leaf.sourceDomain)leaf=leaf.sourceDomain;
  leaf.domainId='other-domain';
  assert.equal(matches(chosen,stale,selected),false);
  target.requiredAttackerModelIds.push('optional-model');
  assert.equal(matches(chosen,domain,selected),false);
});
let hitStage = action;
while (hitStage.sourceAction) hitStage = hitStage.sourceAction;
const source = hitStage.attackAction;
const declaration = {
  actionType: 'declare_ranged_attack_before_target_reaction',
  executorId: 'starcraft-tmg-attack-target-reaction-v1',
  pieceId: source.pieceId, sideKey: source.sideKey, phase: source.phase,
  weaponName: source.weaponName, targetId: source.targetId,
  sourceAction: source, sourceActionHash: hash(source),
};
check('Wave4 target reaction declaration matches the selected attack',()=>assert.equal(matches(declaration,entry,parameters),true));
const wrappedDeclaration={actionType:declaration.actionType,pieceId:declaration.pieceId,sideKey:declaration.sideKey,
  phase:declaration.phase,executorId:'starcraft-tmg-characteristic-status-component-v2',sourceRuntimeKind:'target_reaction',
  sourceAction:declaration,sourceActionHash:hash(declaration)};
check('Wave4 characteristic wrapper matches the selected attack',()=>assert.equal(matches(wrappedDeclaration,entry,parameters),true));
check('changed characteristic wrapper seal rejected',()=>assert.equal(matches({...wrappedDeclaration,sourceActionHash:'wrong'},entry,parameters),false));
check('target reaction declaration rejects a changed weapon',()=>assert.equal(matches({...declaration,weaponName:'Other'},entry,parameters),false));
check('target reaction declaration rejects changed batch selection',()=>assert.equal(matches(declaration,entry,{...parameters,attackerModelIds:['different-model']}),false));
const pointAttack = structuredClone(source);
const {rangedPlanHash: previousPlanHash, ...pointPlan} = pointAttack.rangedPlan;
pointPlan.attackPoolRemoval = {...pointPlan.attackPoolRemoval, pointDefenseAvailableSourcePieceIds:['drone']};
pointAttack.rangedPlan = {...pointPlan, rangedPlanHash:hash(pointPlan)};
const pointAction = {...declaration, executorId:'starcraft-tmg-point-defense-choice-v1',
  actionType:'declare_ranged_attack_before_point_defense', delegateKind:'ranged',
  declarationParameters:pointPlan.canonicalParameters, sourceAction:pointAttack, sourceActionHash:hash(pointAttack)};
const pointEntry = structuredClone(entry);
pointEntry.constraints.targetPlans.find(plan=>plan.targetUnitId===parameters.targetUnitId).pointDefenseChoice={availableSourcePieceIds:['drone']};
check('point defense opens for the offered defender source',()=>assert.equal(matches(pointAction,pointEntry,parameters),true));
check('point defense rejects a source missing from the offer',()=>assert.equal(matches(pointAction,
  {...pointEntry,constraints:{targetPlans:[{targetUnitId:parameters.targetUnitId,attackPlanHash:pointPlan.attackPlanHash}]}},parameters),false));
check('attacker cannot select defender dice during declaration',()=>assert.equal(matches(pointAction,pointEntry,
  {...parameters,pointDefenseRemovedDieIds:['die'] }),false));
if (archivedEvidence) await atomicWrite(path.join(root,'docs/development/wave4/evidence/tal-darim-staged-preview.public.json'),JSON.stringify({
  schema:'starcraft_tmg_wave4_staged_ranged_preview_v1',status:'passed_component',cases,sourceRoomId:row.roomId,
  nativeRulesChanged:false,newSignedActions:0,modelCalls:0,trainingTruth:false},null,2)+'\n');
console.log(JSON.stringify({ok:true,roots:['C02'],checks:cases,status:'passed_component',cases:cases.length,input:archivedEvidence?'archived operation':process.argv[2]?'supplied fixture':'contract fixture'}));
