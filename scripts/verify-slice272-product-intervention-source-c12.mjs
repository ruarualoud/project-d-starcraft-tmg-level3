// Reproduce actual request-29's missing catalogue through the real product
// facade, not a laboratory stub. No Provider factory or model call is installed.
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {rosterToolCapabilityCatalogueV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
import {assessRosterComparisonDesignSubmissionV1} from '../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs';
import {compileRosterComparisonExecutionQuestionV1,rosterComparisonCapabilityCatalogueV1} from '../packages/roster-strategist/roster-comparison-execution-question-v1.mjs';
import {projectRosterProviderOutputReferencesV1} from '../packages/roster-strategist/roster-prompt-evidence-encoding-v1.mjs';
import {projectRosterComparisonInterventionsV1} from '../packages/roster-strategist/roster-comparison-intervention-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const out=await fs.mkdtemp(root+'/build/slice272-product-intervention-source-c12-');
const base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const dir=base+'/workspace/decision-workflows/native-design-owner-c12';
const before=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(before);
const artifact=ref=>read(dir+'/artifacts/'+ref+'.json');
const draft=await artifact(state.draftRef),old=state.work.find(w=>w.id.endsWith(':purpose:v11'));
const reply=await read(base+'/reply-33.json');
const report={status:'running',checks:[],providerCalls:0,nativeActions:0,productionWrites:0,originalReplyChanged:false};
let product;
try{
  let catalogue;
  if(process.argv.includes('--paid-only')){
    const prior=await read(root+'/build/slice272-product-intervention-source-c12-RbUga2/result.json');
    assert.equal(prior.checks.length,2);
    report.previouslyPassed={result:'build/slice272-product-intervention-source-c12-RbUga2/result.json',checks:prior.checks,rerun:false};
    const saved=JSON.parse(zlib.gunzipSync(await fs.readFile(root+'/build/slice272-product-generation-v645-UqljZ4/workspace/laboratory-sources/d5019f47cf22db0e1549c0a1eab84a6da2d45af5f788dadd787f3ee8d4a86839.json.gz')));
    catalogue={...structuredClone(old.inputs.comparisonCapabilities.value),interventionContractVersion:1,
      nativeInterventions:projectRosterComparisonInterventionsV1({state:saved.authority.state,
        sourceStateHash:hash(saved.authority.state),rulesRuntimeHash:state.scope.rules})};
  }else{
  const config=await read(root+'/build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json');
  const setup=(await read(root+'/build/slice272-product-generation-v645-UqljZ4/generation-input.json')).setup;
  product=await createRosterPlanningProductModuleV1({root,fixtureRoot:config.fixtureRoot,
    mapConfiguration:await read(config.mapConfigurationFile),dataDirectory:out+'/workspace'});
  const run=await product.openDecisionWorkflow({runId:'intervention-source-proof',setup,candidateInput:draft.candidateInput});
  const descriptor=run.tools();
  assert.equal(descriptor.nativeInterventions?.schema,'roster_native_interventions_v1','Real product facade dropped Native intervention sources before request-29');
  catalogue=rosterToolCapabilityCatalogueV1(descriptor);
  assert.equal(catalogue.nativeInterventions.sourceStateHash,state.scope.source);
  assert.equal(catalogue.nativeInterventions.rulesRuntimeHash,state.scope.rules);
  const effect=catalogue.nativeInterventions.definitions.find(d=>d.recordKey==='army_units:marauder'&&d.effectKind==='charge_speed_debuff');
  assert.equal(effect.resourceCost,1);assert.equal(effect.resourceType,'CP');
  report.checks.push('real product openDecisionWorkflow -> tool descriptor -> design catalogue contains exact same Native source and cost');
  const missing=structuredClone(descriptor);delete missing.nativeInterventions;
  assert.throws(()=>rosterToolCapabilityCatalogueV1(missing),{message:'ROSTER_NATIVE_INTERVENTION_SOURCE_MISSING'});
  report.checks.push('broken product handoff stops before requesting a model correction');
  }
  const effect=catalogue.nativeInterventions.definitions.find(d=>d.recordKey==='army_units:marauder'&&d.effectKind==='charge_speed_debuff');
  const request=(await read(base+'/request-33.json')).request;
  const decoded=projectRosterProviderOutputReferencesV1({request,output:reply.output});
  assert.deepEqual(decoded.errors,[]);report.transportProjection=decoded.projection;
  const purpose=decoded.output.proposals[0].comparisonPurpose;
  const oldVerdict=await assessRosterComparisonDesignSubmissionV1({state,work:old,purpose,readArtifact:artifact});
  assert.ok(oldVerdict.decisionErrors.some(e=>e.code==='comparison_intervention_source_required'));
  const work=structuredClone(old);
  work.operationState.comparisonCapabilityContext={version:1,bindings:{source:state.scope.source,rules:state.scope.rules},
    catalogue,originalRequestUnchanged:true,providerSawThisCatalogue:false};
  assert.deepEqual(rosterComparisonCapabilityCatalogueV1(work),catalogue);
  const verdict=await assessRosterComparisonDesignSubmissionV1({state,work,purpose,readArtifact:artifact});
  report.originalPaidReplyAdmission=verdict;
  // The author explicitly selected this visible ability name. Exact unique
  // source addressing must not require a new paid copy solely for an opaque ID.
  assert.equal(verdict.status,'matched','Paid reply-33 must be checked with the actual sources, not rewritten');
  const compiled=compileRosterComparisonExecutionQuestionV1({test:purpose.decisionTest,catalogue});
  assert.equal(compiled.intervention.sourceAddressing,'unique_exact_actor_ability_name');
  assert.equal(compiled.intervention.resolvedDefinitionId,effect.definitionId);
  const ambiguous=structuredClone(catalogue);
  ambiguous.nativeInterventions.definitions.push({...effect,definitionId:'injected-ambiguity-not-a-rule'});
  assert.ok(compileRosterComparisonExecutionQuestionV1({test:purpose.decisionTest,catalogue:ambiguous}).errors
    .some(e=>e.code==='comparison_intervention_source_unresolved'));
  report.checks.push('unchanged actual paid reply-33 resolves its unique named ability under the real source; semantic preflight still required');
  report.checks.push('saved source-repair context overrides stale job catalogue without rewriting the original request; consumer uses the same source');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),before);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows?.();}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,status:report.status,checks:report.checks,error:report.error,
  originalPaidReplyAdmission:report.originalPaidReplyAdmission?.status,providerCalls:0,nativeActions:0,productionWrites:0}));
