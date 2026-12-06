// Actual IMPACT receipt cited by an injected new-design reference, not replayed.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {projectRosterComparisonObservationSourcesV1,rosterComparisonObservationCoverageErrorsV1} from '../packages/roster-strategist/roster-comparison-observation-sources-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const run=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const bytes=await fs.readFile(run+'/workflow.json','utf8'),state=JSON.parse(bytes);
const readArtifact=ref=>fs.readFile(run+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const ref='7747afd525e05876dcec83f37d5b5aae7debc4f5dfe619eee492b493ef830f14';
const source=state.evidence.find(e=>e.artifactRef===ref),original=await readArtifact(ref);
const inputs={proposedDesign:{value:{proposals:[{evidenceRefs:[{id:source.id,artifactRef:ref}]}]}}};
const out=await fs.mkdtemp(path.join(root,'build/slice272-native-observation-origin-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const ledger=await projectRosterComparisonObservationSourcesV1({inputs,state,readArtifact});
  assert.equal(ledger.entries.length,1,'actual native_action is omitted from the shared observation-origin check');
  const entry=ledger.entries[0];
  assert.equal(entry.operation,'native_action');assert.equal(entry.nativeObservation.actorUnitId,'player2-raptor');
  assert.equal(entry.nativeObservation.actionType,'resolve_impact');
  assert.deepEqual(entry.nativeObservation.events,original.receipt.nativeEvents);
  assert.equal(entry.configurationCoverage.designOwnedParticipantsDeclared,false);
  assert.equal(entry.nativeObservation.conditionalOnOutcome,true);
  assert.equal(entry.nativeObservation.outcomeProbability,null);
  assert.deepEqual(entry.originalComparison.purposeSource,original.experimentOrigin.comparisonBinding.purposeSource);
  const checks=[{checkId:'army_baseline',verdict:'supported',evidenceNumbers:[],dataQuestions:[]}];
  const errors=rosterComparisonObservationCoverageErrorsV1({inputs:{...inputs,comparisonObservationSources:{value:ledger}},checks});
  assert.equal(errors[0]?.code,'comparison_observation_origin_not_assessed');
  assert.deepEqual(errors[0].missingEvidenceNumbers,[entry.evidenceNumber]);
  assert.equal(await fs.readFile(run+'/workflow.json','utf8'),bytes);
  assert.deepEqual(await readArtifact(ref),original);
  report.checks.push('native action joins the existing origin-assessment channel with exact actor/events and original purpose',
    'legacy participant identity is explicitly unverified; conditional damage is not expected damage or matching baseline',
    'a reviewer that ignores this native source cannot approve army_baseline; raw evidence and production state unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
