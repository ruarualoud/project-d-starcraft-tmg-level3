// Actual A local correction carried unrelated review/old read bodies. Exercise
// the same focus + author-command + Provider encoding seams, not a new prompt.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {focusRosterWorkflowCorrectionRequestV1 as focus} from '../packages/roster-strategist/roster-workflow-correction-context-v1.mjs';
import {prepareRosterAuthorCommandV1} from '../packages/roster-strategist/roster-workflow-author-command-v1.mjs';
import {rosterExactReadRowsV1} from '../packages/roster-strategist/roster-comparison-control-command-v1.mjs';
import {encodeRosterProviderInputV1} from '../packages/roster-strategist/roster-prompt-evidence-encoding-v1.mjs';
import {projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0';
const paid=JSON.parse(await fs.readFile(dir+'/artifacts/11451321b80bc4bb9ddd0555a2af97bb2011a5326c88891a1a244e4c7f3b5678.json','utf8'));
const base=structuredClone(paid),savedHash=hash(paid);
base.responseFormat=base.strategyRepairState.originalResponseFormat;
base.promptNodes=base.promptNodes.filter(n=>!['strategy_semantic_repair','local_correction_context'].includes(n.kind));
base.promptNodes.find(n=>n.kind==='local_contract_feedback').originalOutput=base.strategyRepairState.originalOutput;
delete base.strategyRepairState;
const baseHash=hash(base);
const source={id:'test:exact-author-context',evidenceNumber:1000,title:'Exact previous request',kind:'interpretation'};
const readNode=base.promptNodes.find(n=>n.kind==='exact_read_results'),readRows=rosterExactReadRowsV1(readNode);
const directory=paid.roleCommunication.evidenceNumbers;let archived;
const run=(request,previousDeliveredReads)=>focus({request,directory,previousDeliveredReads,
  publishContext:async value=>{archived=structuredClone(value);return source;}});
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
const pointer=(value,path)=>path.split('/').slice(1).reduce((v,k)=>v[k.replaceAll('~1','/').replaceAll('~0','~')],value);
try{
  const before=encodeRosterProviderInputV1(paid),result=await run(base,readRows),focused=result.request;
  const context=focused.promptNodes.find(n=>n.kind==='local_correction_context');
  assert.equal(context.version,2,'actual pending 2/13/19 must select the local correction projection');
  assert.deepEqual(context.questionNumbers,[2,13,19]);assert.equal(context.questionsRemoved,false);
  assert.equal(hash(archived),hash(base));
  const oldInputs=base.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
  const newInputs=focused.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
  for(const key of ['domain2','facts2','tools','currentToolCapabilities']){
    assert.equal(newInputs[key].source,'deferred_context',key+' must not remain another inline global task');
    assert.deepEqual(pointer(archived,newInputs[key].pointer),oldInputs[key]);
  }
  for(const key of ['draft','currentArmyAuthority','currentPlan_lossResourceBudget','currentPlan_deploymentConcept','requirements'])assert.deepEqual(newInputs[key],oldInputs[key]);
  for(const item of context.deferred)assert.notEqual(pointer(archived,item.pointer),undefined,'every omitted body remains exactly addressable');
  const next=prepareRosterAuthorCommandV1(focused),node=next.promptNodes.find(n=>n.kind==='strategy_semantic_repair');assert(next);
  assert.deepEqual(node.commandShape.requiredTopLevelFields,next.responseFormat.schema.required);
  assert.equal(node.commandShape.operationPath,'/decision/disposition');
  assert.deepEqual(node.questions.map(({questionNumber,...q})=>q),paid.promptNodes.find(n=>n.kind==='strategy_semantic_repair').questions.map(({questionNumber,...q})=>q));
  const currentReads=rosterExactReadRowsV1(focused.promptNodes.find(n=>n.kind==='exact_read_results'));
  for(const n of context.focusEvidenceNumbers){const old=readRows.filter(r=>r.evidenceNumber===n);for(const r of old)assert(currentReads.some(v=>hash(v)===hash(r)));}
  const unrelated=readRows.find(r=>!context.focusEvidenceNumbers.includes(r.evidenceNumber));assert(unrelated);
  const withNew=await run(base,readRows.filter(r=>!(r.evidenceId===unrelated.evidenceId&&r.pointer===unrelated.pointer)));
  assert(rosterExactReadRowsV1(withNew.request.promptNodes.find(n=>n.kind==='exact_read_results')).some(v=>hash(v)===hash(unrelated)),
    'a newly delivered requested body cannot be hidden as old background');
  const noScope=structuredClone(base);noScope.promptNodes.find(n=>n.kind==='local_contract_feedback').errors=[{code:'unscoped_unknown_error'}];
  assert.notEqual((await run(noScope,readRows)).request.promptNodes.find(n=>n.kind==='local_correction_context').version,2);
  const after=encodeRosterProviderInputV1(next);
  assert(after.afterCharacters<before.afterCharacters,'specific correction should actually send less input');
  assert.equal(hash(paid),savedHash);assert.equal(hash(base),baseHash);
  report.characters={before:before.afterCharacters,after:after.afterCharacters,reduction:1-after.afterCharacters/before.afterCharacters};
  const state=JSON.parse(await fs.readFile(dir+'/workflow.json','utf8')),work=state.work.find(w=>w.id==='review-resolution:r3:decision');
  const reply=JSON.parse(await fs.readFile(dir+'/artifacts/c54b504e79f60455fec7932df19b18b4ea12871a6f91b944f3c6dff6fe35f775.json','utf8'));
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work,reply,request:paid})?.feedbackVersion,'c12-local-author-focus-v2');
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work,reply,request:next}),null,'focused command cannot renew the source-fix grant');
  report.checks.push('real A pending scope; immutable complete archive and exact pointers','current army/Plan/ledger and required facts unchanged','fresh read delivered; unknown scope not trimmed','schema-owned root fields and explicit decision/disposition address; actual Provider encoding reduced');
  report.status='passed';
}catch(e){report.status='failed';report.error=e.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-local-author-focus-c12-');await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
