// Reproduce B event1025: correction was scheduled before its completed inspect
// was published. Saved real inputs only; no Native/Provider or source writes.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {projectRosterNativeChoiceSourcesV1} from '../packages/roster-strategist/roster-native-choice-sources-v1.mjs';
import * as returns from '../packages/roster-strategist/roster-workflow-tool-return-v1.mjs';
import {projectRosterWorkflowRoleSourceInputsV1} from '../packages/roster-strategist/roster-workflow-evidence-lineage-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const base=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const bytes=await fs.readFile(path.join(base,'workflow.json'),'utf8'),state=JSON.parse(bytes);
const originals=new Map(),read=async ref=>originals.has(ref)?originals.get(ref):JSON.parse(await fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8'));
const work=state.work.find(w=>w.resultRef==='171437151caf48eada4bb42581b176a88e10407f0864df0893a7274fac31b5b9');
const assignment=await read(work.inputRef),pending=state.work.find(w=>w.id===work.repairOf);
const source=state.work.find(w=>w.resultRef==='c71776035acaf247f2e83224671ef05187737ac5601f0ea89347153a77904985');
const actual=(await read(source.resultRef)).value,expected=actual.receipt.actionSpace;
const out=await fs.mkdtemp(path.join(root,'build/slice272-current-native-menu-c12-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const projected=await projectRosterNativeChoiceSourcesV1({assignment,state,readArtifact:read});
  assert.ok(projected.nativeChoiceSources?.value.entries.some(e=>e.sourceWorkId===source.id),
    'Actual input repair must receive the already completed menu of its exact pending parent, not only old inspect206');
  const entry=projected.nativeChoiceSources.value.entries.find(e=>e.sourceWorkId===source.id);
  assert.deepEqual(projected.nativeChoiceSource0.value,expected);
  assert.deepEqual(projected.nativeChoiceParameterContracts0.value,actual.receipt.actionParameterContracts);
  assert.equal(expected.parameterDomains[0].actionType,'resolve_impact');
  assert.equal(entry.bodyDelivered,true);
  report.checks.push('actual saved correction receives current resolve_impact menu and unchanged nested submission contract');
  // Missing publication at the precise historical boundary. Publishing a
  // completed result is bookkeeping, not re-execution or a model response.
  const before=structuredClone(state);
  before.evidence=before.evidence.filter(e=>![`tool:${source.id}`,`tool-view:${source.id}`].includes(e.id));
  const seen=[];
  await returns.publishRosterWorkflowCompletedToolSourcesV1({state:before,readArtifact:read,publish:async command=>{
    const ref=createHash('sha256').update(JSON.stringify(command.value)).digest('hex');originals.set(ref,command.value);
    before.evidence.push({...command,artifactRef:ref,availability:'available'});seen.push(command.id);
  }});
  assert.ok(seen.includes(`tool:${source.id}`)&&seen.includes(`tool-view:${source.id}`));
  const late=await projectRosterNativeChoiceSourcesV1({assignment,state:before,readArtifact:read});
  assert.deepEqual(late.nativeChoiceSource0.value,expected);
  const count=seen.length;
  await returns.publishRosterWorkflowCompletedToolSourcesV1({state:before,readArtifact:read,publish:async()=>assert.fail('publication must be idempotent')});
  assert.equal(seen.length,count);
  report.checks.push('late-publication race is repaired without replay; repeated synchronization is idempotent');
  for(const mode of ['wrong-parent','wrong-seat','stale','unpublished','pending']){
    const altered=structuredClone(state),target=altered.work.find(w=>w.id===pending.id);
    if(mode==='wrong-parent')target.inputs.request.value.args.base.branchStateHash='another-state';
    if(mode==='wrong-seat')target.inputs.request.value.args.seatKey='player1';
    // Remove every exact duplicate inspect; no alternate alias may hide failure.
    for(const inspect of altered.work.filter(w=>w.role==='roster_workflow_tool'&&w.inputs?.request?.value?.operation==='inspect')){
      if(mode==='stale')inspect.bindings.rules='old-rules';
      if(mode==='pending')inspect.operationState={pending:{requestRef:'in-flight'}};
    }
    if(mode==='unpublished')altered.evidence=altered.evidence.filter(e=>!e.id.startsWith('tool:'));
    const value=await projectRosterNativeChoiceSourcesV1({assignment,state:altered,readArtifact:read});
    assert.equal(value.nativeChoiceSources,undefined,mode);
  }
  report.checks.push('different state/seat, stale, unpublished and in-flight menus never become current choices');
  const delivered=await projectRosterWorkflowRoleSourceInputsV1({assignment,state,readArtifact:read});
  assert.deepEqual(delivered.nativeChoiceSource0.value,expected);
  assert.equal(delivered.nativeChoiceSources.value.targetWorkId,pending.id);
  assert.equal(await fs.readFile(path.join(base,'workflow.json'),'utf8'),bytes);
  report.checks.push('actual shared role-source adapter delivers the menu; original workflow/army/Plan untouched');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
