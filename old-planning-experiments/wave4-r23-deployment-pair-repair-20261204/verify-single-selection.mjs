import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
import {performance} from 'node:perf_hooks';

const here = import.meta.dirname;
const old = path.resolve(here,'../wave4-r23-raptor-intervention-20261204');
const gate = path.resolve(here,'../wave4-r23-deployment-reachability-20261204');
const packages = path.resolve(here,'../wave4-offline-resume-20261204/planner-checkpoint/packages');
const load = file => import(path.join(packages,file));
const {hashStarcraftTmgContract:hash} = await load('authoritative-engine/referee-crypto-v1.mjs');
const {decodeStarcraftTmgLiveDecisionRecordV1:decode,createSqliteStarcraftTmgLiveDecisionStoreV1:sqlite} = await load('online-agent-session/sqlite-live-decision-store-v1.mjs');
const {createStarcraftTmgLiveFlashDecisionPortV1:port,selectStarcraftTmgPlannerLocalReplayAttemptV1:localReplay} = await load('online-agent-session/live-flash-decision-port-v1.mjs');
const {boundDeploymentRows:bind} = await load('online-agent-session/bound-deployment-review-v2.mjs');
const {firstDeploymentFacts,firstDeploymentFactsVersion} = await load('online-agent-session/deployment-first-plan-facts-v1.mjs');
const {singleDeploymentSelectionVersion:deploymentPairVersion, deploymentPairOptions} = await load('online-agent-session/deployment-pair-submission-v2.mjs');
const read = async name => JSON.parse(await fs.readFile(name));
const unzip = async name => JSON.parse(gunzipSync(await fs.readFile(name)));
const forbidden = [];
const forbid = name => () => { forbidden.push(name); throw Error(name); };
globalThis.fetch = forbid('network');
function query(file,sql) {
  const db = new DatabaseSync(file,{readOnly:true});
  try { return db.prepare(sql).all(); } finally { db.close(); }
}
function control(original,table,row) {
  const alt = table.placements.find(a => a.unitId !== row.unitId);
  const zealot = row.modelCount > alt.modelCount;
  const preferred = row.facts.find(f => f.kind === (zealot ? 'models_deployed' :
    table.observation.kind === 'target_reachability' ? 'opponent_contact' : 'remaining_supply'));
  const competing = alt.facts.find(f => f.kind === (zealot ? 'remaining_supply' : 'models_deployed'));
  const observed = table.observation.observedFactRef;
  const purpose = zealot ? 'Prioritize putting more models on the table.' :
    table.observation.kind === 'target_reachability' ? 'Prioritize preventing this tested contact.' : 'Prioritize preserving reserve supply.';
  const result = structuredClone(original);
  result.recommendedCandidateId = row.candidateId;
  result.deploymentChoiceReview = {placementRef:row.actionHash,observedFactRef:observed,priorityFactRef:preferred.factRef,alternativeFactRef:competing.factRef};
  for (const k of Object.keys(result.plan)) result.plan[k] = null;
  result.plan.currentGoal = 'Deploy instance ID '+row.unitId+'. '+purpose;
  Object.assign(result.assessment,{continuitySummary:purpose,evidenceFor:[preferred.factRef],evidenceAgainst:[competing.factRef],
    changedAssumptions:[],opponentModelUpdates:[],unresolvedRisks:['Other rolls or targets are outside this comparison.'],nextDecisionFocus:purpose});
  Object.assign(result.decisionChangeReview,{reason:purpose,nextCheck:'Review when the next enemy moves.'});
  for (const impact of result.decisionChangeReview.impacts) {
    impact.impact = 'no_material_effect'; impact.reason = 'Keep the opening objective and use the current contact observation in this placement choice.';
  }
  result.candidateComparisons = [...table.placements].sort((a,b) => a.candidateId.localeCompare(b.candidateId)).map(r => ({
    ...original.candidateComparisons.find(c => c.candidateId === r.candidateId),
    candidateId:r.candidateId, evaluation:r === row ? preferred.factRef : competing.factRef,
  }));
  Object.assign(result.publicPlanSummary,{plan:result.plan.currentGoal,purpose,visibleFacts:[observed],
    calculations:[preferred.factRef,competing.factRef],risk:'Future moves and other targets are unknown.',
    reviseIf:['The opponent changes position.']});
  result.lifecycleAssessment.plannedFollowUpActions = [];
  result.lifecycleAssessment.opportunityCostSummary = 'Use this deployment opportunity now.';
  result.formationSearchRequested = true;
  result.formationPreferredX = row.anchor.xMilliInches; result.formationPreferredY = row.anchor.yMilliInches;
  result.formationTacticalPurpose = purpose;
  return result;
}

