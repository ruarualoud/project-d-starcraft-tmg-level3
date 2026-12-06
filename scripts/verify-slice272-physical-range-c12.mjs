// Actual C12 A supplied 304800 milli-inches while intending 12 inches.
// Verify new author input and exact unit conversion at the product boundary.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {compileRosterWorkflowExperimentV1,createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const get=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const method=await get('dac17da7b682c9c83eb2a746e450dccb51cd3c4b34160850a26858128fd3ed50');
const request=await get('0bad2eddb070ed3396b312557f402dce7b16c737df6342d9b643ae1cf96ee2f4');
const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const order=method.value.workOrders[0],options={order,scope:assignment.scope,namespace:'c12-range-proof',evidenceDirectory:state.evidence,comparisonPurpose:assignment.inputs.comparisonPurpose};
const result={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
async function check(name,fn){try{await fn();result.checks.push({name,passed:true});}catch(e){result.checks.push({name,passed:false,error:e.message});process.exitCode=1;}}
await check('actual newly authored ambiguous milli-inch input requires an explicit human unit',()=>{
  assert.throws(()=>compileRosterWorkflowExperimentV1(options),e=>e.code==='ROSTER_WORKFLOW_PHYSICAL_RANGE_REQUIRED');
  const corrected=structuredClone(order);
  for(const step of corrected.steps.filter(s=>s.stepId.startsWith('s-expose-'))){
    const args=JSON.parse(step.argumentsJson),data=args.arguments;
    delete data.rangeMilliInches;data.range={value:step.stepId.endsWith('kerrigan')?12:6,unit:'inch'};
    step.argumentsJson=JSON.stringify({...args,arguments:data});
  }
  assert.doesNotThrow(()=>compileRosterWorkflowExperimentV1({...options,order:corrected}));
});
await check('same product executor converts explicit units once, preserves request and scene',async()=>{
  const failed=(await get('2c75f005ecc938db22d080f0227827ac01c7a0d8a47a88d54d50cbe41ff7efa2')).value;
  const laboratory={labDescriptor:()=>failed.receipt,
    readParticipantConfigurations:()=>{throw Object.assign(Error('PROBE_BOUNDARY'),{code:'PROBE_BOUNDARY'});},
    querySpatial:()=>{result.nativeCalls++;throw Error('NO_NATIVE');}};
  const adapter=createRosterWorkflowLaboratoryExecutorV1({laboratory,store:{get,load:async()=>structuredClone(state),put:async()=>{throw Error('NO_WRITES');}}});
  for(const [range,expected] of [[{value:12,unit:'inch'},12000],[{value:6,unit:'inch'},6000],[{value:304.8,unit:'mm'},12000]]){
    const args=structuredClone(failed.submittedArguments);
    delete args.arguments.rangeMilliInches;args.arguments.range=range;
    const returned=await adapter.execute({workId:'c12-range-'+range.unit+range.value,scope:assignment.scope,
      inputs:{request:{value:{operation:'spatial',args,experimentScope:failed.request.executionScope??order.experimentScope,
        comparisonBinding:order.experimentScope.comparisonBinding,bindings:[],guards:[]}}}},{checkpointOperation:async()=>{}});
    assert.equal(returned.value.code,'PROBE_BOUNDARY');
    assert.equal(JSON.parse(returned.value.request.argumentsJson).rangeMilliInches,expected);
    assert.equal(returned.value.request.base.branchStateHash,args.stateRef.stateHash);
    assert.deepEqual(returned.value.submittedArguments,args);
    assert(returned.value.inputBindings.some(x=>x.normalization==='physical_range_v1'));
  }
});
assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
result.status=result.checks.every(c=>c.passed)?'passed':'failed';
const out=await fs.mkdtemp(root+'build/slice272-physical-range-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(result,null,2));console.log(JSON.stringify({out,...result}));
