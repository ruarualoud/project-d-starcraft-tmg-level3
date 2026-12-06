// Reproduce C's real blocked geometry inquiry against its actual tool descriptor.
// No provider, Native execution, source rewrite or production workflow mutation.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as proof from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
import {ROSTER_INVESTIGATION_PROOF_CONTRACT_SCHEMA_V1} from '../packages/roster-strategist/roster-workflow-fact-inquiry-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const readArtifact=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const out=await fs.mkdtemp(root+'build/slice272-map-proof-offers-c15-');
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
  const descriptor=await readArtifact('89e1cedc3b57aeed7b2ce64937c718ff48898e95025f7b897e6c442171d93128');
  const oldRequest=await readArtifact('b41528fa0fab67d7b07755848450512b9721c452b1455001a0823f5819921cbc');
  const oldReply=await readArtifact('88d791aecba3f056268c34456de04c817f80c4fa8aa9ca605d0a8484950f0cdd');
  const decision=oldReply.output.decisions[0];
  const contract=proof.rosterInvestigationCapabilityContractV1(descriptor);
  const oldContract=oldRequest.promptNodes.find(n=>n.kind==='investigation_capability_contract');
  assert.equal(proof.rosterInvestigationCapabilityErrorV1({decision,contract:oldContract})?.code,'investigation_capability_unsupported');
  for(const operation of ['map_summary','map_deployment','map_route','map_access','roster_route']){
    assert.ok(descriptor.operations.some(row=>row.operation===operation));
    const offers=contract.offers.filter(row=>row.operation===operation);
    assert.ok(offers.length,`${operation} is executable but has no proof offer`);
    assert.ok(offers.every(row=>row.proofScope?.doesNotProve.includes('future VP')));
  }
  assert.equal(proof.rosterInvestigationCapabilityErrorV1({decision,contract}),null);
  report.checks.push('real C descriptor exposes all five map operations; route inquiry admits a bounded witness, not an answer');
  const geometry=structuredClone(decision.nextInvestigation.proofContract);
  geometry.obligations[0].observation='map_geometry';geometry.obligations[0].proofRequirement='source_fact';
  assert.equal(validate(ROSTER_INVESTIGATION_PROOF_CONTRACT_SCHEMA_V1,geometry).ok,true);
  const geometryDecision={nextInvestigation:{proofContract:geometry}};
  assert.equal(proof.rosterInvestigationCapabilityErrorV1({decision:geometryDecision,contract}),null);
  const onlyGeometry=proof.rosterInvestigationCapabilityContractV1({...descriptor,operations:descriptor.operations.filter(r=>['map_summary','map_deployment'].includes(r.operation))});
  assert.ok(proof.rosterInvestigationCapabilityErrorV1({decision,contract:onlyGeometry}));
  const noMap=proof.rosterInvestigationCapabilityContractV1({...descriptor,operations:descriptor.operations.filter(r=>!['map_summary','map_deployment','map_route','map_access','roster_route'].includes(r.operation))});
  assert.ok(proof.rosterInvestigationCapabilityErrorV1({decision:geometryDecision,contract:noMap}));
  for(const [observation,proofRequirement] of [['arrival_round','conditional_witness'],['earliest_arrival','optimality_proof'],['marker_control','state_verdict']]){
    const o={...geometry.obligations[0],observation,proofRequirement,roundScope:{kind:'bounded_rounds',throughRound:2}};
    const mapOnly=proof.rosterInvestigationCapabilityContractV1({...descriptor,operations:descriptor.operations.filter(r=>r.operation.startsWith('map_')||r.operation==='roster_route')});
    assert.ok(proof.rosterInvestigationCapabilityErrorV1({decision:{nextInvestigation:{proofContract:{version:1,obligations:[o]}}},contract:mapOnly}));
  }
  report.checks.push('geometry cannot prove routes; map witnesses cannot prove future arrival/control/optimality; absent tools remain absent');
  const work=state.work.find(w=>w.id==='product:after-teach:r1:subject-v1');
  const request=await readArtifact(work.operationState.calls.at(-1).requestRef);
  const args={state,work,request,descriptor,readArtifact};
  const recovery=await proof.projectRosterMapOfferRecoveryV1(args);
  assert.equal(recovery?.repairKind,'map_proof_offer_registration');
  assert.equal(recovery.sourceReplyRef,work.operationState.calls[0].replyRef);
  assert.equal(recovery.acceptanceGranted,false);
  assert.equal(await proof.projectRosterMapOfferRecoveryV1({...args,work:{...work,operationState:{...work.operationState,pending:{requestRef:'inflight'}}}}),null);
  assert.equal(await proof.projectRosterMapOfferRecoveryV1({...args,state:{...state,scope:{...state.scope,map:'changed'}}}),null);
  assert.equal(await proof.projectRosterMapOfferRecoveryV1({...args,descriptor:{...descriptor,operations:[]}}),null);
  const delivered=structuredClone(request);delivered.promptNodes.find(n=>n.kind==='investigation_capability_contract').mapProofVersion=1;
  assert.equal(await proof.projectRosterMapOfferRecoveryV1({...args,request:delivered}),null);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('one source-qualified fresh-author correction only; in-flight/stale/already-delivered/missing-method cases excluded; malformed saved reply is not accepted');
  report.status='passed';report.recovery=recovery;
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
