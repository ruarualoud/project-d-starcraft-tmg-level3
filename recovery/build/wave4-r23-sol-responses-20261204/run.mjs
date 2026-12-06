import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';


import {DatabaseSync} from 'node:sqlite';
import {gunzipSync,gzipSync} from 'node:zlib';

const dir = import.meta.dirname, live = process.argv.includes('--live');
const formal = path.resolve(dir,'../wave4-offline-resume-20261204/planner-checkpoint');
const common = path.resolve(dir,'../wave4-r23-deployment-first-plan-20261204/cross-831bf110');
const transport = path.resolve(dir,'../wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime');
const gate = path.resolve(dir,'../wave4-r23-deployment-reachability-20261204');
const saved = path.join(gate,'Gate-planning');
const restart = '/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-hosted-agent/stukov-taldarim-dual-authored/restarts/r0-official-zone-20261203';
const out = path.join(dir,live ? 'single-live' : process.argv.includes('--repeat-preflight') ? 'preflight-b' : 'offline-ready');
const read = async file => JSON.parse(await fs.readFile(file));
const unzip = async file => JSON.parse(gunzipSync(await fs.readFile(file)));
const write = (name,obj) => fs.writeFile(path.join(out,name),JSON.stringify(obj,null,2)+'\n',{mode:0o600});
const sql = (file,query,...args) => {
  const db = new DatabaseSync(file,{readOnly:true});
  try {db.exec('PRAGMA busy_timeout = 5000');return db.prepare(query).all(...args);} finally {db.close();}
};
const launch = await read(path.join(restart,'launch.public.json'));
async function room() {
  const db = path.join(launch.roomDirectory,'room.sqlite');
  const [row] = sql(db,"select r.state_revision, json_extract(j.payload_json, '$.payload.postStateHash') as state_hash, json_extract(j.payload_json, '$.payload.postStateRevision') as signed_revision from sc_rooms r join sc_public_journal j on j.room_id=r.room_id where r.room_id=? and json_extract(j.payload_json,'$.type')='accepted_transition' order by j.sequence desc limit 1",launch.roomId);
  assert.equal(row.state_revision,29);assert.equal(row.signed_revision,29);assert.match(row.state_hash,/^[a-f0-9]{64}$/); assert((await read(path.join(restart,'watch/runner-maintenance.request.public.json'))).hold);
  return {roomId:launch.roomId,revision:row.state_revision,stateHash:row.state_hash,hold:true};
}
const beforeRoom = await room();
await fs.mkdir(out,{recursive:true,mode:0o700});
const previousRun=path.resolve(dir,'../wave4-r23-referee-facts-live-20261204');
const manifest=await read(path.join(previousRun,'patch.public.json'));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
for (const [file,d] of Object.entries(manifest.files)) assert.equal(digest(await fs.readFile(path.join(formal,file))),d,'product changed: '+file);
assert.equal(digest(await fs.readFile(path.join(previousRun,'deployment-facts.patch'))),manifest.patchSha256);
const oldControls=await read(path.resolve(dir,'../wave4-r23-deployment-pair-repair-20261204/single-selection.public.json'));
if (live) {
  const regression=await read(path.join(previousRun,'regression.public.json'));
  assert.equal(regression.trials.length,30);assert.equal(regression.providerCalls,0);
  assert.equal(regression.trials.filter(t=>t.name.startsWith('valid ') && t.signed).length,4);
  assert.equal(regression.trials.filter(t=>t.name==='third legal reserve' && t.signed).length,2);
}
const requestLock = path.join(dir,'single-request.once');
if (live) {
  const wire=await read(path.join(dir,'wire.public.json')); assert(wire.ok && wire.networkCalls===0);
  const checked = await read(path.join(dir,'offline-ready','checked.json')); assert.equal(checked.room.stateHash,beforeRoom.stateHash);
  assert.equal(sql(path.join(dir,'offline-ready/provider-attempts.sqlite'),'SELECT COUNT(*) AS n FROM sc_provider_attempts')[0].n,0);
  assert(!(await fs.stat(requestLock).then(()=>true,()=>false)),'already released');
}
const stackFile = path.join(formal,'packages/online-agent-session/live-opponent-provider-stack-v1.mjs');
const {createStarcraftTmgLiveOpponentProviderStackV1:createStack,routedStrategySnapshot} = await import(stackFile);
const {wave4OriginalBattleProfile:baselineProfile} = await import(path.join(transport,'scripts/support/wave4-original-openai-worker.mjs'));
const {readWave4DevelopmentCredential} = await import(path.join(transport,'scripts/support/wave4-development-keychain.mjs'));
const {createProviderProfile}=await import(path.join(formal,'packages/character-agent/contracts-v1.mjs'));
const {integrity,contractVersion,schemaVersion,credentialPolicy,...settings}=baselineProfile;
const profile=createProviderProfile({...settings,providerProfileId:'starcraft-tmg.wave4.r23.sol-comparison.v1',model:'gpt-6.2-sol',extensions:{...settings.extensions,nativeToolProtocol:'responses_first_plan_v1'}});
const core = name => import(path.join(formal,'packages',name));
const {hashStarcraftTmgContract:hash} = await core('authoritative-engine/referee-crypto-v1.mjs');
const {decodeStarcraftTmgLiveDecisionRecordV1:decode,createSqliteStarcraftTmgLiveDecisionStoreV1:sqlite} = await core('online-agent-session/sqlite-live-decision-store-v1.mjs');
const {refereeDeploymentFactsVersion:version}=await core('online-agent-session/referee-deployment-facts-v4.mjs');
const {deploymentPairOptions} = await core('online-agent-session/deployment-pair-submission-v2.mjs');
const {firstDeploymentFacts} = await core('online-agent-session/deployment-first-plan-facts-v1.mjs');
const {boundDeploymentRows} = await core('online-agent-session/bound-deployment-review-v2.mjs');
const {DECISION_CHANGE_REVIEW_V1} = await core('online-agent-session/decision-change-review-v1.mjs');
const {selectStarcraftTmgPlannerLocalReplayAttemptV1:replay} = await core('online-agent-session/live-flash-decision-port-v1.mjs');

