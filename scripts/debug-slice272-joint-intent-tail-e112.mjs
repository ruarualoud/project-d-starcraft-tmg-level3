import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {reconsiderRosterMethodContractV1} from '../packages/roster-strategist/roster-method-contract-reconsideration-v1.mjs';
const [dir,out,workId]=process.argv.slice(2),copy=structuredClone,memory=new Map();
const original=JSON.parse(await fs.readFile(dir+'/workflow.json','utf8')),before=hash(original);
let local=copy(original);const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={get,put:async v=>{const ref=hash(v);memory.set(ref,copy(v));return ref;},load:async()=>copy(local),save:async s=>{local=copy(s);}};
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,reusesPassedPrefix:'green.json first four checks; unchanged-contract rejection already passed before prior fixture failure'};
try{
 const owner=original.work.find(w=>w.id===workId),request=await get(owner.operationState.calls.at(-1).requestRef);
 const scope=request.promptNodes.find(n=>n.kind==='executable_tool_contract_scope');const old=await get(original.evidence.find(e=>e.id===scope.currentEvidenceId).artifactRef);
 const descriptor=createRosterWorkflowLaboratoryExecutorV1({laboratory:{...Object.fromEntries(old.operations.filter(o=>o.method).map(o=>[o.method,()=>assert.fail('no Native')])),labDescriptor:()=>copy(old.laboratory)},store}).descriptor();
 for(const mode of ['issued_child','wrong_result']){
  local=copy(original);
  if(mode==='issued_child')local.work.find(w=>w.experimentOwnerId===owner.id&&w.role==='roster_workflow_tool').attempt=1;
  // Injection precedes the real kernel load; never mutate an obsolete external copy.
  const workflow=await createRosterDecisionWorkflowV1({store,execute:async()=>assert.fail('no dispatch')});
  if(mode==='issued_child')assert.equal((await workflow.inspect()).work.find(w=>w.experimentOwnerId===owner.id&&w.role==='roster_workflow_tool').attempt,1);
  await assert.rejects(()=>reconsiderRosterMethodContractV1({workflow,store,descriptor,workId,
    expectedResultRef:mode==='wrong_result'?'wrong':owner.resultRef,operation:'bounded_joint_temporal',reason:'E112 remaining negative gate'}),
    e=>e.code==='ROSTER_METHOD_CONTRACT_RECONSIDERATION_INVALID',mode);
  report.checks.push(mode+' rejected before any dispatch');
 }
 assert.equal(hash(JSON.parse(await fs.readFile(dir+'/workflow.json','utf8'))),before);report.pass=true;
}catch(e){report.pass=false;report.error=e.message;process.exitCode=1;}
await fs.writeFile(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
