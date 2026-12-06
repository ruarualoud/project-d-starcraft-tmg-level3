// Reproduce actual A closure reviewer rewriting quotes on three repairs.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {prepareRosterStrategyRepairRequestV1,projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {rosterComparisonPremiseProtocolErrorsV1} from '../packages/roster-strategist/roster-comparison-premises-v1.mjs';
import {projectSchemaOwnedChildFieldsV1} from '../packages/structured-generation/schema-owned-field-projection-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const get=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const request=await get('ead414470d77d7110b63541a15fe24012151c57b66c0f6613537c56cfe5476a0');
const reply=await get('54d30c4a1fb0c514b207ad6b2c632e1197a09e516b8ba2eb7c59a6334253c7a0');
const work=state.work.find(w=>w.operationState?.correction?.originalReplyRef==='54d30c4a1fb0c514b207ad6b2c632e1197a09e516b8ba2eb7c59a6334253c7a0');
const original=projectSchemaOwnedChildFieldsV1(request.promptNodes.find(n=>n.kind==='local_contract_feedback').originalOutput,
  request.responseFormat.schema).output;
const premise=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.comparisonPremises.value;
const report={providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  assert(rosterComparisonPremiseProtocolErrorsV1({contract:premise,audit:original.premiseAudit})
    .some(e=>e.code==='comparison_tradeoff_quote_not_authored'));
  const next=prepareRosterStrategyRepairRequestV1(request);
  const node=next.promptNodes.find(n=>n.kind==='comparison_quote_selection');
  assert(node,'Actual wrong-quote feedback must use source selection, not ask for another full verbatim copy');
  const schema=next.responseFormat.schema.properties.premiseAudit.properties.tradeoff.properties;
  assert(schema.retainedSourceNumbers&&schema.foregoneSourceNumbers);assert(!schema.retainedComponentQuotes);
  const selectedRetained=node.sources.find(s=>s.origin==='/request/selectedOption:1');
  const selectedForegone=node.sources.find(s=>s.origin==='/request/declinedAlternative:1');
  assert(selectedRetained&&selectedForegone);
  const output=structuredClone(original),before=structuredClone(output.premiseAudit);
  delete output.premiseAudit.tradeoff.retainedComponentQuotes;delete output.premiseAudit.tradeoff.foregoneBenefitQuotes;
  output.premiseAudit.tradeoff.retainedSourceNumbers=[selectedRetained.number];
  output.premiseAudit.tradeoff.foregoneSourceNumbers=[selectedForegone.number];
  const mapped=projectRosterStrategyRepairOutputV1({request:next,output});assert.deepEqual(mapped.errors,[]);
  assert.deepEqual(mapped.output.premiseAudit.rows,before.rows);assert.deepEqual(mapped.output.checks,original.checks);
  assert.equal(mapped.output.premiseAudit.tradeoff.verdict,before.tradeoff.verdict);
  assert.equal(mapped.output.premiseAudit.tradeoff.publicReason,before.tradeoff.publicReason);
  assert.deepEqual(mapped.output.premiseAudit.tradeoff.retainedComponentQuotes,[selectedRetained.text]);
  assert.deepEqual(mapped.output.premiseAudit.tradeoff.foregoneBenefitQuotes,[selectedForegone.text]);
  assert(!rosterComparisonPremiseProtocolErrorsV1({contract:premise,audit:mapped.output.premiseAudit})
    .some(e=>e.code==='comparison_tradeoff_quote_not_authored'));
  const invalid=structuredClone(output);invalid.premiseAudit.tradeoff.retainedSourceNumbers=[node.sources.length+1];
  assert(projectRosterStrategyRepairOutputV1({request:next,output:invalid}).errors.length);
  assert.equal(projectRosterStrategyRepairOutputV1({request:next,output:reply.output}).output,null,'Old rewritten quotes never gain automatic bindings');
  const fresh=structuredClone(request);fresh.promptNodes=fresh.promptNodes.filter(n=>n.kind!=='local_contract_feedback');
  assert(prepareRosterStrategyRepairRequestV1(fresh).promptNodes.some(n=>n.kind==='comparison_quote_selection'),
    'Fresh reviewers use the same source-selection contract');
  const recovery=projectRosterWorkflowFeedbackRecoveryV1({work,reply,request});
  assert.equal(recovery?.repairKind,'comparison_quote_selection');assert.equal(recovery.additionalInvalidResultLimit,1);
  assert.equal(recovery.historyReset,false);assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work,reply,request:next}),null);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.sourceCount=node.sources.length;report.originalRejectionsPreserved=true;report.originalReplyUnchanged=true;
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-review-quote-selection-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
