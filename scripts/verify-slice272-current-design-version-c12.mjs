// Concrete regression: the new purpose reader accepts v3, while the shared
// executable-decision validator still requires v2. No model or Native action.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {ROSTER_COMPARISON_PURPOSE_SCHEMA_V1,rosterComparisonPurposeFromProposalV1,
  assessRosterComparisonDecisionPreflightV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {rosterComparisonDecisionTestErrorsV1} from '../packages/roster-strategist/roster-comparison-decision-test-v1.mjs';
const root=process.cwd(),dir=root+'/build/slice272-native-design-owner-c12-FgFdWQ/workspace/decision-workflows/native-design-owner-c12';
const before=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(before);
const readArtifact=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const work=state.work.find(w=>w.id.endsWith(':purpose:v16')),original=await readArtifact(work.resultRef);
const old=rosterComparisonPurposeFromProposalV1(original),catalogue=work.inputs.comparisonCapabilities.value;
const authored=Object.fromEntries(Object.keys(ROSTER_COMPARISON_PURPOSE_SCHEMA_V1.properties).map(k=>[k,structuredClone(old[k])]));
authored.version=3;
const conditions={relationshipConstraints:{baseEdgeDistances:[{unitId:'player2-raptor',targetUnitId:'marine-1',
  minimumMilliInches:8000,maximumMilliInches:8000}],unengagedUnitIds:['player2-raptor']},preserveSourceUnitIds:[]};
authored.sceneRequirementsByArm={current:structuredClone(conditions),alternative:structuredClone(conditions)};
const injected={value:{proposals:[{comparisonPurpose:authored}]}},purpose=rosterComparisonPurposeFromProposalV1(injected);
const out=await fs.mkdtemp(root+'/build/slice272-current-design-version-c12-');
const report={providerCalls:0,nativeCalls:0,originalWrites:0,syntheticDesignIsStrategyEvidence:false,checks:[]};
try{
  assert(purpose,'current published schema must be readable');
  const errors=rosterComparisonDecisionTestErrorsV1(purpose,{catalogue,requireCapabilities:true});
  report.currentErrors=errors;
  assert.deepEqual(errors,[],'the shared execution validator must accept the current authored representation');
  const fresh={...work,resultRef:'synthetic-current-design-not-production'};
  const pending=await assessRosterComparisonDecisionPreflightV1({state,work:fresh,preflight:null,
    readArtifact:ref=>ref===fresh.resultRef?injected:readArtifact(ref)});
  assert.equal(pending.status,'review_required','typed validity must not bypass independent semantic review');
  assert.equal((await assessRosterComparisonDecisionPreflightV1({state,work,preflight:null,readArtifact})).status,'scene_contract_required');
  assert(rosterComparisonPurposeFromProposalV1(original),'old design remains readable, never rewritten');
  assert(rosterComparisonDecisionTestErrorsV1(old,{catalogue,requireCapabilities:true}).some(e=>e.code==='comparison_single_representation_required'),
    'the same diagnostic must tell the re-author why the old version cannot execute');
  const broken=structuredClone(purpose);broken.decisionTest.measurements[0].observable='synthetic-nonexistent-measurement';
  assert(rosterComparisonDecisionTestErrorsV1(broken,{catalogue,requireCapabilities:true}).some(e=>e.code==='comparison_measurement_projection_unavailable'));
  assert(rosterComparisonDecisionTestErrorsV1(purpose,{requireCapabilities:true}).some(e=>e.code==='comparison_capability_catalogue_missing'));
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),before);
  assert.deepEqual(await readArtifact(work.resultRef),original);
  report.checks.push('current_v3_reaches_semantic_review_not_auto_approval;old_v2_read_only_and_diagnostic;missing_or_wrong_measurement_still_rejected;originals_unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
