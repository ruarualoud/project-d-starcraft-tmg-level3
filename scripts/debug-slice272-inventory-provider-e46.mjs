// Regression for the actual Product request reaching conflicting Provider roles.
// Reuses the saved Product handoff; no workflow replay, credentials or network.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {projectRosterProviderInstructionsV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {encodeRosterProviderInputV1} from '../packages/roster-strategist/roster-prompt-evidence-encoding-v1.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dir=await fs.mkdtemp(path.join(root,'build/slice272-inventory-provider-e46-'));
const source='build/slice272-inventory-claims-e46-91c1Wp/request.json';
const request=JSON.parse(await fs.readFile(path.join(root,source),'utf8'));
const result={source,realProviderCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try {
  const instructions=projectRosterProviderInstructionsV1({request,runKind:'decision_workflow'});
  const wire=encodeRosterProviderInputV1(request);
  await fs.writeFile(path.join(dir,'provider-input.json'),JSON.stringify({instructions,input:JSON.parse(wire.input),responseFormat:request.responseFormat},null,2));
  assert.match(instructions,/inventory assertion extractor/i,'Inventory extractor must replace the strategic reviewer instruction');
  assert.doesNotMatch(instructions,/Answer every supplied obligation|Evaluate meaningful strategic alternatives/,
    'Extractor must not also be told to produce reviewer checks or choose strategy');
  result.checks.push('saved Product request has one extraction-only Provider responsibility');
  const input=JSON.parse(wire.input);
  assert.equal(Object.hasOwn(input,'inventoryVerificationState'),false);
  assert.equal(input.promptNodes.some(n=>n.kind==='builder_audit_numeric_facts'),false);
  assert.ok(input.promptNodes.some(n=>n.kind==='inventory_claim_extraction'));
  assert.ok(request.inventoryVerificationState.values);
  assert.equal(Object.hasOwn(request.responseFormat.schema.properties,'checks'),false);
  result.checks.push('Host Native values remain local; schema requests extraction, not verdicts');
  const repair=structuredClone(request);
  repair.promptNodes.find(n=>n.kind==='inventory_claim_extraction').repair={errors:[{code:'inventory_passage_coverage'}]};
  assert.equal(projectRosterProviderInstructionsV1({request:repair}),instructions);
  result.checks.push('local extraction repair keeps the same Provider role');
  result.status='passed';
} catch(error) {result.status='failed';result.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(dir,'result.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify({directory:dir,...result}));
