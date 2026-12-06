// Reproduce the real B receipt hiding its loss-consequence child fields behind
// four fetched_not_delivered arrays. Read-only fixture; no Native/provider run.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {projectRosterExperimentSourceFactsV1} from '../packages/roster-strategist/roster-experiment-source-facts-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f/artifacts');
const ref='8a22b5393b4e49bfe2236e082d66feb3fdc9f69024d899b88f0c3e62fbc4f88d';
const bytes=await fs.readFile(dir+'/'+ref+'.json','utf8'),original=JSON.parse(bytes);
const evidence={id:'tool:real-b-fire-zone',artifactRef:ref,kind:'tool_receipt'};
const project=value=>projectRosterExperimentSourceFactsV1({evidence,value});
const pointer=(value,p)=>p.split('/').slice(1).reduce((v,k)=>v?.[k.replaceAll('~1','/').replaceAll('~0','~')],value);
const out=await fs.mkdtemp(path.join(root,'build/slice272-loss-detail-navigation-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const result=project(original.value);
  assert.ok(result.exchange.estimates[0].lossStateNavigation,
    'real loss fields exist but omitted array navigation hides their movement/weapon/control child paths');
  for(const [i,estimate] of result.exchange.estimates.entries()){
    const nav=estimate.lossStateNavigation,rows=original.value.receipt.exchange.attackEstimates[i].outcomes.lossStateDistribution;
    assert.equal(nav.outcomeCount,rows.length);
    assert.equal(nav.completeBodyDelivered,false);assert.equal(nav.grantsReadAccess,false);
    assert.equal(nav.navigationOnly,true);assert.equal(nav.trainingTruth,false);
    for(const entry of nav.outcomes){
      const row=pointer(original.value,entry.pointer);assert.deepEqual(row,rows[entry.outcomeIndex]);
      assert.equal(entry.casualtySelectionExampleCount,row.casualtySelectionExamples.length);
      assert.deepEqual(entry.fieldKeys,Object.keys(row));
    }
    for(const field of nav.exampleFieldDirectory){
      assert.notEqual(pointer(original.value,field.pointer),undefined);
      assert.equal(field.availableByExactRead,true);
      assert.equal(field.pointer.endsWith('/'+field.key),true);
    }
  }
  const nav=result.exchange.estimates[1].lossStateNavigation;
  for(const key of ['printedMovementCharacteristicBeforeInches','printedMovementCharacteristicAfterInches',
    'rangedContributionLosses','currentMeleeContributionLosses','missionMarkerControlConsequences','lostModels']){
    assert.ok(nav.exampleFieldDirectory.some(f=>f.key===key),'missing actual child '+key);
  }
  assert.equal(result.exchange.estimates[0].lossStateNavigation.exampleFieldDirectory.length,0,
    'C14 has no materialized casualty examples; do not borrow another attack\'s detail');
  const probability=JSON.parse(await fs.readFile(dir+'/806388d87d19e37dccdff042f4ee0e5aba482c44e0882239848c910d820fdf5a.json','utf8'));
  assert.ok(project(probability.value).attackLossStateNavigation,'same navigation for standalone attack_probability');
  for(const value of [undefined,null,[]]){
    const changed=structuredClone(original.value);
    if(value===undefined)delete changed.receipt.exchange.attackEstimates[0].outcomes.lossStateDistribution;
    else changed.receipt.exchange.attackEstimates[0].outcomes.lossStateDistribution=value;
    const actual=project(changed).exchange.estimates[0].lossStateNavigation;
    if(value===undefined||value===null)assert.equal(actual,undefined,'missing/null is not empty');
    else {assert.equal(actual.outcomeCount,0);assert.deepEqual(actual.exampleFieldDirectory,[]);}
  }
  assert.equal(await fs.readFile(dir+'/'+ref+'.json','utf8'),bytes);
  assert.deepEqual(original,JSON.parse(bytes));
  report.checks=['all real fire-zone attack outcome indexes and exact child paths preserved',
    'movement, weapons and current-control fields discoverable without delivering full example arrays',
    'standalone probability uses same projection; empty, absent and unmaterialized detail not fabricated',
    'navigation does not grant body-read access, recompute Native or approve strategy; original unchanged'];
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