async function run(record,source,input,peer,raw,archived,testName,previewTable=null) {
  const key = source.choiceKey, attemptKey = source.attemptKeys[0];
  const choice = structuredClone(source);
  Object.assign(choice,{stage:'planning',status:'generating',deploymentChoiceReviewVersion:deploymentPairVersion,
    deploymentPeerEvidence:peer,plannerResult:null,processedAttemptKeys:[],unavailableCandidateIds:[],
    warnings:[],stageQueryRounds:1,stageCorrectionRounds:0,semanticCorrectionRounds:0,providerContinuationMessages:[]});
  for (const k of ['plannerResultAttemptKey','plannerEvidenceReceiptHashes','movementOpportunity','semanticCorrectionFeedbackHistory','firstDeploymentPlanAccepted'])
    delete choice[k];
  const attempt = choice.attempts[attemptKey];
  const call = attempt.safeOutput.providerTurn.toolCalls[0];
  if (archived) assert.deepEqual(call.arguments,raw);
  else { call.arguments = structuredClone(raw); attempt.outputHash = hash(attempt.safeOutput); }
  if (previewTable) { choice.attemptKeys = []; choice.attempts = {}; }
  const seed = {...record,revision:0,decisions:{[key]:choice},budget:{...record.budget,maxProviderCalls:record.usage.providerCalls}};
  const store = sqlite({filename:':memory:'});
  const scope = seed.scope.scopeKey;
  assert((await store.commit(scope,null,seed)).ok);
  let outcome, preview;
  const stop = new Error('FIRST_PLANNING_BOUNDARY');
  const hook = {load:store.load,async commit(sk,rev,next) {
    const saved = await store.commit(sk,rev,next);
    assert(saved.ok);
    const c = next.decisions[key];
    if ((c.stage === 'action' && c.plannerResultAttemptKey) || c.semanticCorrectionRounds > 0) throw stop;
    return saved;
  }};
  const start = performance.now();
  try {
    const engine = port({store:hook,profileCandidates:[record.selectedProfile],providerInteractionMode:'native_tools',
      providerSupervisor:{sendTurn:forbid('provider.sendTurn'),readState:forbid('provider.readState')},
      promptArtifactStore:{put:previewTable ? ({artifact}) => {
        const node = artifact.nodes.find(n => n.nodeId === 'deployment-choice-review').content;
        assert(!artifact.nodes.some(n => n.nodeId === 'deployment-placement-comparison'));
        assert.deepEqual(node.observation,previewTable.observation);
        const fields = artifact.agentLoop.tools.find(t=>t.function.name==='submit_planning').function.parameters.properties;
        assert(!fields.assessment.properties.evidenceFor && !fields.candidateComparisons && !fields.publicPlanSummary.properties.visibleFacts && !fields.informationNeeds);
        const branches = fields.deploymentDecision.anyOf;
        const [first,second,other]=branches, pair=first;
        assert(!fields.recommendedCandidateId && !fields.assessment.properties.continuitySummary &&
          !fields.publicPlanSummary.properties.purpose && !fields.decisionChangeReview.properties.reason);
        assert.deepEqual(node.placements.map(r=>r.placement),[first,second].map(b=>b.properties.choice.enum[0]));
        const allChoices=branches.flatMap(b=>b.properties.choice.enum);
        assert.equal(new Set(allChoices).size,8);
        assert(!other.properties.choice.enum.some(id=>node.placements.some(p=>p.candidateId===id)));
        const policy=JSON.stringify(artifact.nodes.find(n=>n.nodeId==='live-decision-policy').content);
        assert(policy.includes('Select once in deploymentDecision.choice'));
        assert(!policy.includes('recommendedCandidateId in submit_planning'));
        preview = {promptHash:artifact.promptArtifactHash, placements:node.placements, options:pair.properties};
        throw stop;
      } : forbid('prompt.put'),release:forbid('prompt.release')},
      profileAvailabilityPort:{check:forbid('check')},strategySkillPort:{resolve:forbid('strategy')},
      spatialQueryPort:{query:forbid('new Rules query')}});
    let end;
    try { end = await engine.decide(input); } catch (err) { if (err !== stop) throw err; }
    if (previewTable) { assert(preview,'actual native prompt missing: '+end?.reason); return preview; }
    const after = await store.load(scope);
    const elapsedMs = Math.round(performance.now()-start);
    const c = after.decisions[key];
    const signed = c.stage === 'action' && c.plannerResultAttemptKey === attemptKey;
    const correction = c.warnings.find(w => w.startsWith('SEMANTIC_CORRECTION_REQUIRED:'))?.slice('SEMANTIC_CORRECTION_REQUIRED:'.length);
    assert(signed || correction,testName+': '+JSON.stringify({reason:end?.reason,warnings:c.warnings,status:c.status,stage:c.stage}));
    assert.equal(after.usage.providerCalls,record.usage.providerCalls);
    assert.equal(Boolean(c.plannerResult),signed);
    if (signed) {
      assert.equal(c.firstDeploymentPlanAccepted,true);
      assert(c.plannerResult.recommendedCandidateId);
      if (raw.deploymentDecision?.selectedContact) {
        assert.equal(c.plannerResult.candidateComparisons.length,2);
        assert.equal(c.plannerResult.informationNeeds[0].status,'satisfied');
        assert(c.plannerResult.deploymentChoiceReview.selectedPlacement);
      }
      const opts = {eligibleAlreadyRevalidatedAttemptKeys:[attemptKey],onlyValid:true};
      assert.equal(localReplay(c,input,opts),attemptKey);
      const tampered = structuredClone(c);
      tampered.attempts[attemptKey].safeOutput.providerTurn.toolCalls[0].arguments.deploymentDecision.choice = 'wrong';
      assert.equal(localReplay(tampered,input,opts),null);
    }
    outcome = {signed,correction:correction ?? null,stage:c.stage,acceptedReview:c.plannerResult?.deploymentChoiceReview ?? null,
      elapsedMs, publicSummary:c.plannerResult?.publicPlanSummary, compared:c.plannerResult?.candidateComparisons};
  } finally { store.close(); }
  return outcome;
}

