import fs from 'node:fs';
import assert from 'node:assert/strict';
import {get,read,write,seal} from '../pass-payoff-regression/cases.mjs';
import {hashStarcraftTmgContract as hash} from '../../code/packages/authoritative-engine/referee-crypto-v1.mjs';
import {buildStarcraftTmgLivePromptArtifactV1 as build,buildStarcraftTmgSemanticCorrectionFeedbackV1 as feedback,reserveFieldRepairSource as sourceFor,projectStarcraftTmgSubmittedPlanningV1 as project,labRetainedEdit,labNormalize,labParts,labInput} from '../../code/packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {applyReserveFieldEdit} from '../../code/packages/online-agent-session/reserve-window-comparison-v1.mjs';
export {get,read,write,seal};
export function start(step) {
 const x=get(step),before=step===3?2:1,dir='s'+step,prior='../pass-payoff-regression/'+dir;
 const base=read(prior+'/prompt-'+before+'.json'), bad=read(prior+'/turn-'+before+'.response.json');
 assert.equal(base.receipt.stateHash,x.c.authority.stateHash);
 const verified=read('../pass-payoff-regression/final.json').find(c=>c.step===step);
 assert.equal(verified.stateHash,base.receipt.stateHash);assert.equal(hash(bad.output.providerTurn.toolCalls[0].arguments.actionSelection),hash(verified.decisions[before-1].selected));
 const original=x.choice;
 const choice={...original,reserveFieldRepair:null,attempts:{},attemptKeys:[],providerContinuationMessages:structuredClone(base.agentLoop.continuationMessages),
   warnings:[...base.nodes.find(n=>n.nodeId==='agent-stage').content.currentCorrections],semanticCorrectionFeedbackHistory:[],stageCorrectionRounds:0,queryReceipts:x.receipts};
 let currentPrompt=base;
 function evaluate(output) {
   const input=labInput(x.input,choice), parts=labParts(output),call=output.providerTurn.toolCalls[0];
   const edit=call.name==='correct_reserve_field'?parts.planning:labRetainedEdit(call.arguments,input.reserveFieldRepair);
   const raw=edit?applyReserveFieldEdit(edit,input.reserveFieldRepair):call.arguments;
   try{const mapped=project(parts.planning,input,{terminal:true});const checked=labNormalize(mapped,input,choice.queryReceipts);
    const pick=x.c.actionIndex.find(a=>a.id===checked.recommendedCandidateId);return {accepted:true,raw,plan:checked,action:pick.action.actionType,unit:pick.action.pieceId??null};}
   catch(error){return {accepted:false,error,raw};}
 }
 function correct(output) {
   const input=labInput(x.input,choice),result=evaluate(output);assert.ok(!result.accepted);
   const err=result.error,attemptKey='retained-'+hash(output);const attempt={attemptKey,stage:'planning',status:'completed',safeOutput:output};
   const source=sourceFor(input,choice,attempt,err);assert.ok(source,'unsupported correction '+err.code+' '+err.message);
   const correction=err.code+':'+err.message;const fb=feedback({stage:'planning',correction,issues:err.correctionIssues||[],history:choice.semanticCorrectionFeedbackHistory,typedPlanningSelection:true,providerInteractionMode:'native_tools'});
   choice.semanticCorrectionFeedbackHistory.push({stage:'planning',correction,issues:fb.current.issues});
   choice.warnings.push('SEMANTIC_CORRECTION_REQUIRED:'+correction);choice.providerContinuationMessages.push({role:'user',content:JSON.stringify(fb)});
   choice.attempts[attemptKey]=attempt;choice.attemptKeys.push(attemptKey);choice.reserveFieldRepair=source;choice.stageCorrectionRounds++;
   const active=labInput(x.input,choice);assert.equal(active.reserveFieldRepair.key,source.key);
   const stage=base.nodes.find(n=>n.nodeId==='agent-stage').content;
   const normal=build(x.m,active,choice,currentPrompt.receipt.round+1,choice.queryReceipts,'planning',true,stage.terminalSubmissionForced,stage.terminalForceReason).artifact;
   const p=structuredClone(currentPrompt);p.agentLoop=normal.agentLoop;p.responseContract=normal.responseContract;
   for(const id of ['agent-stage','reserve-entry-coverage','opening-deployment-comparison','live-decision-policy','user-message','retained-reserve-field']){
    const node=normal.nodes.find(n=>n.nodeId===id);if(!node)continue;const ix=p.nodes.findIndex(n=>n.nodeId===id);
    if(ix===-1)p.nodes.splice(p.nodes.findIndex(n=>n.nodeId==='turn-plan-state')+1,0,node);else p.nodes[ix]=node;
   }
   p.receipt.round++;p.receipt.nodeHashes=p.nodes.map(n=>n.nodeHash);p.receipt=seal(p.receipt,'receiptHash');Object.assign(p,seal(p,'promptArtifactHash'));
   assert.ok(p.agentLoop.tools.some(t=>t.function.name==='correct_reserve_field'));assert.ok(p.agentLoop.tools.some(t=>t.function.name==='submit_planning'));
   for(const node of base.nodes.filter(v=>['player-room-projection','turn-plan-state','strategy-skill-snapshot','same-match-memory','current-legal-space','current-action-index','current-spatial-observation','current-query-receipts'].includes(v.nodeId)))
    assert.deepEqual(node,p.nodes.find(n=>n.nodeId===node.nodeId));
   currentPrompt=p;return {p,source,error:err};
 }
 const init=correct(bad.output);
 return {x,choice,init,bad,before,base,dir,evaluate,correct,active:()=>labInput(x.input,choice)};
}
