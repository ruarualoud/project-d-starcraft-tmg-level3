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
const {refereeDeploymentFactsVersion:deploymentPairVersion}=await load('online-agent-session/referee-deployment-facts-v4.mjs');
const {deploymentPairOptions} = await load('online-agent-session/deployment-pair-submission-v2.mjs');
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
        assert.deepEqual(Object.keys(fields.assessment.properties).sort(),['health','verdict']);
        assert(!fields.publicPlanSummary && !fields.decisionChangeReview && !fields.lifecycleAssessment);
        const branches = fields.deploymentDecision.anyOf;
        const [first,second,other]=branches, pair=first;
        assert(!first.properties.selectedContact && !first.properties.alternativeContact);
        assert(first.properties.reflection && other.properties.ordinary);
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
      elapsedMs, retainedAssumptions:c.plannerResult?.assessment?.changedAssumptions, retainedRisks:c.plannerResult?.assessment?.unresolvedRisks,lifecycle:c.plannerResult?.lifecycleAssessment,review:c.plannerResult?.decisionChangeReview, publicSummary:c.plannerResult?.publicPlanSummary, compared:c.plannerResult?.candidateComparisons};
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
const trials=[], prompts=[];
const errorCode = label => label ? 'PLANNER_DEPLOYMENT_'+label : null;
const peer=source.deploymentPeerEvidence;
const alternateFixture=await read(path.resolve(here,'../wave4-r23-deployment-pair-repair-20261204/outside-single-selection.public.json'));
for(const reverse of [false,true]){
  const p={...peer,rows:reverse?[...peer.rows].reverse():peer.rows};
  const table=firstDeploymentFacts(bind(input,{...source,stage:'planning',deploymentPeerEvidence:p}),p.conditionalAssaultProbe,source.authority,input.spatialObservation);
  const options=deploymentPairOptions(table);
  prompts.push(await run(recorded,source,input,p,raw,true,'prompt',table));
  const exercise=async(name,obj,expected=null,archived=false)=>{
    const v=await run(recorded,source,input,p,obj,archived,name);
    console.log(name,reverse,v.signed,v.correction?.split(':')[0]);
    assert.equal(v.correction?.split(':')[0]??null,errorCode(expected),name+': '+v.correction);
    if(v.signed && v.acceptedReview.selectedPlacement){
      assert.equal(v.lifecycle.successorEvidenceRef,null);
      assert.deepEqual(v.lifecycle.plannedFollowUpActions,[]);assert.deepEqual(v.lifecycle.forfeitedCurrentActionTypes,[]);
      assert(!JSON.stringify([v.retainedRisks,v.retainedAssumptions]).includes('No alternative'));
      assert.deepEqual(v.review.review.menu,source.decisionChangeReviewContext.menu);
      assert.equal(v.acceptedReview.selectedPlacement,table.placements.find(r=>r.candidateId===options.find(o=>o.placement===obj.deploymentDecision.choice).candidateId).actionHash);
    }
    trials.push({name,reverse,...v});
  };
  await exercise('paid response unchanged',raw,'REFEREE_FIELDS',true);
  const reflection={decisionEffect:raw.decisionChangeReview.decisionEffect,impacts:raw.decisionChangeReview.impacts.map(({factIds,assumptionRef,impact})=>({factIds,assumptionRef,impact}))};
  const natural=structuredClone(raw);
  delete natural.publicPlanSummary;delete natural.decisionChangeReview;delete natural.lifecycleAssessment;
  natural.assessment={verdict:raw.assessment.verdict,health:raw.assessment.health};
  for(const row of options){
    const other=options.find(o=>o!==row);
    const pick=o=>o.status==='reachable'?'field_more_models':'deny_tested_contact';
    const plain={...natural,plan:{...natural.plan,currentGoal:'Deploy instance ID '+row.unitId+' to advance the current plan.'},
      deploymentDecision:{choice:row.placement,priority:pick(row),counterweight:pick(other),reflection}};
    await exercise('valid '+row.unitName,plain);
    if(row.status!=='reachable')continue;
    for(const field of ['changedAssumptions','unresolvedRisks','opponentModelUpdates'])
      await exercise('inject '+field,{...plain,assessment:{...plain.assessment,[field]:raw.assessment[field]}},'REFEREE_FIELDS');
    await exercise('false current menu in plan',{...plain,plan:{...plain.plan,currentGoal:'No alternative current legal action exists.'}},'MENU_CONTRADICTION');
    await exercise('conditional future plan',{...plain,plan:{...plain.plan,currentGoal:'Deploy instance ID '+row.unitId+'. Reassess later if no alternative current legal action exists.'}});
    await exercise('forged successor',{...plain,lifecycleAssessment:{successorEvidenceRef:raw.lifecycleAssessment.successorEvidenceRef}},'REFEREE_FIELDS');
    await exercise('forged contact',{...plain,deploymentDecision:{...plain.deploymentDecision,selectedContact:'unreachable'}},'REFEREE_FIELDS');
    await exercise('other units benefit',{...plain,deploymentDecision:{...plain.deploymentDecision,priority:'deny_tested_contact'}},'BENEFIT_NOT_BOUND');
    await exercise('forged reflection',{...plain,deploymentDecision:{...plain.deploymentDecision,reflection:{...reflection,impacts:raw.decisionChangeReview.impacts}}},'REFEREE_FIELDS');
  }
  const third=alternateFixture.chosen,thirdUnit=alternateFixture.unit;
  const outside={...natural,plan:{...natural.plan,currentGoal:'Deploy instance ID '+thirdUnit+' to prepare for a later round.'},deploymentDecision:{
    choice:third,evidenceFor:['The unit is on the current deploy menu.'],evidenceAgainst:[],visibleFacts:['This reserve is available.'],calculations:[],
    candidateComparisons:[{candidateId:third,evaluation:'Prioritize this unit for the plan.'},{candidateId:options[0].candidateId,evaluation:'Consider the other reserve later.'}],
    informationNeeds:[],continuitySummary:'This reserve advances the current plan.',purpose:'Prepare for a later round.',reason:'Retain the opening plan.',
    ordinary:{changedAssumptions:[],opponentModelUpdates:[],unresolvedRisks:[],nextDecisionFocus:'Reassess this deployment.',
      decisionChangeReview:{...raw.decisionChangeReview},publicPlanSummary:{...raw.publicPlanSummary,plan:'Deploy instance ID '+thirdUnit+'.'},
      lifecycleAssessment:{...raw.lifecycleAssessment,plannedFollowUpActions:[],successorEvidenceRef:'',forfeitedCurrentActionTypes:[],acknowledgesForfeitedCurrentActions:false}}}};
  await exercise('third legal reserve',outside);
  const forged=structuredClone(outside);
  forged.deploymentDecision.ordinary.lifecycleAssessment.successorEvidenceRef=raw.lifecycleAssessment.successorEvidenceRef;
  await exercise('other candidate formation receipt used as successor',forged,'SUCCESSOR_NOT_VERIFIED');
  const falseMenu=structuredClone(outside);
  falseMenu.deploymentDecision.ordinary.unresolvedRisks=['No alternative current legal action exists.'];
  await exercise('other candidate false menu',falseMenu,'MENU_CONTRADICTION');
}
assert.deepEqual(forbidden,[]);
await fs.writeFile(path.join(here,'regression.public.json'),JSON.stringify({trials,prompts,providerCalls:0,roomActions:0},null,2)+'\n');