// Network I/O for the authorized completion belongs solely to the isolated worker.
globalThis.fetch = () => { throw Error('UNEXPECTED_PARENT_FETCH'); };
const setup = await unzip(path.join(gate,'state/Gate-complete-input.gz'));
const input = {...setup.input,memory:setup.input.matchMemory};
const original = await read(path.join(saved,'result.public.json'));
const priorPrompt = await unzip(path.join(saved,'prompt.private.gz'));
const recordDB = dir => decode(sql(path.join(dir,'live-decisions.sqlite'),'select record_json from sc_live_decision_records')[0].record_json);
const seed = recordDB(saved);
const prev = Object.values(seed.decisions).find(c=>c.authority.stateHash===original.stateHash);
const previousCall = prev.attempts[prev.attemptKeys[0]];
assert.equal(previousCall.promptArtifactHash,priorPrompt.promptArtifactHash);
assert.equal(seed.selectedProfile.profileRef.hash,baselineProfile.integrity.hash);
seed.selectedProfile={...seed.selectedProfile,model:profile.model,profileRef:{id:profile.providerProfileId,version:profile.version,hash:profile.integrity.hash}};assert.equal(profile.retryPolicy.maxAttempts,1);assert.equal(profile.retryPolicy.internalRetry,false);
assert.equal(original.roomId,launch.roomId); assert.equal(input.spatialObservation.stateHash,original.stateHash);
const node = (a,id) => a.nodes.find(n=>n.nodeId===id)?.content;
const authority = prev.authority, key = prev.choiceKey;
const lastDir = path.resolve(dir,'../wave4-r23-single-selection-live-20261204/single-live');
const last = recordDB(lastDir).decisions[key];
const historicalOpts = c => ({eligibleAlreadyRevalidatedAttemptKeys:c.attemptKeys,onlyValid:true});
assert.equal(replay({...prev,stage:'planning'},input,historicalOpts(prev)),prev.attemptKeys[0]);
assert.equal(replay({...last,stage:'planning'},input,historicalOpts(last)),null);
const comparison = node(priorPrompt,'deployment-placement-comparison');
const proof = (await read(path.join(gate,'qualified-current.public.json'))).probe;
const choice = {choiceKey:key,status:'generating',authority,actionIndex:prev.actionIndex,currentPlan:input.planState.plan,
  comparisonPolicy:'scoped',candidateFactCitationScope:'menu',deploymentChoiceReviewVersion:version,stage:'planning',
  plannerResult:null,attemptKeys:[],processedAttemptKeys:[],providerContinuationMessages:[],queryReceipts:setup.receipts,
  queryRounds:0,stageQueryRounds:1,proposalValidationRounds:0,semanticCorrectionRounds:0,stageCorrectionRounds:0,
  terminalFormatRepairPending:false,lastSemanticFailureSignature:null,repeatedSemanticFailureCount:0,
  unavailableCandidateIds:[],warnings:[],completedDecision:null,createdAt:prev.createdAt,completedAt:null,
  deploymentPeerEvidence:{...comparison,rows:[...comparison.rows].reverse(),conditionalAssaultProbe:proof},
  decisionChangeReviewContext:prev.decisionChangeReviewContext, decisionReviewSnapshot:prev.decisionReviewSnapshot};
