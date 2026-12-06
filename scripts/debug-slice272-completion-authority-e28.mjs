import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {rosterWorkflowChoiceContractV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
import {projectRosterDelegatedToolPresentationV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-completion-authority-e28-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes);
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const prefix='product:after-teach:r23:subject-v1:investigation:method:baeffc3cd572df44:strategy-frontier:investigation:method:d343f8964c2cf433:strategy-frontier:investigation:strategy-frontier:investigation:order-repair0:strategy-frontier:investigation:source-revision';
const toolId=prefix+':order0:deploy-marine-1:input-repair:order0:solve-deploy-formation',id=toolId+':input-repair';
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const remainingOnly=process.argv.includes('--remaining-only');
const deliveryOnly=process.argv.includes('--delivery-only');
try{
  const contract=rosterWorkflowChoiceContractV1({state:original,workId:id});
  if(!deliveryOnly){
  if(!remainingOnly)assert.deepEqual(contract.completionOperation,{operation:'spatial',queryKind:'space.solve_formation'},
    'Actual pending query is missing from the completion authority contract');
  const source=(await get('b1569d02f88aea67b0309fa761103e166da0dfcf1f6fa903610a7931b26f6036')).value.workOrders[0];
  const compile=order=>compileRosterWorkflowExperimentV1({order,scope:original.scope,namespace:'e28',choiceContract:contract,evidenceDirectory:original.evidence});
  if(!remainingOnly)assert.equal(compile(source).length,1);
  const prerequisite={...copy(source.steps[0]),stepId:'prepare',argumentsJson:JSON.stringify({queryKind:'space.solve_static_formation',
    argumentsJson:JSON.stringify({unitId:'player1-marine-1',anchors:[{xInches:1,yInches:1}]})})};
  assert.equal(compile({...source,steps:[prerequisite,...source.steps]}).length,2,'A prerequisite must not consume completion');
  const unrelated={...copy(source.steps[0]),argumentsJson:JSON.stringify({queryKind:'fire_zone_exchange',argumentsJson:'{}'})};
  assert.throws(()=>compile({...source,steps:[unrelated]}),e=>e.code==='ROSTER_WORKFLOW_CHOICE_SCOPE_EXCEEDED');
  assert.throws(()=>compile({...source,steps:[...source.steps,prerequisite]}),e=>e.code==='ROSTER_WORKFLOW_CHOICE_SCOPE_EXCEEDED');
  report.checks.push('原查询与前置→原查询可编译；无关查询与完成后追加仍拒绝，非Native合法性证明');
  const realRequest=await get('765cefc67316a3cfa593b5c560dc96a47c03e6b027215256f7e0232c5e32dff2');
  const menu=projectRosterDelegatedToolPresentationV1(realRequest.promptNodes[0].inputs.tools.value,contract);
  assert.deepEqual(menu.delegation.completionOperation,contract.completionOperation);
  assert(menu.delegation.preliminarySpatialQueryKinds.includes('space.solve_static_formation'));
  }else report.checks.push('编译/原合同门已过，本次只核产品能力菜单实际送达');
  // Isolate the affected repair→request edge from historical Native hydration.
  // The original failure, task inputs, scope, draft and evidence remain exact.
  let state=copy(original),captured;const repair=copy(original.work.find(w=>w.id===id)),tool=copy(original.work.find(w=>w.id===toolId));
  for(const key of ['branchReturnRef','branchReturnReportRef','resolvedByWorkId'])delete tool[key];
  repair.status='ready';repair.resultRef=null;
  for(const key of ['operationState','inputRef','branchReturnRef','failure','dispatchKey'])delete repair[key];
  state.work=[tool,repair];state.events=[];
  const memory=new Map(),store={load:async()=>copy(state),save:async s=>{state=copy(s);},
    get:async ref=>memory.has(ref)?copy(memory.get(ref)):get(ref),put:async v=>{const ref=hash(v);memory.set(ref,copy(v));return ref;}};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e28-engineering-only',
    laboratory:{labDescriptor:()=>copy(repair.inputs.tools.value.laboratory),querySpatial(){report.nativeCalls++;assert.fail('No Native');}},
    builderPort:{evaluateRosterCandidate(){assert.fail('No Builder');}},
    createDraftContext(){assert.fail('No draft mutation');},
    onRequest(r){captured=copy(r);throw Object.assign(Error('E28_CAPTURE_ONLY'),{code:'E28_CAPTURE_ONLY'});},
    deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}}});
  const run=await make();await run.advance({concurrency:1});
  assert(captured,JSON.stringify(state.work.map(w=>({id:w.id,status:w.status,failure:w.failure}))));
  const sent=captured.promptNodes.find(n=>n.kind==='pending_operation_choice_contract');
  assert.deepEqual(sent.completionOperation,contract.completionOperation);
  const sentMenu=captured.promptNodes.find(n=>n.inputs?.tools?.value?.delegation)?.inputs.tools.value;
  assert.deepEqual(sentMenu.delegation.completionOperation,contract.completionOperation);
  const queries=sentMenu.operations.find(o=>o.operation==='spatial')?.queries;
  assert(queries?.some(q=>q.queryKind==='space.solve_formation'&&q.delegatedUse==='completion'));
  assert(queries.some(q=>q.queryKind==='space.solve_static_formation'&&q.delegatedUse==='prerequisite'));
  assert(!queries.some(q=>q.queryKind==='fire_zone_exchange'));
  await fs.writeFile(path.join(out,'request.json'),JSON.stringify(captured,null,2)+'\n');
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  await make();assert.equal(report.providerCalls,0);
  report.checks.push('同Product原修复输入实际请求送达两层完成合同；原稿/原错误保留，冷构造不派发');
  report.status='passed';
}catch(error){report.status='failed';report.error={code:error.code,message:error.message.slice(0,1700),stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
