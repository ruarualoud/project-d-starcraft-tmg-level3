import assert from 'node:assert/strict';
import {hash,verifySeal} from '../../packages/skill-production/common.mjs';
import {materializeStrategyFieldPatchV2} from '../../packages/strategy-skills/strategy-structured-workflow-v2.mjs';

export function verifyWave4SourcePatch({record,input,policy,review}){
  verifySeal(record);verifySeal(input);verifySeal(review);verifySeal(record.patch);
  assert.equal(record.schema,'wave4_source_adjudicated_fields_v1');
  assert.equal(record.inputHash,input.hash);
  assert.equal(record.axis,policy.axis);
  assert.equal(record.parentPolicyHash,hash(policy));
  assert.equal(record.reviewHash,review.hash);
  assert.equal(record.independentReviewPassed,false);
  assert.deepEqual(record.findings.map(f=>f.findingHash),review.value.findings.map(hash));
  const sources=new Map(input.workspace.fullFrozenSources.sources.map(s=>[s.ref,s]));
  sources.set('workspace:developmentCases',{ref:'workspace:developmentCases',cases:input.workspace.developmentCases});
  for(const [i,finding] of record.findings.entries()){
    assert.equal(finding.field,review.value.findings[i].field);
    assert.ok(finding.rationale&&finding.evidence.length);
    for(const cite of finding.evidence){
      const row=sources.get(cite.ref);
      assert.ok(row&&hash(row)===cite.sourceHash);
      assert.ok(cite.excerpt&&JSON.stringify(row).includes(cite.excerpt));
    }
  }
  const actual=materializeStrategyFieldPatchV2({before:policy,proposal:record.patch.policy,
    findings:review.value.findings});
  assert.equal(actual.hash,record.patch.hash);
  return actual;
}
