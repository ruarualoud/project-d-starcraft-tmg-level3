import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {resolveRosterWorkflowNativeSelectionV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';

const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-native-step-e17-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes),copy=structuredClone;
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const id='product:after-teach:r23:subject-v1:investigation:method:baeffc3cd572df44';
const report={status:'running',checks:[],injectedReplies:0,paidProviderCalls:0,nativeCalls:0,productionWrites:0};
try{
  const source=copy(original.work.find(w=>w.id===id));
  const priorCall=source.operationState.calls.find(c=>c.replyRef==='25de947c72f9de2d3694eeb25661e7b83a751060e99031c1daf39e2e1feb2b58');
  const [priorRequest,priorReply,success]=await Promise.all([get(priorCall.requestRef),get(priorCall.replyRef),get('ff8142702fa61de4036870a6d88dec74bf2c37c8042785fefc75dc2e1f8c31fd')]);
  assert.deepEqual(projectRosterStrategyRepairOutputV1({request:priorRequest,output:priorReply.output}).errors,[],'old paid wire stays interpretable');
  // Isolated reconstruction of the exact pre-submission boundary, never D.
  source.status='needs_model_choice';source.resultRef='778b4c8b8a4175838931e9e97811ee026e3674f695c50f79b0d5217fcfad82e4';
  source.operationState.calls=source.operationState.calls.slice(0,1);source.operationState.turn=1;
  source.operationState.pending=null;source.operationState.correction=null;
  let state={...copy(original),work:[source],events:[]};const artifacts=new Map();
  const store={load:async()=>copy(state),save:async next=>{state=copy(next);},
    get:async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):get(ref),
    put:async value=>{const ref=hash(value);artifacts.set(ref,copy(value));return ref;}};
  const descriptor=original.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value.laboratory;
  let stop=false,captured,mapped;
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e17-explicit-normal-native-step',
    shouldStopReadQuery:()=>stop,onReply:()=>{stop=true;},laboratory:{labDescriptor:()=>copy(descriptor)},
    builderPort:{evaluateRosterCandidate(){report.nativeCalls++;assert.fail('No Native');}},
    createDraftContext(){assert.fail('No draft mutation');},deliberation:{deliberate:async request=>{
      captured=copy(request);report.observedStepVersion=request.promptNodes.find(n=>n.kind==='experiment_operation_command')?.nativeActionStepVersion??null;
      assert.equal(report.observedStepVersion,1,'Normal native steps still ask the model to write raw argument envelopes');
      assert.equal(validate(request.responseFormat.schema,priorReply.output).ok,false,'old malformed root envelope must not satisfy new wire');
      const output=copy(priorReply.output);output.publicReason='工程注入：仅验证普通来源选择接口，不算新模型策略。';
      for(const order of output.command.workOrders)for(const item of order.steps)
        item.kind=item.operation==='native_action'?'native_selection':'tool';
      const step=output.command.workOrders[0].steps[0];delete step.argumentsJson;delete step.bindings;
      step.nativeSelection={sourceEvidenceNumber:1420,fromStepId:null,kind:'finite',index:0,matchJson:null,parametersJson:null,outcomeJson:null};
      assert.equal(validate(request.responseFormat.schema,output).ok,true);
      mapped=projectRosterStrategyRepairOutputV1({request,output});assert.deepEqual(mapped.errors,[]);
      const mappedStep=mapped.output.workOrders[0].steps[0];
      assert.deepEqual(JSON.parse(mappedStep.argumentsJson),{selection:{sourceEvidenceNumber:1420,kind:'finite',index:0}});
      assert.deepEqual(mappedStep.bindings,[]);
      assert.deepEqual(mapped.output.workOrders[0].steps[1],priorReply.output.command.workOrders[0].steps[1]);
      const conflict=copy(output);conflict.command.workOrders[0].steps[0].nativeSelection.fromStepId='another-parent';
      assert(projectRosterStrategyRepairOutputV1({request,output:conflict}).errors.length);
      const domain=copy(output);domain.command.workOrders[0].steps[0].nativeSelection.kind='domain';
      assert(projectRosterStrategyRepairOutputV1({request,output:domain}).errors.length);
      report.injectedReplies++;
      return {output,receipt:{providerKind:'explicit_engineering_injection',paidProviderCall:false,contextHash:request.contextHash,
        roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:hash(output),
        outputContractRef:request.responseFormat.outputContractRef,usage:{inputUnits:0,outputUnits:0,totalUnits:0},trainingTruth:false}};
    }}});
  let run=await make();await run.advance({concurrency:1});assert(captured,JSON.stringify(state.work.map(w=>({id:w.id,failure:w.failure,operationState:w.operationState?.correction}))));
  assert.equal(report.observedStepVersion,1,'Normal native steps still expose only argumentsJson');
  const work=state.work.find(w=>w.id===id);assert.equal(work.status,'evidence_ready',JSON.stringify(work.failure??work.operationState.correction));
  const tool=state.work.find(w=>w.id===id+':order0:mission-start-transition');assert(tool);
  assert.deepEqual(tool.inputs.request.value.args,{selection:{sourceEvidenceNumber:1420,kind:'finite',index:0}});
  const ev=original.evidence[1419];const value=await get(ev.artifactRef);
  const resolved=resolveRosterWorkflowNativeSelectionV1(tool.inputs.request.value.args,{source:'evidence',status:'read',validity:'current',kind:'tool_receipt',pointer:'',evidenceId:ev.id,value});
  assert.equal(resolved.stateRef.stateHash,success.value.request.base.branchStateHash);
  assert.equal(resolved.seatKey,success.value.request.seatKey);
  assert.deepEqual(resolved.action,JSON.parse(success.value.request.argumentsJson));
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  report.checks.push('同产品新请求→注入选择→原编译器入队；与真实成功Native的父状态/席位/行动逐值相等，不重演');
  report.checks.push('旧付费请求保持；混合来源/缺domain参数拒绝；非Native步骤与原稿保持');
  run=await make();const cold=await run.inspect();
  assert.equal(cold.work.find(w=>w.id===id).resultRef,work.resultRef);
  assert.deepEqual(cold.work.find(w=>w.id===tool.id).inputs,tool.inputs);
  assert.equal(cold.draftRef,original.draftRef);
  report.checks.push('冷打开保留已编译选择和父级结果，0真实模型/Native/生产写');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,9)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
