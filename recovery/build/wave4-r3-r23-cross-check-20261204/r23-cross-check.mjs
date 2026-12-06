import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
import {performance} from 'node:perf_hooks';

const here = path.resolve(import.meta.dirname,'../wave4-r23-deployment-first-plan-20261204');
const old = path.resolve(here,'../wave4-r23-raptor-intervention-20261204');
const gate = path.resolve(here,'../wave4-r23-deployment-reachability-20261204');
const common831 = process.argv.includes('--cross-831bf110');
const packages = path.resolve(import.meta.dirname,'../wave4-offline-resume-20261204/code/packages');
const load = file => import(path.join(packages,file));
const {hashStarcraftTmgContract:hash} = await load('authoritative-engine/referee-crypto-v1.mjs');
const {decodeStarcraftTmgLiveDecisionRecordV1:decode,createSqliteStarcraftTmgLiveDecisionStoreV1:sqlite} = await load('online-agent-session/sqlite-live-decision-store-v1.mjs');
const {createStarcraftTmgLiveFlashDecisionPortV1:port,selectStarcraftTmgPlannerLocalReplayAttemptV1:localReplay} = await load('online-agent-session/live-flash-decision-port-v1.mjs');
const {boundDeploymentRows:bind} = await load('online-agent-session/bound-deployment-review-v2.mjs');
const {firstDeploymentFacts,firstDeploymentFactsVersion} = await load('online-agent-session/deployment-first-plan-facts-v1.mjs');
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
  Object.assign(choice,{stage:'planning',status:'generating',deploymentChoiceReviewVersion:firstDeploymentFactsVersion,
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
        assert.deepEqual(node.placements,previewTable.placements);
        assert.deepEqual(node.observation,previewTable.observation);
        const schema = artifact.agentLoop.tools.find(t => t.function.name === 'submit_planning')
          .function.parameters.properties.deploymentChoiceReview;
        assert.deepEqual([...schema.required].sort(),['alternativeFactRef','observedFactRef','placementRef','priorityFactRef']);
        assert.deepEqual(schema.properties.placementRef.enum,[...node.placements.map(r => r.actionHash),'outside_pair']);
        preview = {promptHash:artifact.promptArtifactHash,units:node.placements.map(r => r.unitId),
          observedFactRef:node.observation.observedFactRef};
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
      assert.equal(c.plannerResult.recommendedCandidateId,raw.recommendedCandidateId);
      assert.equal(c.plannerResult.deploymentChoiceReview.selectedPlacement,raw.deploymentChoiceReview.placementRef);
      const opts = {eligibleAlreadyRevalidatedAttemptKeys:[attemptKey],onlyValid:true};
      assert.equal(localReplay(c,input,opts),attemptKey);
      const tampered = structuredClone(c);
      tampered.attempts[attemptKey].safeOutput.providerTurn.toolCalls[0].arguments.deploymentChoiceReview.priorityFactRef = 'wrong';
      assert.equal(localReplay(tampered,input,opts),null);
    }
    outcome = {signed,correction:correction ?? null,stage:c.stage,acceptedReview:c.plannerResult?.deploymentChoiceReview ?? null,
      elapsedMs};
  } finally { store.close(); }
  return outcome;
}

