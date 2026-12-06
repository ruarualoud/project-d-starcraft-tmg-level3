import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
const root="file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/",port=root+'online-agent-session/live-flash-decision-port-v1.mjs';
const hook=registerHooks({load(url,ctx,next){const v=next(url,ctx);return url===port?{...v,source:String(v.source)+'\nexport {shadeFinishAlternative, nativeAgentLoop, selectedActionResourceContract as inspectCost,bindAssetPlacementSelection as bindAsset,bindExactInstantiatedProposal as bindExact,actionSelectionContract as selectContract,actionSubmissionTool as submitTool};'}:v;}});
const {shadeFinishAlternative,nativeAgentLoop,inspectCost,bindAsset,bindExact,selectContract,submitTool,projectStarcraftTmgSubmittedActionV1:project}=await import(port);hook.deregister();
const {projectStarcraftTmgSpatialParameterDomainsV1:domains}=await import(root+'online-agent-session/spatial-action-query-runtime-v1.mjs');
const {decodeStarcraftTmgLiveDecisionRecordV1:decode}=await import(root+'online-agent-session/sqlite-live-decision-store-v1.mjs');
const read=p=>JSON.parse(readFileSync(p));const head=read('/Volumes/Lenovo/ProjectD-Codex/wave4-common-verified-runs/cost-reviewed-stage1-20261204-01/luna-stage1/r8-observer-media/r14.public.json'),old=read('/Volumes/Lenovo/ProjectD-Codex/wave4-common-verified-runs/cost-reviewed-stage1-20261204-01/luna-stage1/r6-turret-placement/decision-player2-r14.public.json');
const room='/Volumes/Lenovo/ProjectD-Codex/wave4-common-verified-runs/cost-reviewed-stage1-20261204-01/rooms/'+read('/Volumes/Lenovo/ProjectD-Codex/wave4-common-verified-runs/cost-reviewed-stage1-20261204-01/opening-r0.public.json').roomId+'/player2';
const db=new DatabaseSync(room+'/live-decisions.sqlite',{readOnly:true});const record=decode(db.prepare('select record_json from sc_live_decision_records').get().record_json);db.close();
const c=record.decisions[old.choiceKey];const menu=c.actionIndex.find(a=>a.id===old.candidate).action;
const prompt=read(room+'/'+old.modelCalls.at(-1).prompt+'.prompt.json');const ns=Object.fromEntries(prompt.nodes.map(n=>[n.nodeId,n.content]));const s=ns['player-room-projection'].state;
const domain=domains({parameterDomains:[menu]},s)[0];const space={parameterDomains:[domain],finiteActions:[]},input={spatialActionSpace:space,spatialObservation:ns['current-spatial-observation'],roomProjection:ns['player-room-projection'],scope:record.scope};
const id=domain.domainId;const cost=inspectCost(space,id);assert.equal(cost.costs[0]?.effectiveResourceCost,1,'visible PE cost');assert.equal(cost.costs[0].resourceType,'PE');
const cards=read('/Volumes/Lenovo/ProjectD-Codex/wave4-common-verified-runs/cost-reviewed-stage1-20261204-01/luna-stage1/r8-observer-media/r14-payment-card-names.public.json').cards;assert.deepEqual(cost.paymentCards.map(x=>[x.cardInstanceId,x.cardName]),cards.map(x=>[x.id,x.name]));
const measured=read('candidates.public.json');const raw=measured.result;assert.equal(measured.stateHash,c.authority.stateHash);assert.equal(raw.placementOptions.length,6);const o=raw.placementOptions[0];const receipts=[{queryKind:'legal_asset_placement_options',status:'exact',queryReceiptHash:'r14-isolated',result:raw}];const choice={...c,plannerResult:{...c.plannerResult,recommendedCandidateId:id}};
const contract=selectContract(input,choice,receipts);assert.deepEqual(contract.paymentCardInstanceIds,cards.map(x=>x.id));const tool=submitTool(input,choice,receipts);const field=tool.function.parameters.properties.selection.properties.paymentCardInstanceIds;assert.equal(field.minItems,1);assert.deepEqual(field.items.enum,cards.map(x=>x.id));
const request=payment=>({candidateId:id,selection:{kind:'asset',optionId:o.placementOptionId,paymentCardInstanceIds:payment,publicReason:'Same position with explicitly selected payment.'}});
const proposals=[];for(const card of cards){const mapped=project(request([card.id]),input,choice);assert.deepEqual(mapped.assetPlacementSelection.paymentCardInstanceIds,[card.id]);mapped.proposal={kind:'parameterized',domainId:id};
 const result=bindAsset(mapped,receipts,space);assert.deepEqual(result.proposal.parameters.paymentCardInstanceIds,[card.id]);assert.deepEqual(result.proposal.parameters.coordinate,o.coordinate);
 proposals.push(result.proposal.parameters);const stale={queryKind:'instantiate_parameterized_action',status:'exact',result:{domainId:id,proposalAccepted:true,canonicalParameters:{...o.canonicalParameters,paymentCardInstanceIds:[cards[0].id]}},queryReceiptHash:'old-other-card'};assert.deepEqual(bindExact(result,[...receipts,stale],choice.plannerResult).proposal,result.proposal)}
for(const opt of raw.placementOptions){
 for(const card of cards){
  const req=request([card.id]);req.selection.optionId=opt.placementOptionId;
  const p=project(req,input,choice);p.proposal={kind:'parameterized',domainId:id};
  const selected=bindAsset(p,receipts,space);assert.deepEqual(selected.proposal.parameters.coordinate,opt.coordinate);assert.deepEqual(selected.proposal.parameters.paymentCardInstanceIds,[card.id]);
 }
}
const bad=p=>bindAsset({proposal:{kind:'parameterized',domainId:id},assetPlacementSelection:{placementOptionId:o.placementOptionId,paymentCardInstanceIds:p,publicReason:'Counterexample.'}},receipts,space);
for(const pay of [undefined,[],['bogus'],[cards[0].id,cards[0].id]])assert.throws(()=>bad(pay));
const out={stateHash:head.hash,cost:cost.costs,cards:cost.paymentCards,selectionCardIds:field.items.enum,tests:6,negativeCases:4,proposals};writeFileSync('form-verified.public.json',JSON.stringify(out,null,2));console.log('six card selections preserved');

const original=record.decisions[read('/Volumes/Lenovo/ProjectD-Codex/wave4-common-verified-runs/cost-reviewed-stage1-20261204-01/luna-stage1/r14-shade-payment/stop-r14.public.json').pendingChoice];
const realSpace={...space,parameterDomains:original.actionIndex.filter(e=>e.kind==='parameterized').map(e=>e.action),finiteActions:original.actionIndex.filter(e=>e.kind==='finite').map(e=>({candidateId:e.id,action:e.action}))};
const actualInput={...input,spatialActionSpace:realSpace};
const finish=shadeFinishAlternative(original,actualInput,receipts);
assert(finish,JSON.stringify(original.actionIndex.map(a=>[a.action?.actionType,a.action?.pieceId,a.action?.assetPayment?.cards?.length])));
const tools=nativeAgentLoop(original,actualInput,receipts,'action').tools.map(t=>t.function.name);
assert(tools.includes('submit_decision')&&tools.includes('reconsider_shade_placement'));assert.equal(shadeFinishAlternative({...original,shadeReconsideration:{}},actualInput,receipts),null);
writeFileSync('measured-both-options.public.json',JSON.stringify({originalChoice:original.choiceKey,finish,tools,points:raw.placementOptions.length,actionFieldBindingsChecked:raw.placementOptions.length*cards.length,cards:field.items.enum},null,2));