assert.equal(choice.decisionChangeReviewContext.contextHash,node(priorPrompt,'decision-change-review').contextHash);
const rows = boundDeploymentRows(input,choice);
const table = firstDeploymentFacts(rows,proof,authority,input.spatialObservation);
const verified = await read(path.join(common,'r23-results.public.json'));
const expected = verified.nativePrompts.find(v=>v.tag==='Gate' && v.order==='swapped');
assert.deepEqual(rows.map(r=>[r.ref,r.unitName,r.modelCount,r.supplyCost,r.remainingSupply]),[['A','Sentry',2,1,1],['B','Zealot',3,2,0]]);
assert.equal(table.observation.observedFactRef,expected.observedFactRef);
seed.decisions = {...Object.fromEntries(Object.entries(seed.decisions).filter(([,c])=>c.authority.stateRevision<23)),[key]:choice};
seed.budget.maxProviderCalls=seed.usage.providerCalls+1;
seed.revision=0;
const store = sqlite({filename:path.join(out,'live-decisions.sqlite')});
try {if (!(await store.load(seed.scope.scopeKey))) assert((await store.commit(seed.scope.scopeKey,null,seed)).ok);} finally {store.close();}
const ss = seed.strategySkillSnapshot;
const entries=ss.skills.map((skill,i)=>({role:ss.skillRefs[i].role,skill,ownFaction:ss.ownFaction,opponentFaction:ss.opponentFaction,factionRecordKey:ss.ownFaction}));
assert.equal(routedStrategySnapshot(entries,ss.ownFaction,ss.opponentFaction).skillSetHash,ss.skillSetHash);
let start,ms,stack,boundary,error,response,attempted=false,preflight;
const stackStart=performance.now();
const dbFile = path.join(out,'live-decisions.sqlite');
const monitor = new DatabaseSync(dbFile);
try {
  monitor.exec(`CREATE TABLE IF NOT EXISTS experiment_commits(revision INTEGER PRIMARY KEY, recorded_ms INTEGER, payload TEXT);
    CREATE TRIGGER IF NOT EXISTS experiment_plan_writes AFTER UPDATE ON sc_live_decision_records BEGIN
    INSERT OR IGNORE INTO experiment_commits VALUES(new.revision, CAST(unixepoch('subsec')*1000 AS INTEGER),new.record_json); END;`);
} finally {monitor.close();}
let startEpoch;
try {
  stack = await createStack({roomId:launch.roomId,seatKey:'player2',matchBinding:input.roomProjection.matchBinding,dataDirectory:out,
    ownFaction:ss.ownFaction,opponentFaction:ss.opponentFaction,strategyEntries:entries,providerProfiles:[profile],
    matchMode:'agent_vs_agent',providerInteractionMode:'native_tools',requestOutputLimit:4096,maxProviderCalls:seed.budget.maxProviderCalls,
    deploymentChoiceReviewVersion:version,comparisonPolicy:'scoped',decisionChangeReviewPolicyVersion:DECISION_CHANGE_REVIEW_V1,
    maxPlanningQueryRounds:1,maxActionQueryRounds:1,maxRecoveryOutputUnits:32768,
    credentialIngress:async()=>({credentialBytes:live ? await readWave4DevelopmentCredential() : Buffer.from('sk-offline-local-only-00000000000000000000000000000000')}),
    readRetainedPromptArtifact:async h=>{assert.match(h,/^[a-f0-9]{64}$/);return read(path.join(launch.roomDirectory,'player2',h+'.prompt.json'));},
    spatialQueryPort:{metadata:{directExactQueries:['space.solve_formation','instantiate_parameterized_action']},async query(){throw Error('NO_ADDITIONAL_SPATIAL_QUERY');}},
    onPromptArtifact:async a=>{
      assert.equal(node(a,'agent-stage').stage,'planning');assert(node(a,'agent-stage').terminalSubmissionForced);
      const v=node(a,'deployment-choice-review');
      const options=deploymentPairOptions(table);
      assert.deepEqual(v.placements.map(r=>[r.placement,r.contact,r.models,r.remainingSupply]),options.map((o,i)=>[o.placement,o.status,table.placements[i].modelCount,table.placements[i].remainingSupply]));
      assert.deepEqual(v.observation,table.observation);
      assert(!node(a,'deployment-placement-comparison'));
      const tools=a.agentLoop.tools.map(t=>t.function);assert.deepEqual(tools.map(t=>t.name),['submit_planning']);
      const fields=tools[0].parameters.properties;
      assert(!fields.deploymentChoiceReview && !fields.assessment.properties.evidenceFor && !fields.candidateComparisons && !fields.informationNeeds);
      assert.equal(version,'deployment_referee_facts_v4');
      assert(!fields.recommendedCandidateId && !fields.assessment.properties.continuitySummary && !fields.publicPlanSummary && !fields.decisionChangeReview && !fields.lifecycleAssessment);
      const branches=fields.deploymentDecision.anyOf;
      assert.equal(branches.length,3);
      assert.deepEqual(branches.slice(0,2).map(b=>b.properties.choice.enum[0]),options.map(o=>o.placement));
      assert.deepEqual(v.placements,oldControls.prompts[0].placements);
      assert.deepEqual(Object.keys(fields.assessment.properties).sort(),['health','verdict']);
      assert(!branches[0].properties.selectedContact && !branches[1].properties.alternativeContact);
      assert(branches[0].properties.reflection && branches[2].properties.ordinary);
      assert.deepEqual(branches[2].properties.ordinary.properties.lifecycleAssessment.properties.successorEvidenceRef.enum,['']);
      assert.equal(branches[2].properties.choice.enum.length,6);
      assert(!branches[2].properties.choice.enum.some(id=>options.some(row=>row.candidateId===id)));
      assert(JSON.stringify(node(a,'live-decision-policy')).includes('Select once in deploymentDecision.choice'));
      assert.deepEqual(a.receipt.queryReceiptHashes,priorPrompt.receipt.queryReceiptHashes);
      for (const id of ['same-match-memory','turn-plan-state','current-legal-space','strategy-skill-snapshot','decision-change-review']) {
        assert.deepEqual(node(a,id),node(priorPrompt,id),id);
      }
      const meta={plannerBase:'da91e89f10e802b5c3247ac3ac3e3600eabd425f',localPlannerVersion:version,patchHash:manifest.patchSha256,formalStack:stackFile,room:await room(),board:authority.stateHash,
        historyHash:setup.historyHash,promptHash:a.promptArtifactHash,oldPrompt:priorPrompt.promptArtifactHash,
        currentReceipts:a.receipt.queryReceiptHashes,model:profile.model,profileHash:profile.integrity.hash,
        observation:table.observation,placements:table.placements};
      assert.equal(meta.room.stateHash,beforeRoom.stateHash);
      const miniArtifact=await unzip(path.join(previousRun,'single-live','prompt.private.gz'));
      for (const field of ['promptPack','nodes','agentLoop','responseContract']) assert.deepEqual(a[field],miniArtifact[field],'mini input mismatch: '+field);
      meta.miniSeatPayloadHash=hash([miniArtifact.promptPack,miniArtifact.nodes,miniArtifact.agentLoop,miniArtifact.responseContract]);
      assert.equal(meta.miniSeatPayloadHash,hash([a.promptPack,a.nodes,a.agentLoop,a.responseContract]));
      const lastPaidPrompt = await unzip(path.resolve(dir,'../wave4-r23-single-selection-live-20261204/single-live/prompt.private.gz'));
      const semanticContent = ({sessionId,sessionBindingHash,promptArtifactHash,...content}) => content;
      for(const id of ['same-match-memory','turn-plan-state','current-legal-space','strategy-skill-snapshot','decision-change-review','current-spatial-observation']) assert.deepEqual(node(a,id),node(lastPaidPrompt,id),id);
      assert.equal(lastPaidPrompt.nodes.find(n=>n.nodeId==='deployment-choice-review').content.observation.observedFactRef,v.observation.observedFactRef);
      if (!live) {preflight=meta;await fs.writeFile(path.join(out,'prompt.private.gz'),gzipSync(JSON.stringify(a)),{mode:0o600});await write('checked.json',meta);throw Error('PREFLIGHT_DONE');}
      const checked = await read(path.join(dir,'offline-ready','checked.json'));
      const previousArtifact = await unzip(path.join(dir,'offline-ready','prompt.private.gz'));
      function promptContent({sessionId,sessionBindingHash,promptArtifactHash,...content}) {return content;}
      assert.equal(hash(promptContent(a)),hash(promptContent(previousArtifact)),'planning payload drift');
      assert.deepEqual({...meta,promptHash:checked.promptHash},checked,'board or profile drift');
      assert(!attempted);await fs.writeFile(requestLock,JSON.stringify(meta),{flag:'wx',mode:0o600});attempted=true;
      await fs.writeFile(path.join(out,'prompt.private.gz'),gzipSync(JSON.stringify(a)),{mode:0o600});
    }});
  startEpoch=Date.now(); start=performance.now();
  try {response=await stack.decisionPort.decide(input);} finally {ms=performance.now()-start;}
} catch(e) {error={code:e.code??null,message:e.message?.slice(0,240)};} finally {await stack?.close();}
if (!live) {assert(preflight,JSON.stringify({error,response:response?.reason}));console.log('offline checked',preflight.promptHash);process.exit(0);}
const final=recordDB(out).decisions[key];
let signedState;
for (const change of sql(dbFile,'select revision,recorded_ms,payload from experiment_commits order by revision')) {
  const candidate = decode(change.payload).decisions[key];
  if (!candidate || !(candidate.plannerResultAttemptKey && candidate.firstDeploymentPlanAccepted) && !candidate.semanticCorrectionRounds) continue;
  signedState = candidate;
  boundary = {elapsedMs:change.recorded_ms-startEpoch,stage:candidate.stage,accepted:Boolean(candidate.plannerResultAttemptKey),
    attemptKey:candidate.plannerResultAttemptKey??candidate.attemptKeys.at(-1),correction:candidate.warnings.find(w=>w.startsWith('SEMANTIC_CORRECTION_REQUIRED:'))??null};
  break;
}
if (boundary) await write('boundary.json',boundary);
const attempts=sql(path.join(out,'provider-attempts.sqlite'),'select attempt_id,status,usage_known,reported_input_units,reported_output_units,reserved_at,dispatched_at,settled_at,prompt_assembly_hash from sc_provider_attempts');
const submissions=Object.values(final.attempts??{}).flatMap(a=>(a.safeOutput?.providerTurn?.toolCalls??[]).map(c=>({tool:c.name,arguments:c.arguments,reportedModel:a.reportedModel})));
const exactReplay=final.attemptKeys.length ? replay({...signedState ?? final,stage:'planning'},input,{eligibleAlreadyRevalidatedAttemptKeys:final.attemptKeys,onlyValid:true}) : null;
const after=await room();assert.deepEqual(beforeRoom,after);
await write('result.public.json',{room:after,board:authority.stateHash,attempted,attempts,submissions,boundary,exactReplay,finalPlanner:signedState?.plannerResult??null,
  finalStage:final.stage,warnings:final.warnings,status:final.status,corrections:final.semanticCorrectionFeedbackHistory,elapsedMs:performance.now()-stackStart,decideMs:ms,
  error,returnReason:response?.reason,historyHash:setup.historyHash,roomActions:0});
console.log('single attempt result',attempts.map(a=>a.status),boundary,submissions.length,error,response?.reason);
assert(attempts.length<=1);
