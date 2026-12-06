import assert from 'node:assert/strict';
import {read,hash} from '../../fixture.mjs';
export const base=read(new URL('../confirmed-xhigh/turn-13.prompt.json',import.meta.url));
const node=(a,id)=>a.nodes.find(n=>n.nodeId===id).content;
export const choices=node(base,'current-movement-choices').choices;
export const refMap=new Map(choices.map(c=>[c.ref,c]));
const original=base.agentLoop.tools.find(t=>t.function.name==='submit_planning').function;
export const properties=original.parameters.properties;
const refs=properties.actionSelection.properties.ref;
assert.deepEqual(new Set(refs.enum),new Set(refMap.keys()));
const object=properties=>({type:'object',properties,additionalProperties:false,required:Object.keys(properties)});
const words=description=>({type:'string',description});
const optional=schema=>({anyOf:[schema,{type:'null'}]});
const tool=(name,description,parameters)=>({type:'function',function:{name,description,parameters,strict:true}});
const selectFields={selectedRef:{...refs,description:'Choose a legal ref from current-movement-choices. A measured placement, a parameterized action and a legal Pass are all available.'},alternativeRef:{...refs,description:'Strongest competing choice you considered. Use a different current ref.'},tradeoff:words('Compare the two specific actions using the frozen evidence and plan; identify what advantage justifies your choice and its main cost or uncertainty.')};
const selectTool=tool('choose_current_action','Record your own provisional preference for this board decision. This does not commit an action. The plan can change if evidence warrants it.',object(selectFields));
function reseal(a,key){delete a[key];a[key]=hash(a);return a;}
function makePrompt({step,terminal,description,requirements,continuation,prior=base}){
 const a=structuredClone(prior);
 const p=node(a,'live-decision-policy');
 p.task=description;p.output.terminalTool=terminal.function.name;p.requirements=step===0?requirements:[...node(base,"live-decision-policy").requirements,...requirements];
 node(a,'user-message').text=description+' Call any available read tool for missing material evidence. When ready call '+terminal.function.name+'.';
 a.agentLoop.tools=[...prior.agentLoop.tools.filter(t=>!['submit_planning','choose_current_action','complete_current_plan'].includes(t.function.name)),terminal];
 if(continuation)a.agentLoop.continuationMessages.push(...continuation);
 a.nodes.forEach(n=>reseal(n,'nodeHash'));a.receipt.round+=step;
 a.receipt.nodeHashes=a.nodes.map(n=>n.nodeHash);reseal(a.receipt,'receiptHash');return reseal(a,'promptArtifactHash');
}
export function selectPrompt(prior=base){return makePrompt({step:0,prior,terminal:selectTool,description:'First of two parts for this frozen planning decision. Choose an action, its strongest alternative, and the tradeoff. This choice can be amended in part two. The remaining plan fields are collected later.',requirements:['Consider the full legal menu and sampled placements, the current Plan, frozen skills, public evidence, and the cost of waiting.','Use current-movement-choices refs. Keep measured facts, conditional outcomes, and unknowns distinct.']});}
export function checkSelection(s){assert(refMap.has(s.selectedRef)&&refMap.has(s.alternativeRef));assert.notEqual(s.selectedRef,s.alternativeRef);assert.ok(typeof s.tradeoff==='string'&&s.tradeoff.trim());return s;}
export function messages(call,content){return [{role:'assistant',content:null,tool_calls:[{type:'function',id:call.callId,function:{name:call.name,arguments:JSON.stringify(call.arguments)}}]},{role:'tool',name:call.name,tool_call_id:call.callId,content:JSON.stringify(content)}];}
const reserve=properties.reserveComparison.anyOf.find(x=>x.properties);
const {choiceReason,...reserveFields}=reserve.properties;
const planKeys=Object.keys(properties.plan.properties);
const follow=properties.lifecycleAssessment.properties;
const fields=keys=>Object.fromEntries(keys.map(k=>[k,properties[k]]));
const searchObject=(prefix,selector)=>object(Object.fromEntries(Object.entries(properties).filter(([name])=>name.startsWith(prefix)&&name!==selector)));
const finishFields={
 reviseSelection:{...optional(object(selectFields)),description:'Null retains your provisional choice. To change it, provide the newly preferred action, alternative and new tradeoff.'},
 reserveEvidence:{...optional(object(reserveFields)),description:'For deployment or Pass compare both branches, units, supply costs and actual entrances using the same measured rows. nowRef is the measured deployment being compared. For another type of action this can be null. The host carries forward your tradeoff.'},
 currentGoal:properties.plan.properties.currentGoal,
 strategicDelta:{...optional(properties.plan),description:'Null retains the standing strategic plan. If you are revising strategy or appending future action plans, supply the original field-delta structure. The separate currentGoal is authoritative for this step.'},
 ...fields(['assessment','informationNeeds','candidateComparisons','publicPlanSummary']),
 followUp:object({plannedFollowUpActions:follow.plannedFollowUpActions,successorEvidenceRef:follow.successorEvidenceRef,opportunityCostSummary:follow.opportunityCostSummary}),
 formationIntent:optional(searchObject('formation','formationSearchRequested')),
 assetIntent:optional(searchObject('asset','assetPlacementSearchRequested'))
};
finishFields.formationIntent.description='Null keeps an already measured formation, or requests no formation. For a new formation search supply the actual requested parameters.';
finishFields.assetIntent.description='Null unless requesting a new asset placement search.';
export function finishPrompt(prior,call) {
 checkSelection(call.arguments);
 const ack={accepted:true,provisional:call.arguments,stateHash:base.receipt.stateHash,mayRevise:true,roomWrites:0};
 return makePrompt({step:1,prior,terminal:tool('complete_current_plan','Finalize the plan and evidence. The submitted preference can be kept or reconsidered.',object(finishFields)),continuation:messages(call,ack),description:'Second part of the same planning decision. Use the provisional selection in the tool history or revise it explicitly. Supply the remaining strategic judgments. The host binds the movement phase, each placement measurement and unit cost, and the real consequences of passing to the frozen authority.',requirements:['Every exact placement reference in reserveEvidence identifies both the unit and its entrance. Compare multiple legal units and costs and both actual entry lanes. Derive the comparative position from the measured endpoint, and consider Pass as a real alternative.','Passing closes ordinary movement this round. Give a concrete, evidence-supported benefit if choosing to wait. When deploying, only claim a later action as guaranteed if the successor evidence proves it.','Give a current intention and compact public reasons. Use null strategicDelta to keep the prior strategy. Do not rewrite unchanged fields. No action is executed here.']});
}
export function assemble(s,details){
 const final=checkSelection(details.reviseSelection??s),selected=refMap.get(final.selectedRef);
 const life=node(base,'round-phase-lifecycle'),pass=selected.action==='pass';
 assert.equal(life.currentPhase,'movement');
 const inactiveFormation={formationPreferredX:0,formationPreferredY:0,formationMaximumOptions:1,formationTacticalPurpose:'',formationObjectives:[]};
 const inactiveAsset={assetPreferredX:0,assetPreferredY:0,assetMaximumOptions:1,assetTacticalPurpose:''};
 const raw={actionSelection:{ref:final.selectedRef},reserveComparison:details.reserveEvidence?{...details.reserveEvidence,choiceReason:final.tradeoff}:null,
 currentGoalSource:'plan.currentGoal',selectedChargeTargetUnitId:'',planUpdateMode:'field_delta_v1',
 plan:{...(details.strategicDelta??Object.fromEntries(planKeys.map(k=>[k,null]))),currentGoal:details.currentGoal},
 assessment:details.assessment,informationNeeds:details.informationNeeds,candidateComparisons:details.candidateComparisons,
 formationSearchRequested:!!details.formationIntent,...(details.formationIntent??inactiveFormation),
 assetPlacementSearchRequested:!!details.assetIntent,...(details.assetIntent??inactiveAsset),
 lifecycleAssessment:{...details.followUp,currentPhase:life.currentPhase,acknowledgesForfeitedCurrentActions:pass,forfeitedCurrentActionTypes:pass?life.currentNonPassActionTypes:[]},
 publicPlanSummary:details.publicPlanSummary};
 assert.deepEqual(new Set(Object.keys(raw)),new Set(original.parameters.required));return raw;
}
export function afterRead(prior,call,result,visible=result) {
 assert.equal(call.name,'query_spatial_rules');assert.equal(result.queryKind,call.arguments.queryKind);
 assert.equal(result.authority.stateHash,prior.receipt.stateHash);const {queryReceiptHash,...body}=result;assert.equal(hash(body),queryReceiptHash);
 const a=structuredClone(prior);assert.equal(visible.queryReceiptHash,result.queryReceiptHash);assert.equal(visible.status,result.status);
 const transcript=messages(call,visible);a.agentLoop.continuationMessages.push(...transcript);
 if(!a.receipt.queryReceiptHashes.includes(queryReceiptHash))a.receipt.queryReceiptHashes.push(queryReceiptHash);
 a.receipt.round+=1;reseal(a.receipt,'receiptHash');return reseal(a,'promptArtifactHash');
}
export function matchedSelect(prior){
 const a=selectPrompt(prior);
 const policy=node(a,'live-decision-policy');
 policy.requirements=[...node(prior,'live-decision-policy').requirements,...policy.requirements,'The original strategic and query guidance applies. Output fields for the rest of the planning form are deferred to the second tool.'];
 a.nodes.forEach(n=>reseal(n,'nodeHash'));a.receipt.nodeHashes=a.nodes.map(n=>n.nodeHash);reseal(a.receipt,'receiptHash');return reseal(a,'promptArtifactHash');
}