const setup=await unzip(path.join(gate,'state/Gate-complete-input.gz'));
const input={...setup.input,memory:setup.input.matchMemory};
const proof=(await read(path.join(gate,'qualified-current.public.json'))).probe;
const trials=[],history=[],prompts=[];
for (const name of ['wave4-r23-gate-swapped-first-plan-20261204','wave4-r23-gate-formal-openai-20261204','wave4-r23-deployment-pair-repair-20261204']) {
  const dir=path.resolve(here,'..',name,'single-live');
  const prior=await read(path.join(dir,'result.public.json'));
  const record=decode(query(path.join(dir,'live-decisions.sqlite'),'select record_json from sc_live_decision_records')[0].record_json);
  const source=Object.values(record.decisions).find(s=>s.authority.stateHash===prior.board);
  const raw=prior.submissions[0].arguments;
  const key=source.attemptKeys[0], opts={eligibleAlreadyRevalidatedAttemptKeys:[key],onlyValid:true};
  assert.deepEqual(source.attempts[key].safeOutput.providerTurn.toolCalls[0].arguments,raw);
  assert.equal(localReplay({...source,stage:'planning'},input,opts),null);
  history.push({name,hash:hash(raw),oldContractAccepted:false});
  for (const reversed of [false,true]) {
    const peer={...source.deploymentPeerEvidence,rows:reversed ? [...source.deploymentPeerEvidence.rows].reverse() : source.deploymentPeerEvidence.rows,conditionalAssaultProbe:proof};
    const rows=bind(input,{...source,stage:'planning',deploymentPeerEvidence:peer});
    const table=firstDeploymentFacts(rows,proof,source.authority,input.spatialObservation);
    const options=deploymentPairOptions(table);
    const exercise=async(label,payload,reason,archived=false)=>{
      const res=await run(record,source,input,peer,payload,archived,label);
      const code=res.correction?.split(':')[0]??null;
      console.log(name,reversed,label,code??'ACCEPTED',res.elapsedMs);
      assert.equal(code,reason,label+' '+res.correction);
      trials.push({name,reversed,label,code,elapsedMs:res.elapsedMs,publicSummary:res.publicSummary,compared:res.compared});
    };
    await exercise('original unmodified',raw,raw.deploymentDecision?'PLANNER_DEPLOYMENT_DUPLICATE_SELECTION':'PLANNER_DEPLOYMENT_PAIR_DECISION_REQUIRED',true);
    if (raw.deploymentDecision) {
      const migrated=structuredClone(raw);
      delete migrated.recommendedCandidateId;delete migrated.deploymentDecision.mode;
      migrated.deploymentDecision.choice=raw.recommendedCandidateId;
      await exercise('real generic evidence pretending paired unit is outside',migrated,'PLANNER_DEPLOYMENT_PAIR_BRANCH_MISMATCH');
      continue;
    }
    if (name.includes('swapped')) continue;
    prompts.push(await run(record,source,input,peer,raw,true,'preview',table));
    for (const row of table.placements) {
      const other=options.find(o=>o.unitId!==row.unitId), self=options.find(o=>o.unitId===row.unitId);
      const proposal=control(raw,table,row);
      const ordinary={mode:'other_candidate'};
      for (const [parent,keys] of [[proposal.assessment,['evidenceFor','evidenceAgainst']],
        [proposal.publicPlanSummary,['visibleFacts','calculations']],[proposal,['candidateComparisons','informationNeeds']]])
        for (const k of keys) {ordinary[k]=parent[k]; delete parent[k];}
      for(const [owner,k] of [[proposal.assessment,'continuitySummary'],[proposal.publicPlanSummary,'purpose'],[proposal.decisionChangeReview,'reason']]){
        ordinary[k]=owner[k]; delete owner[k];
      }
      delete proposal.deploymentChoiceReview;
      delete proposal.recommendedCandidateId;
      proposal.deploymentDecision={choice:self.placement,selectedContact:self.status,alternativeContact:other.status,
        priority:self.status==='reachable'?'field_more_models':'deny_tested_contact',
        counterweight:other.status==='reachable'?'field_more_models':'retain_more_supply'};
      await exercise('valid '+row.unitName,proposal,null);
      if (self.status!=='reachable') continue;
      const edit=(k,v)=>({...proposal,deploymentDecision:{...proposal.deploymentDecision,[k]:v}});
      await exercise('known called unknown',edit('selectedContact','not_checked'),'PLANNER_DEPLOYMENT_CONTACT_MISMATCH');
      await exercise('other contact swapped',edit('alternativeContact',self.status),'PLANNER_DEPLOYMENT_CONTACT_MISMATCH');
      await exercise('other placement with original contact',edit('choice',other.placement),'PLANNER_DEPLOYMENT_CONTACT_MISMATCH');
      await exercise('unearned benefit',edit('priority','retain_more_supply'),'PLANNER_DEPLOYMENT_BENEFIT_NOT_BOUND');
      delete ordinary.mode;
      await exercise('outside branch for paired selection',{...proposal,deploymentDecision:{...ordinary,choice:row.candidateId}},'PLANNER_DEPLOYMENT_PAIR_BRANCH_MISMATCH');
      await exercise('Pass replaces real alternative',{...proposal,candidateComparisons:raw.candidateComparisons},'PLANNER_DEPLOYMENT_DUPLICATE_EVIDENCE');
      const duplicateText = (await read(path.join(here,'single-live/result.public.json'))).submissions[0].arguments.assessment.continuitySummary;
      await exercise('original false summary with otherwise correct pair',{...proposal,assessment:{...proposal.assessment,continuitySummary:duplicateText}},'PLANNER_DEPLOYMENT_DUPLICATE_RATIONALE');
      await exercise('receipt in fact slot',{...proposal,assessment:{...proposal.assessment,evidenceFor:raw.assessment.evidenceFor}},'PLANNER_DEPLOYMENT_DUPLICATE_EVIDENCE');
      await exercise('injected unknown',{...proposal,informationNeeds:raw.informationNeeds},'PLANNER_DEPLOYMENT_DUPLICATE_EVIDENCE');
    }
  }
}
assert.deepEqual(forbidden,[]);
await fs.writeFile(path.join(here,'single-selection.public.json'),JSON.stringify({history,prompts,trials,modelRequests:0,roomActions:0},null,2)+'\n');
