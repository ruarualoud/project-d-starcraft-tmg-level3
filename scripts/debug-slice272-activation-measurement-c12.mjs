// Concrete integration gap: the shared query is usable but the method/Teach
// catalogue and paired calculator cannot yet consume its declared measurement.
// Use an actual saved product receipt; fault injections are labelled below.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {STARCRAFT_TMG_SPATIAL_QUERY_CONTRACTS_V1 as contracts} from '../packages/online-agent-session/spatial-query-contracts-v1.mjs';
import {rosterToolCapabilityCatalogueV1,rosterInvestigationCapabilityContractV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
import {describeRosterMeasuredComparisonV1,compareRosterMeasuredObservationsV1,projectRosterMeasuredComparisonMeaningV1} from '../packages/roster-strategist/roster-measured-comparison-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const out=await fs.mkdtemp(path.join(root,'build/slice272-activation-measurement-c12-'));
const report={status:'started',providerCalls:0,nativeCalls:0,productionWrites:0,trainingTruth:false,checks:[]};
try {
  const descriptor={schema:'roster_workflow_tools_v1',operations:[
    {operation:'spatial',scope:'read_only',queryContracts:contracts},
    {operation:'compare_observations',scope:'read_only',...describeRosterMeasuredComparisonV1()},
  ]};
  const catalogue=rosterToolCapabilityCatalogueV1(descriptor);
  const cap=catalogue.capabilities.find(c=>c.queryKind==='ranged_activation_probability');
  assert(cap?.decisionMeasurements.some(m=>m.observable==='expectedActivationIncomingDamage'),
    'ACTIVATION_MEASUREMENT_MISSING_FROM_ACTUAL_METHOD_CATALOGUE');
  assert(rosterInvestigationCapabilityContractV1(descriptor).offers.some(o=>o.queryKind==='ranged_activation_probability'&&o.observation==='combat_estimate'));
  assert(!catalogue.capabilities.find(c=>c.queryKind==='fire_zone_exchange').decisionMeasurements.some(m=>m.observable==='expectedActivationIncomingDamage'));
  report.checks.push('new scalar admitted only for the actual sequence query; investigation and method agree');
  const receipt=JSON.parse(await fs.readFile(path.join(root,'build/slice272-ranged-activation-c12-XjBofo/product-query.json'),'utf8'));
  const source={workId:'explicit-offline-wrapper-of-saved-product-receipt',value:{operation:'spatial',status:'completed',receipt}};
  const spec={metric:'expectedActivationIncomingDamage',operator:'greater_than',minimumDifference:0.5,
    left:{fromEvidenceNumber:1,attackerUnitId:'marine-1',targetUnitId:'player2-corpser'},
    right:{fromEvidenceNumber:1,attackerUnitId:'marine-1',targetUnitId:'player2-corpser'}};
  const measured=compareRosterMeasuredObservationsV1({spec,sources:{left:source,right:source}});
  assert.equal(measured.resultStatus,'ok');assert.equal(measured.observation.difference,0);
  assert.equal(measured.sources.left.value,5);assert.equal(measured.sources.left.standardError,null);
  assert.equal(measured.strategyApprovalGranted,false);
  assert.equal(projectRosterMeasuredComparisonMeaningV1(measured).status,'observed');
  report.checks.push('actual saved Native incoming damage read, not model scalar; single sample uncertainty retained; equality not winner');
  const alias=compareRosterMeasuredObservationsV1({spec:{...spec,metric:'expectedDamage'},sources:{left:source,right:source}});
  assert.equal(alias.resultStatus,'unknown');
  const incomplete=structuredClone(source);incomplete.value.receipt.queryReceipt.result.status='incomplete';
  incomplete.value.receipt.queryReceipt.result.estimates=null;
  const refused=compareRosterMeasuredObservationsV1({spec,sources:{left:source,right:incomplete}});
  assert.equal(refused.resultStatus,'unknown');assert.equal(refused.observation,null);
  const wrong=compareRosterMeasuredObservationsV1({spec:{...spec,right:{...spec.right,attackerUnitId:'goliath-1'}},sources:{left:source,right:source}});
  assert.equal(wrong.resultStatus,'unknown');
  report.checks.push('single-attack alias, injected incomplete result and wrong attacker rejected; not converted to zero');
  await fs.writeFile(path.join(out,'comparison.json'),JSON.stringify(measured,null,2));
  report.status='passed';report.boundary='Offline source-wrapper arithmetic and catalogue gate only, not independent two-arm experiment or owner approval';
}catch(error){report.status='failed';report.error={code:error.code??null,message:error.message,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
