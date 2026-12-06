import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {compileRosterWorkflowExperimentV1,createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {assertPregameBoundedArrivalInputV1} from '../packages/roster-strategist/pregame-bounded-arrival-control-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-bound-placeholder-e28-'));
const bytes=await fs.readFile(path.join(dir,'workflow.json')),s=JSON.parse(bytes);
const get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const rejected=await get('c998e0d14438c68adaee29556a1cf3f2cad539a3c959deca5b5777341c63bc13');
  const order=rejected.value.failedWorkOrders[0].order;
  const jobs=compileRosterWorkflowExperimentV1({order,scope:s.scope,namespace:'e28-bound',evidenceDirectory:s.evidence});
  if(!process.argv.includes('--bindings-only'))assert.equal(jobs.length,order.steps.length);
  const selected=jobs.find(w=>w.id==='e28-bound:bounded-arrival-control').inputs.request.value;
  const original=await get('3c1fe6233c22bee76b1446c396b8163df5d4d446e966cca1114742459a83e38b');
  const source=original.value??original,domain=source.receipt.actionSpace.parameterDomains[13].domainId;
  // An explicit injected future dependency at the real binder. This is NOT a
  // newly executed successor inspect or a claim the future menu has this value.
  const inputs=Object.fromEntries(selected.bindings.map(b=>[b.name,{workId:'injected-dependency',resultRef:'source-fixture',
    value:b.pointer==='/domainId'?domain:copy(source.stateRef)}]));
  const executor=createRosterWorkflowLaboratoryExecutorV1({store:{get},laboratory:{labDescriptor:()=>({})}});
  const bound=executor.validateBindings(selected,inputs);
  assert.equal(bound.args.domainId,domain);
  assert(bound.inputBindings.some(b=>b.argumentPointer==='/domainId'&&b.priorValue===''&&b.value===domain));
  report.checks.push('原完整工作单编译；同执行绑定器以精确依赖覆盖空占位并记录原值，不改变选择');
  const bad=copy(inputs),binding=selected.bindings.find(b=>b.pointer==='/domainId');bad[binding.name].value='';
  assert.throws(()=>executor.validateBindings(selected,bad),e=>e.code==='PREGAME_BOUNDED_ARRIVAL_INPUT_INVALID');
  assert.throws(()=>executor.validateBindings(selected,{}));
  assert.throws(()=>assertPregameBoundedArrivalInputV1(selected.args,{allowWorkflowReferences:true}),/PREGAME_BOUNDED_ARRIVAL_INPUT_INVALID/);
  assert.throws(()=>assertPregameBoundedArrivalInputV1({...selected.args,queryId:'q'}),/PREGAME_BOUNDED_ARRIVAL_INPUT_INVALID/);
  const wrong={...bound.args,formationIntent:{invented:true}};
  assert.throws(()=>assertPregameBoundedArrivalInputV1(wrong,{allowWorkflowReferences:true,boundArguments:['formationIntent.invented']}),/PREGAME_BOUNDED_ARRIVAL_INPUT_INVALID/);
  assert.equal((await get('c998e0d14438c68adaee29556a1cf3f2cad539a3c959deca5b5777341c63bc13')).value.originalReplyRef,rejected.value.originalReplyRef);
  report.checks.push('空/缺失最终绑定、无绑定空值、Native空值、非整字段绑定掩盖错误均拒绝；原回复不改');
  report.status='passed';
}catch(error){report.status='failed';report.error={code:error.code,message:error.message.slice(0,1500),stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
