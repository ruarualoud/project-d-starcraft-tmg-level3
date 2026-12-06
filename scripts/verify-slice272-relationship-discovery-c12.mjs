// Actual115 could not discover the new static relationship predicates from
// either public summary. This exercises those same projections, no Provider.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import {STARCRAFT_TMG_SPATIAL_QUERY_CONTRACTS_V1 as contracts} from '../packages/online-agent-session/spatial-query-contracts-v1.mjs';
import {rosterToolCapabilityCatalogueV1,rosterToolContractDirectoryV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const directory=source+'/workspace/decision-workflows/native-design-owner-c12';
const out=await fs.mkdtemp(root+'/build/slice272-relationship-discovery-c12-');
const original=await fs.readFile(directory+'/workflow.json');
const request=JSON.parse(await fs.readFile(source+'/request-115.json','utf8')).request;
const input=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
const old=input.currentToolCapabilities.value.capabilities.find(c=>c.queryKind==='space.solve_static_formation');
const state=JSON.parse(original),entry=state.evidence.find(e=>e.id===input.tools.value.sourceEvidenceId);
const descriptor=JSON.parse(await fs.readFile(directory+'/artifacts/'+entry.artifactRef+'.json','utf8'));
// The Native registry is the product descriptor's source; retain every other
// actual field/operation rather than fabricate an alternative tool catalogue.
descriptor.operations.find(o=>o.operation==='spatial').queryContracts=structuredClone(contracts);
const result={actualRequest:115,providerCalls:0,nativeCalls:0,originalWrites:0,checks:[]};
try{
  assert(!old.optionalArguments?.includes('relationshipConstraints'),'actual defect fixture changed');
  const catalogue=rosterToolCapabilityCatalogueV1(descriptor);
  const cap=catalogue.capabilities.find(c=>c.queryKind==='space.solve_static_formation');
  const index=rosterToolContractDirectoryV1(descriptor,{evidenceId:entry.id,evidenceNumber:906});
  const query=index.operations.find(o=>o.operation==='spatial').queries.find(q=>q.queryKind==='space.solve_static_formation');
  assert(cap.optionalArguments?.includes('relationshipConstraints'),'strategy catalogue drops executable optional relationship constraints');
  assert(query.optionalArguments?.includes('relationshipConstraints'),'read directory drops executable optional relationship constraints');
  assert.match(cap.proofScope.proves,/unengaged/);
  assert.match(query.proves,/base.edge/);
  assert.match(query.doesNotProve,/cover/);
  assert.equal(query.contract.pointer,'/operations/4/queryContracts/space.solve_static_formation');
  assert.deepEqual(cap.optionalArguments,contracts['space.solve_static_formation'].arguments.optional);
  assert.equal(catalogue.toolResultsAlreadyObserved,false);
  assert.deepEqual(await fs.readFile(directory+'/workflow.json'),original);
  result.checks.push('actual115_missing_discovery_fixed_in_both_shared_views_without_measurement_or_rebinding');
  result.status='passed';
}catch(error){result.status='failed';result.error={name:error.name,message:error.message};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(result,null,2));
console.log(JSON.stringify({out,...result}));
