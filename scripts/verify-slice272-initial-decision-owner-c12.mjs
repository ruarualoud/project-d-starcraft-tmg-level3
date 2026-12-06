// Reproduce the product's initial Teach -> designer bypass. Saved sources are
// read-only. Synthetic author records test routing, not strategy or paid calls.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {progressRosterProductComparisonV1,loadRosterProductHypothesisChallengeV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {rosterComparisonRedesignContractV1,projectRosterComparisonDesignHandoffV1,resolveRosterComparisonDesignRequestV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {rosterComparisonPurposeFromProposalV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const dir=base+'/workspace/decision-workflows/native-design-owner-c12';
const original=await fs.readFile(dir+'/workflow.json','utf8'),savedState=JSON.parse(original);
const read=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const request=JSON.parse(await fs.readFile(base+'/request-207.json','utf8')).request;
const prior=request.promptNodes.find(n=>n.kind==='comparison_redesign_contract');
const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const teacher=savedState.work.find(w=>w.id===prior.cycleId+':teach');
const state={...savedState,work:[structuredClone(teacher)]},draft=await read(state.draftRef);
const cycle={id:prior.cycleId,challengeReady:true,teacherWorkId:teacher.id,comparisonPurposeWorkId:null,
  comparisonPurposeReady:false,comparisonResolved:false,comparisonStopped:false,comparisonDesignRevision:0};
const out=await fs.mkdtemp(root+'/build/slice272-initial-owner-c12-');
const report={status:'running',checks:[],providerCalls:0,nativeActions:0,originalWrites:0,syntheticInjectionsNotStrategyProof:true};
try{
  const queued=[],reviews=[],run={readArtifact:read,requestDecision:async x=>queued.push(x),
    requestStrategicComparisonDesign:()=>assert.fail('initial Teach must not commission a designer before the strategic owner'),
    requestComparisonDecisionValueReview:async x=>{reviews.push(x);return {scheduled:['synthetic-review-route']};}};
  const scheduled=await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:true});
  assert.equal(queued.length,1);assert.deepEqual(scheduled.scheduled,[queued[0].id]);
  assert.equal(queued[0].inputs.initialComparisonQuestion.value.teacherResultRef,teacher.resultRef);
  await progressRosterProductComparisonV1({run,state:{...state,work:[...state.work,{...queued[0],role:'roster_workflow_strategy_decision',status:'ready'}]},draft,cycle,allowDecision:true});
  assert.equal(queued.length,1,'no duplicate owner while waiting');
  report.checks.push('first question belongs to strategy author; real teacher source retained; pending owner not duplicated');
  const catalogue=await read(assignment.inputs.currentToolCapabilities.artifactRef);
  const challenge=await loadRosterProductHypothesisChallengeV1({state,draft,readArtifact:read});
  const ownerAssignment={kind:'workflow_role_assignment',workId:queued[0].id,role:'roster_workflow_strategy_decision',scope:state.scope,
    inputs:{...queued[0].inputs,wholeDraft:{source:'literal',value:draft},
      currentToolCapabilities:{source:'literal',value:catalogue},strategicHypothesisChallenge:{source:'literal',value:challenge}}};
  const contract=rosterComparisonRedesignContractV1(ownerAssignment);
  assert.equal(contract.phase,'initial');assert.equal(contract.purposeWorkId,null);assert.equal(contract.designRevision,0);
  assert.equal(contract.teacherResultRef,teacher.resultRef);
  const proposal=JSON.parse(await fs.readFile(base+'/reply-207.json','utf8')).output.operation.request;
  const purpose=rosterComparisonPurposeFromProposalV1(await read(prior.purposeResultRef));
  const t=purpose.decisionTest,m=t.measurements[0];
  proposal.decisionPolicy={...proposal.decisionPolicy,version:2,criterion:{
    measurement:{toolOperation:m.toolOperation,queryKind:m.queryKind,observable:m.observable,valueType:m.valueType,unit:m.unit},
    intent:t.comparisonRule.intent,minimumDifference:0,thresholdRationale:'Synthetic routing fixture, not a real preference.',
    hypothesis:t.hypothesis,controlledConditions:t.controlledConditions,endpoint:m.endpoint,decisionUse:t.decisionUse,claimBoundary:t.claimBoundary}};
  const decision={disposition:'retain',mutation:null,strategicChanges:[],nextInvestigation:null,workflowBlocker:null,
    comparisonClosureRequest:null,comparisonDesignRequest:proposal,evidenceNumbers:proposal.evidenceNumbers};
  const handoff=projectRosterComparisonDesignHandoffV1({contract,decision,replyRef:'synthetic-reply'});
  assert.equal(handoff.phase,'initial');assert.equal(handoff.teacherResultRef,teacher.resultRef);
  const artifacts=new Map([
    ['synthetic-result',{value:{originalReplyRef:'synthetic-reply',decisions:[decision],comparisonDesignHandoff:handoff}}],
    ['synthetic-request',{promptNodes:[ownerAssignment,contract]}],
    ['synthetic-outcome',{applied:false,status:'retain',acceptanceGranted:false}],
  ]);
  const readArtifact=ref=>artifacts.has(ref)?Promise.resolve(artifacts.get(ref)):read(ref);
  const author={...queued[0],role:'roster_workflow_strategy_decision',status:'evidence_ready',draftRevision:draft.revision,
    bindings:state.scope,resultRef:'synthetic-result',draftOutcomeRef:'synthetic-outcome',
    operationState:{calls:[{requestRef:'synthetic-request',replyRef:'synthetic-reply'}]}};
  const current={...state,work:[teacher,author]};
  const source=await resolveRosterComparisonDesignRequestV1({state:current,cycle,readArtifact});
  assert.equal(source.phase,'initial');assert.equal(source.designRevision,1);assert.equal(source.purposeWorkId,null);
  await progressRosterProductComparisonV1({run:{...run,readArtifact},state:current,draft,cycle,allowDecision:true});
  assert.equal(reviews.length,1,'owner question still needs value review, not direct execution');
  const forged=structuredClone(current);forged.work[0].resultRef='synthetic-changed-teach';
  assert.equal(await resolveRosterComparisonDesignRequestV1({state:forged,cycle,readArtifact}),null);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),original);
  report.checks.push('initial source has actual owner/request/reply/outcome lineage; changed teacher rejected; value gate precedes design');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
