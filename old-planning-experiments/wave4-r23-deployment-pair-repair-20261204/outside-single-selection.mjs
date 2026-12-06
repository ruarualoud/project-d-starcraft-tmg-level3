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
        assert(!fields.recommendedCandidateId);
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

const dir=path.resolve(here,'../wave4-r23-gate-formal-openai-20261204/single-live');
const previous=await read(path.join(dir,'result.public.json'));
const record=decode(query(path.join(dir,'live-decisions.sqlite'),'select record_json from sc_live_decision_records')[0].record_json);
const source=Object.values(record.decisions).find(c=>c.authority.stateHash===previous.board);
const peer=source.deploymentPeerEvidence;
const table=firstDeploymentFacts(bind(input,{...source,stage:'planning'}),proof,source.authority,input.spatialObservation);
assert.equal(deploymentPairOptions(firstDeploymentFacts(table.placements,null,source.authority,input.spatialObservation)),null);
const row=table.placements[1];
const third=input.spatialActionSpace.parameterDomains.find(d=>d.actionType==='deploy' && !table.placements.some(r=>r.candidateId===d.domainId));
assert(third);
const raw=control(previous.submissions[0].arguments,table,row);
const goal='Deploy instance ID '+third.pieceId+' to prepare for the next round.';
raw.recommendedCandidateId=third.domainId;
raw.plan.currentGoal=goal;
raw.formationTacticalPurpose=goal;
raw.decisionChangeReview.reason=goal;
raw.publicPlanSummary.plan=goal;
raw.publicPlanSummary.purpose=goal;
raw.assessment.continuitySummary=goal;
delete raw.recommendedCandidateId;
raw.deploymentDecision={choice:third.domainId,candidateComparisons:[{candidateId:third.domainId,evaluation:'Prioritize this reserve unit for the plan.',citedFactIds:[]},{candidateId:row.candidateId,evaluation:'Retain this unit for later.',citedFactIds:[]}],
  informationNeeds:[],visibleFacts:['This reserve unit is in the current menu.'],calculations:[],evidenceFor:[],evidenceAgainst:[]};
for(const [owner,k] of [[raw.assessment,'continuitySummary'],[raw.publicPlanSummary,'purpose'],[raw.decisionChangeReview,'reason']]){
  raw.deploymentDecision[k]=owner[k]; delete owner[k];
}
delete raw.deploymentChoiceReview;
for(const [parent,fields] of [[raw,['informationNeeds','candidateComparisons']],[raw.assessment,['evidenceFor','evidenceAgainst']],
  [raw.publicPlanSummary,['visibleFacts','calculations']]]) for(const key of fields) delete parent[key];
const outcome=await run(record,source,input,peer,raw,false,'third legal reserve');
assert(outcome.signed,outcome.correction);
assert.equal(outcome.acceptedReview.selectedPlacement,null);
assert.deepEqual(forbidden,[]);
await fs.writeFile(path.join(here,'outside-single-selection.public.json'),JSON.stringify({unit:third.pieceId,chosen:third.domainId,signed:outcome.signed,coldReplay:true,missingProbeUsesOrdinaryContract:true},null,2)+'\n');