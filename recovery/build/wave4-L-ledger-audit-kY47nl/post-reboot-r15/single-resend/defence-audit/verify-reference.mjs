import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {gunzipSync} from 'node:zlib';
const D=import.meta.dirname,R=path.dirname(D);const mod=f=>import(path.join(R,'runtime/packages',f));const box=async n=>JSON.parse(gunzipSync(await fs.readFile(path.resolve(R,n))));
const {projectStarcraftTmgStateForViewerV3:view}=await mod('room-runtime/in-memory-room-v1.mjs');const {isExactStarcraftTmgViewerStateShapeV3:roundtrip}=await mod('client-domain/viewer-projection-v3.mjs');
const {createStarcraftTmgSpatialActionQueryRuntimeV1:runtime,projectStarcraftTmgSpatialParameterDomainsV1:project}=await mod('online-agent-session/spatial-action-query-runtime-v1.mjs');const {buildStarcraftTmgLivePromptArtifactV1:prompt,resolveStarcraftTmgDeterministicSingletonActionV1:auto}=await mod('online-agent-session/live-flash-decision-port-v1.mjs');
const {resolveOfficialArmourChoiceV1:resolve}=await mod('rule-atoms/official-armour-choice-kernel-v1.mjs');
const env=await box('../branch-envelope.private.gz'),old=await box('../input.private.gz'),match=await box('state/pre-fourth-decision.private.json.gz');const choice=Object.values(match.decisions)[0],viewer=view(env.state,'player2');assert.ok(roundtrip(viewer));const rule=viewer.currentReactionCardRules.find(r=>r.definitionId==='card:forge/ground-armor-any@2');assert.ok(rule);assert.equal(rule.tough,1);
assert.equal(view(env.state,'player1').currentReactionCardRules,undefined);assert.equal(view(env.state,null).currentReactionCardRules,undefined);
const source={...old,roomProjection:{...old.roomProjection,state:viewer}};
const space=runtime({seatKey:'player2'}).actionSpace(source);
const domain=space.parameterDomains.find(d=>d.definitionId===rule.definitionId),effect=domain.effectContract;assert.equal(effect.sourceText,rule.sourceText);assert.equal(effect.dieChoice.minimumConverted,0);assert.equal(effect.dieChoice.maximumFailedDiceConvertible,1);assert.equal(space.parameterDomains.find(d=>d.actionType==='pass_reaction_family_window').effectContract,null);
assert.equal(old.spatialActionSpace.parameterDomains.find(d=>d.definitionId===rule.definitionId).effectContract,null);
for(const key of ['windowHash','sourceFeatureHash','routeHash','sourceInstanceId','sideKey','definitionId','effectKind','triggerKind']){
 const domains=project(old.legalSpace,[{...rule,[key]:'unrelated'}]);assert.equal(domains.find(d=>d.definitionId===rule.definitionId).effectContract,null,key);
}
const closed=await box('provider-fork/accepted.private.gz');assert.equal(view(closed.applied.envelope.state,'player2').currentReactionCardRules,undefined);
const input={...source,spatialActionSpace:space};
const idx=(p,id)=>p.artifact.nodes.find(n=>n.nodeId===id).content;
const planning=prompt(match,input,choice,1,[],'planning');const menu=idx(planning,'current-action-index');assert.ok(JSON.stringify(menu).includes(rule.sourceText));assert.ok(JSON.stringify(menu).includes('successful_armour_saves'));
const actionChoice={...choice,plannerResult:{...choice.plannerResult,recommendedCandidateId:domain.domainId}};
const act=prompt(match,input,actionChoice,4,choice.queryReceipts,'action',false,true,'query_safety_ceiling_reached');
assert.ok(JSON.stringify(idx(act,'planner-selected-action')).includes(rule.sourceText));
const passAct=prompt(match,input,choice,4,choice.queryReceipts,'action',false,true,'query_safety_ceiling_reached');assert.ok(!JSON.stringify(idx(passAct,'planner-selected-action')).includes(rule.sourceText));
const rolls=[2,2,3],threshold=4;const bad=resolve({rolls,threshold,tough:1,convertedFailedDieIndices:[]});const good=resolve({rolls,threshold,tough:1,convertedFailedDieIndices:[1]});assert.equal(bad.saves,0);assert.equal(good.saves,1);
assert.throws(()=>resolve({rolls,threshold,tough:1,convertedFailedDieIndices:[0,1]}));assert.throws(()=>resolve({rolls,threshold,tough:0,convertedFailedDieIndices:[1]}));
const optional={kind:'parameterized',id:'conversion',action:{actionType:'select_ranged_tough_dice',parameterSchema:{required:['convertedFailedArmourDieIndices'],convertedFailedArmourDieIndices:{type:'array',uniqueItems:true,maxItems:1,items:{enum:[0,1,2]}}}}};assert.equal(auto([optional]),null);
const report={scene:'L r15 / P2',verifiedSeatRule:rule,oldContract:null,projectedContract:effect,realPlannerMenuMatched:true,armourActionMenuMatched:true,passDoesNotClaimArmour:true,closedWindowSuppressed:true,foreignBindingsRejected:8,nonActingSeatAndPublicSuppressed:true,controlledSamePool:{rolls,threshold,tough:1,skip:bad.saves,convertOne:good.saves,twoRejected:true},paidRequests:0};
await fs.writeFile(path.join(D,'fix-verification.public.json'),JSON.stringify(report,null,2));console.log('actual planning/selected-action prompts, binding controls, and same-pool verification passed');

