import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync,gzipSync} from 'node:zlib';
import {observePlanningCommit} from './decision-port.mjs';
const dir = import.meta.dirname, live = process.argv.includes('--live');
const common = path.resolve(dir,'../wave4-r23-deployment-first-plan-20261204/cross-831bf110');
const transport = path.resolve(dir,'../wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime');
const gate = path.resolve(dir,'../wave4-r23-deployment-reachability-20261204');
const saved = path.join(gate,'Gate-planning');
const restart = '/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-hosted-agent/stukov-taldarim-dual-authored/restarts/r0-official-zone-20261203';
const out = path.join(dir,live ? 'single-live' : process.argv.includes('--repeat-preflight') ? 'preflight-b' : 'preflight-a');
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
const requestLock = path.join(dir,'single-request.once');
if (live) {
  const checked = await read(path.join(dir,'preflight-a','checked.json')); assert.equal(checked.room.stateHash,beforeRoom.stateHash);
  assert(!(await fs.stat(requestLock).then(()=>true,()=>false)),'already released');
}
const stackFile = path.join(transport,'packages/online-agent-session/live-opponent-provider-stack-v1.mjs');
let usingCommon = false;
registerHooks({resolve(specifier,context,next){
  if (context.parentURL===pathToFileURL(stackFile).href && specifier==='./live-flash-decision-port-v1.mjs') {
    usingCommon = true; return next(new URL('./decision-port.mjs',import.meta.url).href,context);
  }
  return next(specifier,context);
}});
const {createStarcraftTmgLiveOpponentProviderStackV1:createStack,routedStrategySnapshot} = await import(stackFile);
const {wave4OriginalBattleProfile:profile} = await import(path.join(transport,'scripts/support/wave4-original-openai-worker.mjs'));
const {readWave4DevelopmentCredential} = await import(path.join(transport,'scripts/support/wave4-development-keychain.mjs'));
const core = name => import(path.join(common,'runtime/packages',name));
const {hashStarcraftTmgContract:hash} = await core('authoritative-engine/referee-crypto-v1.mjs');
const {decodeStarcraftTmgLiveDecisionRecordV1:decode,createSqliteStarcraftTmgLiveDecisionStoreV1:sqlite} = await core('online-agent-session/sqlite-live-decision-store-v1.mjs');
const {firstDeploymentFactsVersion:version,firstDeploymentFacts} = await core('online-agent-session/deployment-first-plan-facts-v1.mjs');
const {boundDeploymentRows} = await core('online-agent-session/bound-deployment-review-v2.mjs');
const {DECISION_CHANGE_REVIEW_V1} = await core('online-agent-session/decision-change-review-v1.mjs');
const {selectStarcraftTmgPlannerLocalReplayAttemptV1:replay} = await core('online-agent-session/live-flash-decision-port-v1.mjs');
assert(usingCommon);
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
assert.equal(seed.selectedProfile.profileRef.hash,profile.integrity.hash);assert.equal(profile.retryPolicy.maxAttempts,1);assert.equal(profile.retryPolicy.internalRetry,false);
assert.equal(original.roomId,launch.roomId); assert.equal(input.spatialObservation.stateHash,original.stateHash);
const node = (a,id) => a.nodes.find(n=>n.nodeId===id)?.content;
const authority = prev.authority, key = prev.choiceKey;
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
const stop = new Error('FIRST_PLAN_RECORDED');
observePlanningCommit(async record=>{
  const c=record.decisions[key];
  if (boundary || !c || !(c.plannerResultAttemptKey && c.firstDeploymentPlanAccepted) && !c.semanticCorrectionRounds) return;
  boundary={elapsedMs:performance.now()-start,stage:c.stage,accepted:!!c.plannerResultAttemptKey,
    attemptKey:c.plannerResultAttemptKey??c.attemptKeys.at(-1),correction:c.warnings.find(w=>w.startsWith('SEMANTIC_CORRECTION_REQUIRED:'))??null};
  await write('boundary.json',boundary);
  throw stop;
});
try {
  stack = await createStack({roomId:launch.roomId,seatKey:'player2',matchBinding:input.roomProjection.matchBinding,dataDirectory:out,
    ownFaction:ss.ownFaction,opponentFaction:ss.opponentFaction,strategyEntries:entries,providerProfiles:[profile],
    matchMode:'agent_vs_agent',providerInteractionMode:'native_tools',requestOutputLimit:4096,maxProviderCalls:seed.budget.maxProviderCalls,
    deploymentChoiceReviewVersion:version,comparisonPolicy:'scoped',decisionChangeReviewPolicyVersion:DECISION_CHANGE_REVIEW_V1,
    maxPlanningQueryRounds:1,maxActionQueryRounds:1,
    credentialIngress:async()=>({credentialBytes:live ? await readWave4DevelopmentCredential() : Buffer.from('sk-offline-local-only-00000000000000000000000000000000')}),
    readRetainedPromptArtifact:async h=>{assert.match(h,/^[a-f0-9]{64}$/);return read(path.join(launch.roomDirectory,'player2',h+'.prompt.json'));},
    spatialQueryPort:{metadata:{directExactQueries:['space.solve_formation','instantiate_parameterized_action']},async query(){throw Error('NO_ADDITIONAL_SPATIAL_QUERY');}},
    onPromptArtifact:async a=>{
      assert.equal(node(a,'agent-stage').stage,'planning');assert(node(a,'agent-stage').terminalSubmissionForced);
      const v=node(a,'deployment-choice-review');
      assert.deepEqual(v.placements,table.placements);assert.deepEqual(v.observation,table.observation);
      assert(!node(a,'deployment-placement-comparison'));
      const tools=a.agentLoop.tools.map(t=>t.function);assert.deepEqual(tools.map(t=>t.name),['submit_planning']);
      assert.deepEqual([...tools[0].parameters.properties.deploymentChoiceReview.required].sort(),['alternativeFactRef','observedFactRef','placementRef','priorityFactRef']);
      assert.deepEqual(a.receipt.queryReceiptHashes,priorPrompt.receipt.queryReceiptHashes);
      for (const id of ['same-match-memory','turn-plan-state','current-legal-space','strategy-skill-snapshot','decision-change-review']) {
        assert.deepEqual(node(a,id),node(priorPrompt,id),id);
      }
      const meta={tree:'07b2a6acad14b430bd686ca9a06bd68bdcd9f7be',room:await room(),board:authority.stateHash,
        historyHash:setup.historyHash,promptHash:a.promptArtifactHash,oldPrompt:priorPrompt.promptArtifactHash,
        currentReceipts:a.receipt.queryReceiptHashes,model:profile.model,profileHash:profile.integrity.hash,
        observation:table.observation,placements:table.placements};
      assert.equal(meta.room.stateHash,beforeRoom.stateHash);
      if (!live) {preflight=meta;await fs.writeFile(path.join(out,'prompt.private.gz'),gzipSync(JSON.stringify(a)),{mode:0o600});await write('checked.json',meta);throw Error('PREFLIGHT_DONE');}
      const checked = await read(path.join(dir,'preflight-a','checked.json'));
      const previousArtifact = await unzip(path.join(dir,'preflight-a','prompt.private.gz'));
      function promptContent({sessionId,sessionBindingHash,promptArtifactHash,...content}) {return content;}
      assert.equal(hash(promptContent(a)),hash(promptContent(previousArtifact)),'planning payload drift');
      assert.deepEqual({...meta,promptHash:checked.promptHash},checked,'board or profile drift');
      assert(!attempted);await fs.writeFile(requestLock,JSON.stringify(meta),{flag:'wx',mode:0o600});attempted=true;
      await fs.writeFile(path.join(out,'prompt.private.gz'),gzipSync(JSON.stringify(a)),{mode:0o600});
    }});
  start=performance.now();
  try {response=await stack.decisionPort.decide(input);} finally {ms=performance.now()-start;}
} catch(e) {if(e!==stop) error={code:e.code??null,message:e.message?.slice(0,240)};} finally {observePlanningCommit(null);await stack?.close();}
if (!live) {assert(preflight,JSON.stringify({error,response:response?.reason}));console.log('offline checked',preflight.promptHash);process.exit(0);}
const final=recordDB(out).decisions[key];
const attempts=sql(path.join(out,'provider-attempts.sqlite'),'select attempt_id,status,usage_known,reported_input_units,reported_output_units,reserved_at,dispatched_at,settled_at,prompt_assembly_hash from sc_provider_attempts');
const submissions=Object.values(final.attempts??{}).flatMap(a=>(a.safeOutput?.providerTurn?.toolCalls??[]).map(c=>({tool:c.name,arguments:c.arguments,reportedModel:a.reportedModel})));
const exactReplay=final.attemptKeys.length ? replay({...final,stage:'planning'},input,{eligibleAlreadyRevalidatedAttemptKeys:final.attemptKeys,onlyValid:true}) : null;
const after=await room();assert.deepEqual(beforeRoom,after);
await write('result.public.json',{room:after,board:authority.stateHash,attempted,attempts,submissions,boundary,exactReplay,finalPlanner:final.plannerResult,
  finalStage:final.stage,warnings:final.warnings,status:final.status,corrections:final.semanticCorrectionFeedbackHistory,elapsedMs:performance.now()-stackStart,decideMs:ms,
  error,returnReason:response?.reason,historyHash:setup.historyHash,roomActions:0});
console.log('single attempt result',attempts.map(a=>a.status),boundary,submissions.length,error,response?.reason);
assert(attempts.length<=1);
