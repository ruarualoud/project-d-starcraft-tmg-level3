import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {compileActiveSandboxProviderArtifactV1} from '../packages/strategy-skills/active-sandbox-provider-artifact-v1.mjs';
const [source,out]=process.argv.slice(2);
const db=new DatabaseSync(source+'/exploration.sqlite',{readOnly:true});
const row=db.prepare('select record_json from sc_postgame_review_v2').all().map(x=>JSON.parse(x.record_json)).find(x=>x.role==='reflection'&&x.trialIndex===0);db.close();
const compile=o=>compileActiveSandboxProviderArtifactV1({observation:o,sessionId:'inventory-specific-gate',sessionBindingHash:'c'.repeat(64)});
const original=compile(row.observation),o=structuredClone(row.observation),payload=JSON.parse(o.content[0].text);
payload.observationLedger.toolResults.push({request:{kind:'attack_probability'},result:{seat:'player1',stateRevision:3,receipt:{status:'unknown',reason:'injected_specific_missing_measurement'}}});
o.content[0].text=JSON.stringify(payload);
const current=compile(o),index=current.nodes.find(n=>n.nodeType==='current-trial-measurement-inventory').content;
assert.equal(index.toolQueries.length,1);assert.equal(index.toolQueries[0].status,'unknown');
assert.equal(index.toolQueries[0].reason,'injected_specific_missing_measurement');
assert.equal(index.measurements.filter(m=>m.query.kind==='attack_probability').length,0);
assert.match(index.missingQueryMeaning,/not_in_this_ledger/);
const result={status:'passed',scope:'Only ad-hoc tool query inventory and actual provider node; no replay of the passed full handoff gate.',
 realModelCalls:0,newNativeActions:0,queryKind:index.toolQueries[0].query.kind,originalPromptBytes:Buffer.byteLength(JSON.stringify(original.nodes))};
await fs.writeFile(out+'/inventory-green.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
