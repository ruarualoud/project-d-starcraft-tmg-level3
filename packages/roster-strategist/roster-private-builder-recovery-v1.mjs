import {ROSTER_BUDGET_CURRENT_GENERATION_POLICY} from './roster-budget-branch-query-v1.mjs';
// Constructive, read-only feedback for an author-selected legal private partial
// candidate, or the legal parent of its rejected edit. Uses the Native tool and selection
// protocol; never adopts a roster, substitutes a baseline or pages forever.
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {rosterWorkflowBindingsMatchV1} from './roster-decision-workflow-v1.mjs';
import {compileRosterWorkflowExperimentV1} from './roster-workflow-laboratory-v1.mjs';
const clone=structuredClone;
const factual=bindings=>Object.fromEntries(Object.entries(bindings??{}).filter(([key])=>key!=='plan'));
export async function projectRosterPrivateBuilderRecoveryV1({state,draft,readArtifact}){
  if(draft?.mode!=='editable')return null;
  // Latest actual authored audit only. Do not select a baseline by quality or
  // silently return to an older candidate after a new legal proposal.
  const audit=state.work.filter(w=>w.role==='roster_workflow_tool'&&w.status==='evidence_ready'
    &&w.inputs.request?.value?.operation==='builder_audit'&&w.resultRef
    &&rosterWorkflowBindingsMatchV1(factual(w.bindings),state.scope))
    .map(w=>({w,sequence:state.events.findLast(e=>e.type==='result_saved'&&e.workId===w.id)?.sequence??-1}))
    .sort((a,b)=>b.sequence-a.sequence)[0]?.w;
  const authority=audit?.inputs.request.value.builderCandidateAuthority;
  if(authority?.query?.operation!=='builder_audit')return null;
  const observed=(await readArtifact(audit.resultRef))?.value;
  if(observed?.operation!=='builder_audit'||observed.status!=='completed'
    ||!['legal','illegal'].includes(observed.receipt?.status))return null;
  const legal=observed.receipt.status==='legal';
  const number=legal?state.evidence.findIndex(e=>e.id==='tool:'+audit.id)+1:authority.query.baseEvidenceNumber;
  if(!Number.isSafeInteger(number)||number<=0)return null;
  if(legal&&(!(observed.receipt.summary?.mineralUnspent>0)
    ||hash(draft.candidateInput)===observed.receipt.candidateHash))return null;
  const entry=state.evidence[number-1];
  if(entry?.kind!=='tool_receipt'||!rosterWorkflowBindingsMatchV1(factual(entry.bindings),state.scope))return null;
  const baseline=await readArtifact(entry.artifactRef),candidate=baseline?.request?.candidateInput;
  if(baseline?.operation!=='builder_audit'||baseline.status!=='completed'||baseline.receipt?.status!=='legal'
    ||!candidate||hash(candidate)!==baseline.receipt.candidateHash
    ||['sideKey','factionRecordKey','scaleId','mineralBudget'].some(k=>candidate[k]!==draft.candidateInput[k]))return null;
  const scope=factual(state.scope),sourceCandidateHash=hash(candidate);
  const namespace='private-budget-recovery:'+ROSTER_BUDGET_CURRENT_GENERATION_POLICY+':'+hash({scope,sourceCandidateHash});
  const source={version:1,baselineEvidenceNumber:number,baselineArtifactRef:entry.artifactRef,sourceCandidateHash,
    trigger:legal?'legal_private_partial':'rejected_edit',auditWorkId:audit.id,auditResultRef:audit.resultRef,
    rejectedWorkId:legal?null:audit.id,rejectedResultRef:legal?null:audit.resultRef,authorWorkId:authority.sourceDecision.workId,
    choicesAdopted:false,strategyRankingPerformed:false};
  const workId=namespace+':budget';
  if(state.work.some(w=>w.id===workId))return {workId,source,work:[]};
  const work=compileRosterWorkflowExperimentV1({scope,namespace,evidenceDirectory:state.evidence,
    order:{orderId:'private-candidate-recovery-v1',
      purpose:'Expose Native-legal neighbours of the exact authored private partial candidate, or the selected legal parent of a rejected edit.',
      experimentScope:{kind:'rules_resource_check',decisionQuestion:'Which choices in one bounded Native Builder page are legal for this author-selected baseline?',
        decisionImpact:'Give the author constructive legality feedback, not a strategy ranking, forced edit or final acceptance.',
        participantUnitIds:[],scenarioDescription:'Read-only candidate enumeration; no scenario or match mutation.',
        stopPredicate:'Return one page. No automatic pagination or roster adoption.',collectScenarioExperience:false,hypothesisTest:null},
      scenarioAssumptions:[],stopAndReturnToModelWhen:'This page succeeds or its actual tool failure is returned.',
      steps:[{stepId:'budget',operation:'builder_branches',argumentsJson:JSON.stringify({generationPolicy:ROSTER_BUDGET_CURRENT_GENERATION_POLICY,startOffset:0,maximumEvaluations:24,maximumMutationDepth:5}),
        bindings:[{argumentPointer:'/candidateInput',fromStepId:'',fromEvidenceNumber:number,resultPointer:'/request/candidateInput'}],guards:[],
        publicReason:'The original audit remains unchanged. Enumerate options from this explicit legal baseline; the model must choose and explain any adoption.'}]}});
  for(const job of work)job.inputs.builderRecoverySource={source:'literal',value:source};
  return {workId,source,work};
}

export async function projectRosterPrivateBuilderOptionsV1({state,discovery,readArtifact}){
  if(!discovery)return null;
  const entry=state.evidence.find(e=>e.id==='tool:'+discovery.workId);
  if(!entry||!rosterWorkflowBindingsMatchV1(factual(entry.bindings),state.scope))return null;
  const value=await readArtifact(entry.artifactRef);
  if(value.operation!=='builder_branches'||value.status!=='completed'
    ||value.receipt?.sourceCandidateHash!==discovery.source.sourceCandidateHash)return null;
  const number=state.evidence.indexOf(entry)+1;
  return {version:1,source:discovery.source,evidenceNumber:number,artifactRef:entry.artifactRef,
    searchScope:clone(value.receipt.searchScope),strategyRankingPerformed:false,autoSelected:false,
    branches:value.receipt.branches.map((b,i)=>({branchId:b.branchId,mineralSpent:b.mineralSpent,
      mineralShortfall:b.mineralShortfall,exactBudget:b.exactBudget,steps:clone(b.steps),
      read:{evidenceNumber:number,pointer:`/receipt/branches/${i}/candidateInput`},
      selection:{sourceEvidenceNumber:number,branchId:b.branchId}})),
    instruction:'These are actual Native-legal options, NOT strategic recommendations. Read an exact candidate and explicitly select it with rosterBranchSelection plus your Plan if useful; the commit re-audits it. You may instead keep a legal partial baseline, propose different edits or request another bounded page. No exact branch in this page does not prove none exists. Do not count total capacity as remaining capacity or describe a third unit as a second.'};
}
