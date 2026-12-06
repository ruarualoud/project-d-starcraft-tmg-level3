// Reproduce actual186: a local owner receives the full 140k capability body.
// Exercise exact deferred reads, not a synthetic tactical result. No Provider,
// Native, original workflow writes or replay of an already passed gate.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as communication from '../packages/roster-strategist/roster-role-communication-v1.mjs';
import {encodeRosterProviderInputV1} from '../packages/roster-strategist/roster-prompt-evidence-encoding-v1.mjs';
const root=process.cwd(),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const original=JSON.parse(await fs.readFile(base+'/request-186.json','utf8')).request;
const originalBytes=JSON.stringify(original),published=new Map();
const directory=original.roleCommunication.evidenceNumbers.map(e=>({...e}));
const out=await fs.mkdtemp(root+'/build/slice272-role-capability-partition-c12-');
const report={sourceRequest:186,providerCalls:0,nativeCalls:0,originalWrites:0,checks:[]};
const publishContext=async(value,metadata)=>{
  const artifactRef=createHash('sha256').update(JSON.stringify(value)).digest('hex');
  const id='partition-proof:'+artifactRef;
  let entry=directory.find(e=>e.id===id);
  if(!entry){entry={id,artifactRef,number:directory.length+1,kind:metadata.kind,validity:'current',access:'available_unread'};
    directory.push(entry);published.set(entry.number,structuredClone(value));}
  return {...entry,evidenceNumber:entry.number,evidenceDirectory:directory};
};
const prepare=communication.prepareRosterRoleCapabilityContextV1??(async({request})=>request);
const at=(value,pointer)=>pointer.split('/').slice(1).reduce((v,k)=>v[k.replaceAll('~1','/').replaceAll('~0','~')],value);
try{
  const request=await prepare({request:structuredClone(original),directory,publishContext});
  const input=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.currentToolCapabilities;
  assert.equal(input.value.schema,'roster_design_tool_capability_directory_v1',
    'actual186 must receive a capability directory, not the entire implementation/ability catalogue');
  assert.equal(input.bodyRead,false);
  const old=original.promptNodes[0].inputs.currentToolCapabilities.value;
  const saved=published.get(input.evidenceNumber);
  assert.deepEqual(saved,old,'complete unique values must remain exactly retrievable');
  assert.equal(input.value.capabilities.length,old.capabilities.length);
  for(const [i,row] of input.value.capabilities.entries()){
    assert.deepEqual(at(saved,row.contract.pointer),old.capabilities[i]);
    assert.deepEqual(row.proofScope,old.capabilities[i].proofScope);
    assert.equal(row.operation,old.capabilities[i].operation);
    for(const [j,offer] of row.decisionMeasurements.entries())
      assert.deepEqual(at(saved,offer.contract.pointer),old.capabilities[i].decisionMeasurements[j]);
  }
  for(const field of ['definitions','unitFacts','purchasableUpgrades']){
    const rows=input.value.nativeInterventions[field];assert.equal(rows.length,old.nativeInterventions[field].length);
    for(const [i,row]of rows.entries())assert.deepEqual(at(saved,row.contract.pointer),old.nativeInterventions[field][i]);
  }
  report.checks.push('all operations, exact proof exclusions, measurements and participant/ability/purchase rows reachable');
  const expected=structuredClone(original);expected.promptNodes[0].inputs.currentToolCapabilities=input;
  assert.deepEqual(request,expected,'only capability presentation may change; Plan, choice, feedback and decisions remain exact');
  assert.equal(JSON.stringify(original),originalBytes);report.checks.push('no Plan, experiment criterion, owner choice or historical request mutation');
  const twice=await prepare({request:structuredClone(request),directory,publishContext});
  assert.deepEqual(twice,request);assert.equal(published.size,1);report.checks.push('already partitioned context is stable without duplicate publication');
  const design=structuredClone(original);design.promptNodes[0].role='roster_workflow_local_teach';
  design.promptNodes[0].inputs.comparisonCapabilities=design.promptNodes[0].inputs.currentToolCapabilities;
  delete design.promptNodes[0].inputs.currentToolCapabilities;
  const projectedDesign=await prepare({request:design,directory,publishContext});
  assert.equal(projectedDesign.promptNodes[0].inputs.comparisonCapabilities.value.schema,input.value.schema);
  assert.equal(published.size,1);report.checks.push('design role uses same exact source and same projection');
  const malformed=structuredClone(original);malformed.promptNodes[0].inputs.currentToolCapabilities.value.schema='unknown';
  assert.deepEqual(await prepare({request:malformed,directory,publishContext}),malformed);
  report.checks.push('unknown shapes are preserved rather than silently truncated');
  report.beforeCharacters=encodeRosterProviderInputV1(original).input.length;
  report.afterCharacters=encodeRosterProviderInputV1(request).input.length;
  assert(report.afterCharacters<report.beforeCharacters);
  report.status='passed';
}catch(error){report.status='failed';report.error=error.message;process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
