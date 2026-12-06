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
      elapsedMs, retainedAssumptions:c.plannerResult?.assessment?.changedAssumptions, retainedRisks:c.plannerResult?.assessment?.unresolvedRisks, publicSummary:c.plannerResult?.publicPlanSummary, compared:c.plannerResult?.candidateComparisons};
  } finally { store.close(); }
  return outcome;
}

const setup=await unzip(path.join(gate,'state/Gate-complete-input.gz'));
const input={...setup.input,memory:setup.input.matchMemory};
const dir=path.resolve(here,'../wave4-r23-single-selection-live-20261204/single-live');
const paid=await read(path.join(dir,'result.public.json'));
const recorded=decode(query(path.join(dir,'live-decisions.sqlite'),'SELECT record_json FROM sc_live_decision_records')[0].record_json);
const source=Object.values(recorded.decisions).find(d=>d.authority.stateHash===paid.board);
assert.equal(source.attemptKeys.length,1);
const raw=paid.submissions[0].arguments;
const evidence=(await read(path.resolve(here,'../wave4-r23-single-selection-live-20261204/comparison.public.json')));
const chosen=evidence.pairedSelection, alternate=evidence.otherPlacement;
const trials=[];
for(const [name,selectedContact,alternativeContact] of [
  ['actual',raw.deploymentDecision.selectedContact,raw.deploymentDecision.alternativeContact],
  ['only_selected_corrected',chosen.contact,raw.deploymentDecision.alternativeContact],
  ['only_alternative_corrected',raw.deploymentDecision.selectedContact,alternate.contact],
  ['both_corrected',chosen.contact,alternate.contact],
]) {
  const copy=structuredClone(raw);
  Object.assign(copy.deploymentDecision,{selectedContact,alternativeContact});
  const verdict=await run(recorded,source,input,source.deploymentPeerEvidence,copy,name==='actual',name);
  trials.push({name,selectedContact,alternativeContact,verdict});
  console.log(name,verdict.signed,verdict.correction);
}
assert.deepEqual(forbidden,[]);
await fs.writeFile(path.join(here,'baseline.public.json'),JSON.stringify({paidReplyHash:hash(raw),offlineTrials:trials,additionalProviderRequests:0,roomActions:0},null,2)+'\n');
