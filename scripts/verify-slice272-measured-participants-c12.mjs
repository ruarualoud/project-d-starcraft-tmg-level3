// Reproduce B's real matched Native pair being misreported as missing_participant.
// No model, Native execution or production writes; use the production reference closure.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {projectRosterMeasurementConfigurationInputsV1 as project} from '../packages/roster-strategist/roster-measurement-configuration-v1.mjs';
import {projectRosterEvidenceReferenceClosureV1 as resolveReferences} from '../packages/roster-strategist/roster-workflow-evidence-lineage-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const results=['cfadad28c8d9b43346dc783211286aedb8ae9f19566bcc465549281badd18d4e','24693f932b0cb2d75ecb4c1474cc20ffb306415aafecb89fef6bb692764d740e'];
const records=results.map(ref=>{const w=state.work.find(w=>w.resultRef===ref);assert.ok(w);const e=state.evidence.find(e=>e.id==='tool:'+w.id);assert.ok(e);return e;});
const assignment={role:'roster_workflow_strategy_decision',inputs:{sourceDirectory:{source:'literal',value:{entries:records.map(e=>({sourceEvidenceId:e.id}))}}}};
const originals=new Map();
const get=async ref=>{if(!originals.has(ref))originals.set(ref,JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8')));return structuredClone(originals.get(ref));};
const run=async mutate=>{const inputs=await project({assignment,state,resolveReferences,readArtifact:async ref=>{const v=await get(ref);if(mutate&&records.some(e=>e.artifactRef===ref))mutate(v);return v;}});return inputs.measurementConfigurations.value;};
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const matrix=await run(),pair=records.map(e=>matrix.measurements.find(m=>m.sourceEvidenceId===e.id));
  assert.deepEqual(pair.map(m=>m.configurationStatus),['resolved','resolved'],'Native matched BOTH armies but projection searches the friendly attacker only');
  assert.ok(pair.every(m=>m.units.some(u=>u.unitInstanceId==='player2-raptor')&&m.units.some(u=>u.unitInstanceId==='marauder-1')));
  const comparison=matrix.comparisons.find(c=>c.left===pair[0].evidenceNumber&&c.right===pair[1].evidenceNumber);
  assert.ok(comparison);const target=comparison.unitChanges.find(c=>c.unitInstanceId==='marauder-1');
  assert.deepEqual(target.roles,['target']);assert.deepEqual(target.changedFields,['upgrades']);
  assert.equal(comparison.unitChanges.find(c=>c.unitInstanceId==='player2-raptor').configurationEqual,true);
  assert.deepEqual(target.onlyLeftUpgrades,(await get(records[0].artifactRef)).participantConfigurationCheck.actualConfigurations.find(u=>u.unitInstanceId==='marauder-1').upgrades);
  assert.deepEqual(target.onlyRightUpgrades,(await get(records[1].artifactRef)).participantConfigurationCheck.actualConfigurations.find(u=>u.unitInstanceId==='marauder-1').upgrades);
  assert.ok(pair.every(m=>m.configurationSource.pointer==='/participantConfigurationCheck/actualConfigurations'));
  report.checks.push('Real pair: enemy attacker and friendly target resolved; exact defender upgrade delta delivered');
  for(const [name,mutate]of [
    ['context mismatch',v=>{v.participantConfigurationCheck.contextRef='wrong-context';}],
    ['branch mismatch',v=>{v.participantConfigurationCheck.baseStateHash='wrong-branch';}],
    ['source mismatch',v=>{v.participantConfigurationCheck.sourceStateHash='wrong-source';}],
    ['duplicate identities',v=>{v.participantConfigurationCheck.actualConfigurations.push(structuredClone(v.participantConfigurationCheck.actualConfigurations[0]));}],
    ['expected-only is not actual',v=>{v.participantConfigurationCheck.actualConfigurations=[];}],
    ['own-only cannot prove enemy',v=>{v.participantConfigurationCheck.configurationScope='own_candidate_only';}],
  ]){
    const changed=await run(mutate);
    assert.ok(records.every(e=>changed.measurements.find(m=>m.sourceEvidenceId===e.id).configurationStatus!=='resolved'),name);
    assert.equal(changed.comparisons.some(c=>c.left===pair[0].evidenceNumber&&c.right===pair[1].evidenceNumber),false,name+' must not become an accepted pair');
    report.checks.push(name+' stays unavailable, no guessed fallback');
  }
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.actualPair=pair;report.upgradeDifferences=target;
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-measured-participants-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,status:report.status,checks:report.checks,error:report.error}));
