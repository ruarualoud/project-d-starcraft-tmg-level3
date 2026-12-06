import fs from 'node:fs';
import assert from 'node:assert/strict';
import {first,loadFrame,c,read,hash} from '../fixture.mjs';
import {projectStarcraftTmgSubmittedPlanningV1 as project,normalizeTest} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/online-agent-session/live-flash-decision-port-v1.mjs';
const question=Number(process.argv[2]),level=process.argv[3];
const questionFile='stimuli-verified/turn-'+question+'.json';
const prompt=read(questionFile),{promptArtifactHash,...body}=prompt;assert.equal(hash(body),promptArtifactHash);
assert.deepEqual(read((process.argv.includes('--expanded')?'expanded-':'responses-')+level+'/turn-'+question+'.prompt.json'),prompt);
const reply=read((process.argv.includes('--expanded')?'expanded-':'responses-')+level+'/turn-'+question+'.response.json'),receipt=reply.usageReceipt;
if(!receipt){console.log(JSON.stringify({level,question,status:reply.reason??reply.safeReceipt?.code??'transport_failure'}));process.exit(1);}
const {receiptHash,...rb}=receipt;assert.equal(hash(rb),receiptHash);
assert.equal(receipt.sentReasoningEffort,level);assert.equal(receipt.reportedModel,'gpt-5.4-2026-03-05');assert.equal(receipt.physicalAttempts,1);
const prior=read('../model-contrast-gpt54/turn-2.response.json').output.providerTurn.toolCalls[0].arguments;
const {input,qr}=loadFrame(first);
const repair=prompt.nodes.find(n=>n.nodeId==='retained-reserve-field')?.content;
if(repair){
 const k=prompt.agentLoop.tools.find(t=>t.function.name==='correct_reserve_field').function.parameters.properties;
 input.reserveFieldRepair={key:k.reserveEditKey.enum[0],field:k.field.enum[0],fields:repair.fields,raw:prior};
}
const calls=reply.output.providerTurn.toolCalls;const call=calls[0];
const report={question,level,model:receipt.reportedModel,promptArtifactHash,stateHash:c.authority.stateHash,requestId:receipt.requestId,seconds:(Date.parse(receipt.finishedAt)-Date.parse(receipt.startedAt))/1000,usage:receipt.usage,tool:call.name};
if(calls.length===1 && ['correct_reserve_field','submit_planning'].includes(call.name)){
 try{
 const actual=normalizeTest(project(call.arguments,input,{terminal:true}),input,qr);
 const action=c.actionIndex.find(a=>a.id===actual.recommendedCandidateId);
 Object.assign(report,{accepted:true,action:action.action.actionType,unit:action.action.pieceId,ref:actual.reserveComparison?.nowRef,comparison:actual.reserveComparison,field:call.arguments.field,
 reason:call.arguments.reason??actual.reserveComparison?.choiceReason});
 }catch(err){Object.assign(report,{accepted:false,code:err.code,error:err.message,fields:err.reserveRepairFields??[err.reserveRepairField]});}
}
fs.writeFileSync((process.argv.includes('--expanded')?'expanded-':'responses-')+level+'/grade-'+question+'.json',JSON.stringify(report,null,2));
const {comparison,...summary}=report;console.log(summary);
