// Actual B1552 knows legal/1450/550 but guesses /receipt/audit/* paths.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {refreshRosterNativeFactNavigationV1,projectRosterDiagnosticFeedbackRecoveryV1} from '../packages/roster-strategist/roster-native-fact-claims-v1.mjs';
const root=process.argv[2],bytes=await fs.readFile(path.join(root,'workflow.json')),state=JSON.parse(bytes);
const readArtifact=ref=>fs.readFile(path.join(root,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const work=state.work.find(w=>w.status==='needs_repair'&&w.operationState?.correction?.errors?.some(e=>e.number===374));
assert.ok(work,'Actual B leaf-address stop required');
const call=work.operationState.calls.at(-1),request=await readArtifact(call.requestRef),reply=await readArtifact(call.replyRef);
const directory=state.evidence.map((e,i)=>({...e,number:i+1,validity:'current'})),checks=[];
try{
  const refreshed=[];
  for(const error of work.operationState.correction.errors){
    const next=await refreshRosterNativeFactNavigationV1({error,directory,readArtifact,currentScope:state.scope});
    assert.equal(next.sourceNavigation.leafNavigationVersion,1);
    const field=error.pointer.split('/').at(-1),expected=field==='status'?'/receipt/status':'/receipt/summary/'+field;
    assert.ok(next.sourceNavigation.leafFieldHandles.some(h=>h.pointer===expected));
    assert.equal(next.sourceNavigation.leafFieldHandles.some(h=>h.pointer===error.pointer),false);
    assert.equal(next.sourceNavigation.claimApproved,false);
    refreshed.push(next);
  }
  assert.equal((await projectRosterDiagnosticFeedbackRecoveryV1({state,work,reply,request,readArtifact}))?.repairKind,'native_leaf_address_feedback');
  const current={...request,promptNodes:request.promptNodes.map(n=>n.kind==='local_contract_feedback'?{...n,errors:refreshed}:n)};
  assert.equal(await projectRosterDiagnosticFeedbackRecoveryV1({state,work,reply,request:current,readArtifact}),null);
  assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
  checks.push({name:'missing_leaf_paths_show_real_source_addresses_without_auto_rebinding_or_reaudit',pass:true});
}catch(e){checks.push({name:'missing_leaf_paths_show_real_source_addresses_without_auto_rebinding_or_reaudit',pass:false,message:e.message,code:e.code});}
const out=await fs.mkdtemp(path.resolve('build/slice272-native-leaf-navigation-c12-'));
const report={status:checks.every(c=>c.pass)?'passed':'failed',checks,providerCalls:0,nativeCalls:0,productionWrites:0};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
