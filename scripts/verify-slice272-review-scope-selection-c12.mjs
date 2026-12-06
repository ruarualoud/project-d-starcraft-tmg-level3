// Actual B reviewer: quote-only sources became audit rows and invented numeric keys.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {prepareRosterComparisonQuoteRequestV1,projectRosterComparisonQuoteOutputV1} from '../packages/roster-strategist/roster-comparison-quote-selection-v1.mjs';
import {projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {rosterComparisonPremiseProtocolErrorsV1,assessRosterComparisonPremisesV1} from '../packages/roster-strategist/roster-comparison-premises-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const get=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const request=await get('04c0cdc48e63d9d9aa7d507d7d42fd888419fb6aaab92d10776c10dffe6745e3');
const reply=await get('4b19b7cf82a2f8b59db4d0e2d9563f8252696669a826c65e779b1d0a6994a4e9');
const work=state.work.find(w=>w.operationState?.correction?.originalReplyRef==='4b19b7cf82a2f8b59db4d0e2d9563f8252696669a826c65e779b1d0a6994a4e9');
const premise=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.comparisonPremises.value;
const report={providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const old=projectRosterComparisonQuoteOutputV1({request,output:reply.output});
  assert.deepEqual(old.errors,[]);
  const errors=rosterComparisonPremiseProtocolErrorsV1({contract:premise,audit:old.output.premiseAudit});
  assert(errors.some(e=>e.code==='comparison_premise_coverage'));
  assert(errors.some(e=>e.code==='comparison_premise_source_invalid'));
  const fresh={...request,promptNodes:request.promptNodes.filter(n=>n.kind!=='comparison_quote_selection'),
    responseFormat:request.strategyRepairState.originalResponseFormat};
  const next=prepareRosterComparisonQuoteRequestV1(fresh);
  const node=next.promptNodes.find(n=>n.kind==='comparison_quote_selection');
  const rows=next.responseFormat.schema.properties.premiseAudit.properties.rows;
  assert.deepEqual(rows.items.properties.premiseId.enum,premise.premises.map(p=>p.premiseId),
    'Production response schema must select only actual audit premises, never quote-only context');
  assert.equal(rows.items.properties.numericAssertions.maxItems,0,'No measured-comparison keys exist in this request');
  assert.equal(node.premiseSelectionVersion,1);
  assert.deepEqual(node.allowedComparisonKeys,[]);
  assert(node.sources.filter(s=>s.origin.startsWith('/value/')).every(s=>s.usage==='tradeoff_quote_only'));
  assert(projectRosterComparisonQuoteOutputV1({request:next,output:reply.output}).errors.length,
    'Invalid paid reply is not silently filtered or granted source bindings');
  // Inject a correctly scoped *rejection*, not an accepted decision or new model evidence.
  const scoped=structuredClone(reply.output);
  scoped.premiseAudit.rows=scoped.premiseAudit.rows.filter(r=>node.allowedPremiseIds.includes(r.premiseId));
  for(const row of scoped.premiseAudit.rows)row.numericAssertions=[];
  const projected=projectRosterComparisonQuoteOutputV1({request:next,output:scoped});
  assert.deepEqual(projected.errors,[]);assert.deepEqual(projected.output.checks,reply.output.checks);
  assert.deepEqual(projected.output.premiseAudit.rows,scoped.premiseAudit.rows);
  const assessed=assessRosterComparisonPremisesV1({contract:premise,audit:projected.output.premiseAudit,checks:projected.output.checks});
  assert.deepEqual(assessed.errors,[]);assert.equal(assessed.accepted,false,'A valid reviewer rejection still returns to its author');
  const duplicate=structuredClone(scoped);duplicate.premiseAudit.rows[0]=structuredClone(duplicate.premiseAudit.rows[1]);
  assert(rosterComparisonPremiseProtocolErrorsV1({contract:premise,audit:duplicate.premiseAudit}).some(e=>e.code==='comparison_premise_coverage'));
  // A measured comparison, when actually supplied, remains selectable and arithmetic-checked.
  const measured=structuredClone(fresh),mc=measured.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.comparisonPremises.value;
  mc.comparisons=[{comparisonKey:'e1:evaluatedQuery',evidenceNumber:1,sourceCurrent:true,meaningStatus:'observed',query:{satisfied:true}}];
  const bound=prepareRosterComparisonQuoteRequestV1(measured);
  assert.deepEqual(bound.responseFormat.schema.properties.premiseAudit.properties.rows.items.properties.numericAssertions.items.properties.comparisonKey.enum,['e1:evaluatedQuery']);
  const contradiction=structuredClone(scoped);contradiction.premiseAudit.rows[0]={...contradiction.premiseAudit.rows[0],verdict:'supported',evidenceNumbers:[1],numericAssertions:[{comparisonKey:'e1:evaluatedQuery',claimedSatisfied:false}]};
  assert(rosterComparisonPremiseProtocolErrorsV1({contract:mc,audit:contradiction.premiseAudit}).some(e=>e.code==='comparison_premise_numeric_contradiction'));
  const recovery=projectRosterWorkflowFeedbackRecoveryV1({work,reply,request});
  assert.equal(recovery?.repairKind,'comparison_review_scope_selection');assert.equal(recovery.additionalInvalidResultLimit,1);
  assert.equal(recovery.historyReset,false);assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work,reply,request:next}),null);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.originalFailure=errors.map(e=>e.code);report.originalReplyPreserved=true;
  report.rejectionPreserved=true;report.strategyImprovementProven=false;
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-review-scope-selection-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
