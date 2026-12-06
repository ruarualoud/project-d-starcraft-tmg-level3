// Actual204-206: comparison commands still received the broad legacy envelope;
// mixed errors disabled the already-implemented exclusive-operation compiler.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {prepareRosterComparisonControlCommandV1,projectRosterComparisonControlCommandV1} from '../packages/roster-strategist/roster-comparison-control-command-v1.mjs';
import {rosterComparisonRedesignErrorsV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const request=(await read(base+'/request-206.json')).request;
const output=(await read(base+'/reply-206.json')).output;
const state=await read(base+'/workspace/decision-workflows/native-design-owner-c12/workflow.json');
const stopped=state.work.find(w=>w.id.endsWith(':source-owned-resource:v1'));
// Next-request compiler input from the actually stopped206, not request206's
// feedback about incomplete205. Neither stored request nor reply is modified.
const next=structuredClone(request);
Object.assign(next.promptNodes.find(n=>n.kind==='local_contract_feedback'),{
  originalOutput:output,errors:stopped.operationState.correction.errors,
  originalReplyRef:stopped.operationState.correction.originalReplyRef});
const out=await fs.mkdtemp(root+'/build/slice272-comparison-command-entry-c12-');
const report={status:'running',checks:[],providerCalls:0,nativeActions:0,originalWrites:0};
try{
  const command=prepareRosterComparisonControlCommandV1(next);
  assert.ok(command,'actual mixed preflight error must use existing typed comparison command');
  assert.equal(command.responseFormat.schema.properties.decisions,undefined);
  const p=output.decisions[0];
  const wire={action:'operate',publicReason:'Synthetic explicit operation selecting the saved redesign, not approval.',
    reads:[],catalogueQueries:[],questionUpdates:[],newQuestions:[],evidenceNumbers:p.evidenceNumbers,
    alternatives:p.alternatives,operation:{kind:'redesign',request:p.comparisonDesignRequest}};
  const mapped=projectRosterComparisonControlCommandV1({request:command,output:wire});
  assert.deepEqual(mapped.errors,[]);const d=mapped.output.decisions[0];
  assert.equal(d.disposition,'retain');assert.equal(d.nextInvestigation,null);assert.equal(d.mutation,null);
  assert.deepEqual(d.dataQuestions,command.strategyRepairState.originalOutput.decisions[0].dataQuestions);
  const errors=rosterComparisonRedesignErrorsV1({contract:request.promptNodes.find(n=>n.kind==='comparison_redesign_contract'),decision:d});
  assert.ok(errors.some(e=>e.code==='comparison_opportunity_phase_mismatch'),'Any still needs concrete author phase; command is not factual approval');
  assert.ok(!errors.some(e=>e.code==='comparison_redesign_requires_scoped_control_request'));
  report.checks.push('actual mixed error reaches typed command; preserves full ledger; mechanical no-edit envelope is compiled, source error still blocks');
  const fresh=structuredClone((await read(base+'/request-204.json')).request);
  const prior=(await read(base+'/reply-203.json')).output;
  // Actual accepted normalized decision, not a synthetic history or new model answer.
  const recovery=projectRosterWorkflowFeedbackRecoveryV1({work:stopped,request,reply:{output}});
  assert.equal(recovery?.repairKind,'comparison_command_entry');assert.equal(recovery.additionalInvalidResultLimit,1);
  assert.equal(recovery.historyReset,false);
  assert.notEqual(projectRosterWorkflowFeedbackRecoveryV1({work:stopped,request:command,reply:{output}})?.repairKind,'comparison_command_entry');
  const src=state.work.find(w=>w.id==='product:strategy-hypothesis:v1:a8d913e6ec452ca2d6d6:decision-value:da550b07272c3d8e8023:decision');
  const accepted=await read(base+'/workspace/decision-workflows/native-design-owner-c12/artifacts/'+src.resultRef+'.json');
  const assignment=fresh.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  assignment.inputs.priorAuthorDecision={source:'evidence',id:'role:'+src.id,value:accepted.value.decisions[0]};
  assignment.inputs.comparisonControlSeed={source:'literal',value:{originalReplyRef:accepted.value.originalReplyRef}};
  const first=prepareRosterComparisonControlCommandV1(fresh);
  assert.ok(first,'fresh source-bound author must use same typed operation before a formatting failure');
  assert.deepEqual(first.strategyRepairState.originalOutput.decisions[0].dataQuestions,accepted.value.decisions[0].dataQuestions);
  const ordinary=structuredClone(fresh);ordinary.promptNodes=ordinary.promptNodes.filter(n=>!['comparison_redesign_contract','comparison_closure_contract'].includes(n.kind));
  assert.equal(prepareRosterComparisonControlCommandV1(ordinary),null);
  report.checks.push('fresh author uses actual prior ledger with typed choices; unrelated decision unchanged; exact old-wire stop allows one versioned recovery, new wire cannot renew it');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