const results = [];
const nativePrompts = [];
const originals = [];
const expected = {Near:'RELATIVE_LANE_DENIAL_UNSUPPORTED',Far:'TESTED_PATH_OVER_BUDGET_OMITTED',Gate:'LEGALITY_CONFLATED_WITH_CHARGE'};
for (const tag of Object.keys(expected)) {
  const dir = tag === 'Gate' ? gate : old, src = path.join(dir,tag+'-planning');
  const setup = await unzip(path.join(dir,'state',tag+'-complete-input.gz'));
  const input = {...setup.input,memory:setup.input.matchMemory};
  const original = await read(path.join(src,'result.public.json'));
  const prompt = await unzip(path.join(src,'prompt.private.gz'));
  const ledger = query(path.join(src,'provider-attempts.sqlite'),'select prompt_assembly_hash, status from sc_provider_attempts');
  assert.equal(ledger.length,1); assert.equal(ledger[0].prompt_assembly_hash,prompt.promptArtifactHash);
  const [rawRecord] = query(path.join(src,'live-decisions.sqlite'),'select record_json from sc_live_decision_records');
  const record = decode(rawRecord.record_json);
  const source = Object.values(record.decisions).find(c => c.authority.stateHash === original.stateHash);
  assert.equal(source.attemptKeys.length,1);
  const [attemptKey] = source.attemptKeys, raw = original.submissions[0].arguments;
  assert.deepEqual(source.attempts[attemptKey].safeOutput.providerTurn.toolCalls[0].arguments,raw);
  assert.equal(localReplay({...source,stage:'planning'},input,{eligibleAlreadyRevalidatedAttemptKeys:[attemptKey],onlyValid:true}),attemptKey);
  originals.push({tag,promptHash:prompt.promptArtifactHash,rawHash:hash(raw),historicalReplay:true,historicalDecideMs:original.decideMs});
  const peer = prompt.nodes.find(n => n.nodeId === 'deployment-placement-comparison').content;
  const issued = bind(input,{...source,stage:'planning'});
  let proof;
  if (tag === 'Gate') proof = (await read(path.join(gate,'qualified-current.public.json'))).probe;
  else {
    const body = {version:'deployment_reachability_v1',kind:'tested_layouts',authority:source.authority,
      placements:issued.map(({unitId,actionHash}) => ({unitId,actionHash})),...peer.conditionalAssaultProbe};
    proof = {...body,evidenceRef:hash(body)};
  }
  const byOrder = [];
  for (const swap of [false,true]) {
    const order = swap ? 'swapped' : 'original';
    const comparison = {...peer,rows:swap ? [...peer.rows].reverse() : peer.rows,conditionalAssaultProbe:proof};
    const rows = bind(input,{...source,stage:'planning',deploymentPeerEvidence:comparison});
    assert.deepEqual(rows.map(r => r.unitId), (swap ? [...issued].reverse() : issued).map(r => r.unitId));
    const table = firstDeploymentFacts(rows,proof,source.authority,input.spatialObservation);
    assert(table);
    assert.equal(firstDeploymentFacts(rows,{...proof,evidenceRef:'0'.repeat(64)},source.authority,input.spatialObservation),null);
    assert.equal(firstDeploymentFacts(rows,proof,{...source.authority,stateRevision:24},input.spatialObservation),null);
    assert.equal(firstDeploymentFacts(rows,null,source.authority,input.spatialObservation).observation.kind,'not_checked');
    byOrder.push(table);
    nativePrompts.push({tag,order,...await run(record,source,input,comparison,raw,true,'preview',table)});
    const exercise = async (name,submission,expectedError=null,archived=false) => {
      const res = await run(record,source,input,comparison,submission,archived,tag+'/'+order+'/'+name);
      console.log(tag,order,name,res.signed ? 'signed' : res.correction,res.elapsedMs);
      assert.equal(res.signed,!expectedError,name);
      if (expectedError) assert.equal(res.correction.split(':')[0],'PLANNER_DEPLOYMENT_'+expectedError);
      results.push({tag,order,name,rawHash:hash(submission),...res});
    };
    await exercise('original_reply',raw,expected[tag],true);
    for (const row of rows) await exercise(row.unitName,control(raw,table,table.placements.find(r => r.unitId === row.unitId)));
    if (tag === 'Gate') {
      const [row,alt] = table.placements;
      const good = control(raw,table,row);
      const bad = structuredClone(good); bad.deploymentChoiceReview.priorityFactRef = alt.facts[0].factRef;
      await exercise('other_unit_fact',bad,'BASIS_NOT_BOUND');
      const wrong = structuredClone(good); wrong.deploymentChoiceReview.placementRef = alt.actionHash;
      await exercise('other_placement',wrong,'PLACEMENT_MISMATCH');
      const offset = structuredClone(good); offset.formationPreferredX += 1000;
      await exercise('different_requested_anchor',offset,'PLACEMENT_MISMATCH');
      const otherState = structuredClone(good); otherState.deploymentChoiceReview.observedFactRef = '0'.repeat(64);
      await exercise('stale_observation',otherState,'OBSERVATION_NOT_CURRENT');
      const extra = structuredClone(good); extra.publicPlanSummary.visibleFacts = [raw.deploymentChoiceReview.marginalPayoff];
      await exercise('false_public_fact_with_valid_refs',extra,'UNVERIFIED_FACT_TEXT');
    }
  }
  assert.equal(byOrder[0].observation.observedFactRef,byOrder[1].observation.observedFactRef);
  assert.deepEqual(byOrder[0].placements.map(r => r.facts),byOrder[1].placements.map(r => r.facts).reverse());
  for (const name of ['original_reply', ...issued.map(r => r.unitName)]) {
    const pair = results.filter(r => r.tag === tag && r.name === name);
    assert.equal(pair.length,2);
    assert.equal(pair[0].rawHash,pair[1].rawHash);
    assert.deepEqual(pair[0].acceptedReview?.priority,pair[1].acceptedReview?.priority);
    assert.deepEqual(pair[0].acceptedReview?.alternative,pair[1].acceptedReview?.alternative);
  }
}
assert.deepEqual(forbidden,[]);
const destination = common831 ? 'cross-831bf110/r23-results.public.json' :
  process.argv.includes('--cross') ? 'cross/r23-results.public.json' : 'results.public.json';
await fs.writeFile(path.join(import.meta.dirname,"combined-r23.public.json"),JSON.stringify({originals,nativePrompts,results,providerCalls:0,roomActions:0},null,2)+'\n');
