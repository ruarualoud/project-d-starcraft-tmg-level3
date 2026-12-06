// Reproduce the actual A duplicate-predicate dead end; no provider or Native calls.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {prepareRosterAuthorCommandV1,projectRosterAuthorCommandV1} from '../packages/roster-strategist/roster-workflow-author-command-v1.mjs';
import {rosterAuthorOriginalQuestionCoverageErrorV1} from '../packages/roster-strategist/roster-author-question-contract-v1.mjs';
import {rosterDecisionInvestigationErrorV1} from '../packages/roster-strategist/roster-workflow-fact-inquiry-v1.mjs';
import {projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const get=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const request=await get('faeed3bace51ffb951bf1bc27471faa64a1ed1ef35b4052e7633eab4f892864a');
const reply=await get('9c2e04dd1d99220a7a747197ca6d5dbac585f0016d9ea35b8d1ac6eaf177b056');
const work=state.work.find(w=>w.operationState?.correction?.originalReplyRef==='9c2e04dd1d99220a7a747197ca6d5dbac585f0016d9ea35b8d1ac6eaf177b056');
const report={providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const old=projectRosterAuthorCommandV1({request,output:reply.output});assert.deepEqual(old.errors,[]);
  const assigned=request.promptNodes.find(n=>n.kind==='author_original_question_contract');
  const oldError=rosterAuthorOriginalQuestionCoverageErrorV1({contract:assigned,decision:old.output.decisions[0]});
  assert.equal(oldError.code,'author_original_question_coverage');assert.equal(oldError.duplicateQuestions.length,1);
  const fresh={...request,responseFormat:request.strategyRepairState.originalResponseFormat,
    promptNodes:request.promptNodes.filter(n=>n.kind!=='strategy_semantic_repair').map(n=>n.kind==='local_contract_feedback'
      ?{...n,originalOutput:request.strategyRepairState.originalOutput}:n)};
  const next=prepareRosterAuthorCommandV1(fresh);
  assert(next.responseFormat.schema.properties.questionMerges,'The source contract must offer an explicit merge, not an impossible preserve/delete correction');
  const node=next.promptNodes.find(n=>n.kind==='strategy_semantic_repair');
  assert.equal(node.questionMergeVersion,2);assert(node.duplicateQuestionGroups.some(g=>g.questionNumbers.join(',')==='6,17'));
  // Model-authored fixture, not a production reply: unresolved stays unresolved.
  const merged=structuredClone(reply.output),q=merged.questionUpdates.find(q=>q.questionNumber===6);
  merged.questionUpdates=[];merged.questionMerges=[{questionNumbers:[6,17],classification:q.classification,
    publicReason:q.publicReason,evidenceNumbers:q.evidenceNumbers}];
  merged.decision.nextInvestigation.questionNumbers=[17];
  merged.decision.nextInvestigation.proofContract.obligations=merged.decision.nextInvestigation.proofContract.obligations.filter(o=>o.questionNumber===17);
  const result=projectRosterAuthorCommandV1({request:next,output:merged});assert.deepEqual(result.errors,[]);
  const decision=result.output.decisions[0];assert.equal(decision.dataQuestions.length,old.output.decisions[0].dataQuestions.length-1);
  assert.equal(rosterAuthorOriginalQuestionCoverageErrorV1({contract:assigned,decision}),null);
  assert.equal(rosterDecisionInvestigationErrorV1(decision,{requiredProofContractVersion:1}),null);
  assert.deepEqual(decision.nextInvestigation.questionNumbers,[6]);assert.equal(decision.nextInvestigation.proofContract.obligations[0].questionNumber,6);
  assert.equal(decision.dataQuestions[5].classification,'necessary_fact');
  assert(result.projection.some(p=>p.rule==='model_authored_exact_question_merge_v1'&&p.sourceQuestionNumbers.join(',')==='6,17'&&p.originals.length===2));
  assert.deepEqual(decision.dataQuestions.slice(0,5),old.output.decisions[0].dataQuestions.slice(0,5));
  assert.equal(decision.mutation,null);
  const bad=structuredClone(merged);bad.questionMerges[0].questionNumbers=[6,7];
  assert(projectRosterAuthorCommandV1({request:next,output:bad}).errors.length,'Different predicates may not merge');
  const both=structuredClone(merged);both.questionUpdates=[q];
  assert(projectRosterAuthorCommandV1({request:next,output:both}).errors.length,'Conflicting write operations must not depend on order');
  const duplicate=structuredClone(merged);duplicate.questionMerges[0].questionNumbers=[6,6];
  assert(projectRosterAuthorCommandV1({request:next,output:duplicate}).errors.length);
  const overlap=structuredClone(merged);overlap.questionMerges.push(structuredClone(overlap.questionMerges[0]));
  assert(projectRosterAuthorCommandV1({request:next,output:overlap}).errors.length);
  const obligations=structuredClone(merged);obligations.decision.nextInvestigation=structuredClone(reply.output.decision.nextInvestigation);
  assert(projectRosterAuthorCommandV1({request:next,output:obligations}).errors.some(e=>e.code==='author_command_merged_investigation_duplicate'),
    'Host must not choose between distinct proof obligations for merged identities');
  const declined=structuredClone(reply.output);declined.questionMerges=[];declined.questionUpdates=[];
  const notMerged=projectRosterAuthorCommandV1({request:next,output:declined});assert.deepEqual(notMerged.errors,[]);
  assert(rosterAuthorOriginalQuestionCoverageErrorV1({contract:assigned,decision:notMerged.output.decisions[0]}));
  const conflicting=structuredClone(next);conflicting.strategyRepairState.originalOutput.decisions[0].dataQuestions[16].classification='decided_here';
  const conflictResult=projectRosterAuthorCommandV1({request:conflicting,output:merged});assert.deepEqual(conflictResult.errors,[]);
  assert.equal(conflictResult.output.decisions[0].dataQuestions[5].classification,'necessary_fact','Only the explicit author classification resolves a conflict');
  const read=structuredClone(merged);read.action='read';read.decision=null;
  assert(projectRosterAuthorCommandV1({request:next,output:read}).errors.length,'Read cannot perform ledger mutation');
  const recovery=projectRosterWorkflowFeedbackRecoveryV1({work,reply,request});
  assert.equal(recovery?.repairKind,'author_exact_question_merge');assert.equal(recovery.additionalInvalidResultLimit,1);
  assert.equal(recovery.historyReset,false);assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work,reply,request:next}),null);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.originalFailure=oldError.code;report.provenancePreserved=true;report.strategyImprovementProven=false;
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-author-ledger-merge-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
