import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const root=import.meta.dirname;
const [arm,model,mode]=process.argv.slice(2);
const models={mini:'gpt-5.4-mini',luna:'gpt-5.6-luna',sol:'gpt-6.2-sol'};
assert(['Gate','Far'].includes(arm)&&model==='luna'&&['preflight','live'].includes(mode));
assert.equal(mode,'preflight');
const live=false, cell=path.join(root,arm+'-'+model),out=path.join(cell,'final-preflight');
const read=async f=>JSON.parse(await fs.readFile(f)), unzip=async f=>JSON.parse(gunzipSync(await fs.readFile(f)));
const dump=async(f,v)=>fs.writeFile(f,JSON.stringify(v,null,2)+'\n',{mode:0o600});
const formal=path.resolve(root,'../wave4-offline-resume-20261204/planner-checkpoint');
const core=f=>import(path.join(formal,'packages',f));
const transport=path.resolve(root,'../wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime/scripts/support');
const gate=path.resolve(root,'../wave4-r23-deployment-reachability-20261204');
const far=path.resolve(root,'../wave4-r23-raptor-intervention-20261204');
const restart='/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-hosted-agent/stukov-taldarim-dual-authored/restarts/r0-official-zone-20261203';
const launch=await read(path.join(restart,'launch.public.json'));
const {createStarcraftTmgLiveOpponentProviderStackV1:createStack,routedStrategySnapshot}=await core('online-agent-session/live-opponent-provider-stack-v1.mjs');
const {createProviderProfile}=await core('character-agent/contracts-v1.mjs');
const {hashStarcraftTmgContract:hash}=await core('authoritative-engine/referee-crypto-v1.mjs');
const {decodeStarcraftTmgLiveDecisionRecordV1:decode,createSqliteStarcraftTmgLiveDecisionStoreV1:sqlite}=await core('online-agent-session/sqlite-live-decision-store-v1.mjs');
const {selectStarcraftTmgPlannerLocalReplayAttemptV1:replay}=await core('online-agent-session/live-flash-decision-port-v1.mjs');
const {deploymentAssertionVersion:version}=await core('online-agent-session/referee-deployment-facts-v4.mjs');
const {DECISION_CHANGE_REVIEW_V1}=await core('online-agent-session/decision-change-review-v1.mjs');
const {wave4OriginalBattleProfile:base}=await import(path.join(transport,'wave4-original-openai-worker.mjs'));
const {readWave4DevelopmentCredential:cred}=await import(path.join(transport,'wave4-development-keychain.mjs'));
const {integrity,schemaVersion,contractVersion,credentialPolicy,...settings}=base;
const profile=createProviderProfile({...settings,providerProfileId:'starcraft-tmg.wave4.paired.'+model+'.v1',model:models[model],
  reasoningEffort:'low',extensions:{...settings.extensions,nativeToolProtocol:'responses_first_plan_v1',explicitResponsesEffort:true}});
assert.equal(profile.retryPolicy.maxAttempts,1);assert.equal(profile.retryPolicy.internalRetry,false);
globalThis.fetch=()=>{throw Error('PARENT_NETWORK_FORBIDDEN');};
function query(file,sql,...params){const db=new DatabaseSync(file,{readOnly:true});try{db.exec('PRAGMA busy_timeout=15000');return db.prepare(sql).all(...params);}finally{db.close();}}
async function room(){
 const [row]=query(path.join(launch.roomDirectory,'room.sqlite'),"select r.state_revision revision,json_extract(j.payload_json,'$.payload.postStateHash') stateHash from sc_rooms r join sc_public_journal j on j.room_id=r.room_id where r.room_id=? and json_extract(j.payload_json,'$.type')='accepted_transition' order by j.sequence desc limit 1",launch.roomId);
 assert.equal(row.revision,29);assert.equal(row.stateHash,'1d40e4afe0d046cf3389c349c384a53c5f7125a5ef95cbf994143463cb668ab8');assert((await read(path.join(restart,'watch/runner-maintenance.request.public.json'))).hold);return {...row,hold:true};
}
const before=await room();
const setup=await unzip(path.join(root,'state',arm+'-complete-input.gz'));
const input={...setup.input,memory:setup.input.matchMemory};
const proof=(await read(path.join(root,arm,'proof.public.json'))).probe;
assert.equal(input.spatialObservation.stateHash,proof.authority.stateHash);assert.equal(proof.roll,3);
const board=input.spatialObservation.stateHash;
const recordDB=f=>decode(query(f,'select record_json from sc_live_decision_records')[0].record_json);
const record=recordDB(path.join(gate,'Gate-planning','live-decisions.sqlite'));
const orig=Object.values(record.decisions).find(c=>c.authority.stateRevision===23);
const space=input.spatialActionSpace;
const authority={...space.authority,spatialActionSpaceHash:space.actionSpaceHash};
const key='choice-'+hash({scopeKey:record.scope.scopeKey,stateHash:authority.stateHash,legalSpaceHash:authority.legalSpaceHash,actionSpaceHash:space.actionSpaceHash});
const index=[...space.finiteActions.map(r=>({kind:'finite',id:String(r.candidateId),proposal:{kind:'finite',actionKey:String(r.candidateId)},action:r.action||null})),...space.parameterDomains.map(r=>({kind:'parameterized',id:String(r.domainId),proposal:null,action:r}))];
const choice={choiceKey:key,status:'generating',authority,actionIndex:index,currentPlan:input.planState.plan,
 comparisonPolicy:'scoped',candidateFactCitationScope:'menu',deploymentChoiceReviewVersion:version,stage:'planning',plannerResult:null,
 attemptKeys:[],processedAttemptKeys:[],providerContinuationMessages:[],queryReceipts:setup.receipts,queryRounds:0,stageQueryRounds:1,proposalValidationRounds:0,semanticCorrectionRounds:0,stageCorrectionRounds:0,
 terminalFormatRepairPending:false,lastSemanticFailureSignature:null,repeatedSemanticFailureCount:0,unavailableCandidateIds:[],warnings:[],completedDecision:null,createdAt:orig.createdAt,completedAt:null,
 deploymentPeerEvidence:{authority,rows:[...setup.rows].reverse(),scope:'Two complete native-validated deployments at the top entry; each row is one exact formation. A fixed-roll comparison is attached.',conditionalAssaultProbe:proof}};
assert.equal(choice.authority.stateHash,board);
record.decisions={...Object.fromEntries(Object.entries(record.decisions).filter(([,c])=>c.authority.stateRevision<23)),[key]:choice};
record.selectedProfile={...record.selectedProfile,model:profile.model,profileRef:{id:profile.providerProfileId,version:profile.version,hash:profile.integrity.hash}};
record.budget.maxProviderCalls=record.usage.providerCalls+1;record.revision=0;
if(live){const checked=await read(path.join(root,'offline.public.json'));
 assert.equal(checked.newProviderCalls,0);
 assert(checked.items.some(row=>row.variant==='original' && row.signed && row.exact));
 assert(checked.items.some(row=>row.variant==='archived-wrong' && !row.signed));
 const q=await read(path.join(root,'qualified.public.json'));assert(q.ok && q.cells[arm+'-'+model]);assert(!(await fs.stat(path.join(cell,'dispatch.once')).then(()=>true,()=>false)));}
await fs.mkdir(out,{recursive:true,mode:0o700});
const dbFile=path.join(out,'live-decisions.sqlite'), store=sqlite({filename:dbFile});
try{if(!await store.load(record.scope.scopeKey))assert((await store.commit(record.scope.scopeKey,null,record)).ok);}finally{store.close();}
const monitor=new DatabaseSync(dbFile);
try{monitor.exec("CREATE TABLE IF NOT EXISTS experiment_commits(revision INTEGER PRIMARY KEY, recorded_ms INTEGER, payload TEXT); CREATE TRIGGER IF NOT EXISTS test_commit AFTER UPDATE ON sc_live_decision_records BEGIN INSERT OR IGNORE INTO experiment_commits VALUES(new.revision,CAST(unixepoch('subsec')*1000 AS INTEGER),new.record_json); END;");}finally{monitor.close();}
const ss=record.strategySkillSnapshot;const entries=ss.skills.map((skill,i)=>({role:ss.skillRefs[i].role,skill,ownFaction:ss.ownFaction,opponentFaction:ss.opponentFaction,factionRecordKey:ss.ownFaction}));
assert.equal(routedStrategySnapshot(entries,ss.ownFaction,ss.opponentFaction).skillSetHash,ss.skillSetHash);
let stack,meta,startEpoch,elapsed,returned,error,actionMenu=null;
try{
 stack=await createStack({roomId:launch.roomId,seatKey:'player2',matchBinding:input.roomProjection.matchBinding,dataDirectory:out,ownFaction:ss.ownFaction,opponentFaction:ss.opponentFaction,strategyEntries:entries,providerProfiles:[profile],matchMode:'agent_vs_agent',providerInteractionMode:'native_tools',requestOutputLimit:4096,maxProviderCalls:record.budget.maxProviderCalls,deploymentChoiceReviewVersion:version,comparisonPolicy:'scoped',decisionChangeReviewPolicyVersion:DECISION_CHANGE_REVIEW_V1,maxPlanningQueryRounds:1,maxActionQueryRounds:1,maxRecoveryOutputUnits:32768,
 credentialIngress:async()=>({credentialBytes:live?await cred():Buffer.from('offline-no-provider-credential-value')}),
 readRetainedPromptArtifact:async h=>{assert.match(h,/^[0-9a-f]{64}$/);return read(path.join(launch.roomDirectory,'player2',h+'.prompt.json'));},
 spatialQueryPort:{metadata:{directExactQueries:['space.solve_formation','instantiate_parameterized_action']},query(){throw Error('NO_ADDITIONAL_QUERY');}},
 onPromptArtifact:async a=>{
  const node=id=>a.nodes.find(n=>n.nodeId===id)?.content;
  if(node('agent-stage')?.stage==='action'){
   const fields=a.agentLoop.tools.find(t=>t.function.parameters.properties?.selection)?.function.parameters.properties;
   actionMenu={kinds:fields?.selection?.properties?.kind?.enum??[],candidates:fields?.candidateId?.enum??[]};
   throw Error('OFFLINE_STOP_BEFORE_ACTION');
  }
  assert(node('agent-stage')?.terminalSubmissionForced);const v=node('deployment-choice-review');assert.deepEqual(v.placements.map(x=>[x.unit,x.models,x.cost,x.remainingSupply,x.contact]),[['Sentry',2,1,1,'unreachable'],['Zealot',3,2,0,arm==='Gate'?'reachable':'unreachable']]);
  {
   assert.equal(node('decision-change-review').authority.stateHash,board);
   const material=node('decision-change-review').facts.filter(f=>f.material);
   assert.deepEqual(material.map(f=>f.subject).sort(),['player1-exact-repair-3','special:1:infested_missile_turret:2'].sort());
   for(const branch of a.agentLoop.tools[0].function.parameters.properties.deploymentDecision.anyOf.slice(0,2)){
    const reflected=branch.properties.reflection.properties;const checks=reflected.material;
    await dump(path.join(out,'material-shape.json'),{material:material.map(f=>({id:f.factId,name:f.after?.name??f.subject,kind:f.kind})),reflected});
    assert.deepEqual([...checks.required].sort(),material.map(f=>f.factId).sort());assert.equal(reflected.additionalImpacts.minItems??0,0);
    assert(material.every(f=>checks.properties[f.factId].description===[f.kind,f.after?.name??f.subject].join(' / ')));
    assert(Object.values(checks.properties).every(v=>v.properties.impact.enum.includes('no_material_effect')));
   }
  }
  const branches=a.agentLoop.tools[0].function.parameters.properties.deploymentDecision.anyOf;
  for(const branch of branches.slice(0,2)){
    assert.deepEqual(branch.properties.byPlacement.required,v.placements.map(p=>p.placement));
    assert(!branch.properties.priority && !branch.properties.counterweight);
    assert.deepEqual(branch.properties.contactAssessment.required,[v.observation.observedFactRef]);
    assert(!branch.properties.reason && !branch.properties.contactWeight);
    assert.equal(v.certifiedContact.attacker.unitId,proof.attacker);assert.equal(v.certifiedContact.attacker.name,'Raptor (Zergling)');
    assert.equal(v.certifiedContact.target.unitId,proof.target);assert.equal(v.certifiedContact.target.name,'Stalker');
    assert.equal(v.certifiedContact.target.modelId,proof.targetModel);assert.equal(v.certifiedContact.factRef,v.observation.observedFactRef);
    assert.equal(v.certifiedContact.proofRef,proof.evidenceRef);assert.equal(v.certifiedContact.stateHash,board);
  }
  assert.equal(v.observation.actor,proof.attacker);assert.equal(v.observation.target,proof.target);assert.equal(v.observation.roll,3);
  assert.equal(v.placements[0].availablePriorities.includes('deny_tested_contact'),arm==='Gate');assert(!v.placements[1].availablePriorities.includes('deny_tested_contact'));
  assert.deepEqual(a.agentLoop.tools.map(t=>t.function.name),['submit_planning']);
  const opening=node('opening-deployment-comparison').evidence.filter(e=>e.status==='exact').map(e=>e.pieceId).sort();assert.deepEqual(opening,['player2-exact-repair-1','sentry']);
  const makeBinding=()=>({promptPack:a.promptPack,nodes:a.nodes,tools:a.agentLoop,contract:a.responseContract});
  meta={arm,model:profile.model,profileHash:profile.integrity.hash,board,history:setup.historyHash,promptHash:a.promptArtifactHash,seatPayloadHash:hash(makeBinding()),sourcePlanHash:hash(input.planState.plan),placementParametersHash:hash(setup.rows.map(r=>setup.receipts.find(s=>s.queryReceiptHash===r.receiptHash).result.canonicalParameters)),placements:v.placements,observation:v.observation,certifiedContact:v.certifiedContact,opening};
  await fs.writeFile(path.join(out,'prompt.private.gz'),gzipSync(JSON.stringify(a)),{mode:0o600});
  if(!live){await dump(path.join(out,'checked.json'),meta);throw Error('OFFLINE_PREFLIGHT_DONE');}
  const q=await read(path.join(root,'qualified.public.json'));assert.equal(meta.seatPayloadHash,q.cells[arm+'-'+model]);assert.deepEqual({...meta,promptHash:null},{...await read(path.join(cell,'preflight','checked.json')),promptHash:null});
  for(const [file,expected] of Object.entries(q.product)){assert.equal(createHash('sha256').update(await fs.readFile(path.join(formal,file))).digest('hex'),expected);}
  await fs.writeFile(path.join(cell,'dispatch.once'),JSON.stringify({board,model:profile.model,seedHash:meta.seatPayloadHash}),{flag:'wx',mode:0o600});
 }});
 startEpoch=Date.now();const start=performance.now();try{returned=await stack.decisionPort.decide(input);}finally{elapsed=performance.now()-start;}
}catch(e){error=e.message?.slice(0,260);}finally{await stack?.close();}
const attempts=query(path.join(out,'provider-attempts.sqlite'),'select attempt_id,status,usage_known,reported_input_units,reported_output_units,dispatched_at,settled_at from sc_provider_attempts');
if(!live){assert(await fs.stat(path.join(out,'checked.json')).then(()=>true,()=>false),JSON.stringify({error,returned:returned?.reason}));assert(meta,JSON.stringify({error,returned:returned?.reason}));assert.equal(attempts.length,0);console.log(arm,model,meta.seatPayloadHash);process.exit(0);}
let boundary,cold;
for(const r of query(dbFile,'select recorded_ms,payload from experiment_commits order by revision')){
 const c=decode(r.payload).decisions[key];if(!c?.plannerResultAttemptKey && !c?.semanticCorrectionRounds)continue;
 boundary={accepted:!!c.plannerResultAttemptKey,elapsedMs:r.recorded_ms-startEpoch,issue:c.warnings.find(w=>w.startsWith('SEMANTIC_CORRECTION_REQUIRED:'))??null};
 if(boundary.accepted){
  const k=c.plannerResultAttemptKey;assert.equal(replay(c,input,{eligibleAlreadyRevalidatedAttemptKeys:[k],onlyValid:true}),k);
  const id=c.plannerResult.recommendedCandidateId,row=setup.rows.find(r=>r.candidateId===id);
  cold={placementTradeoff:c.plannerResult.placementTradeoff??null,candidateId:id,actionHash:c.plannerResult.deploymentChoiceReview?.selectedPlacement??null,pinned:c.plannerResult.formationIntentSource??null,outputHash:c.attempts[k].outputHash};
  if(row)assert.equal(row.actionHash,cold.actionHash);
 }break;
}
const end=recordDB(dbFile).decisions[key], attempt=end.attempts?.[end.attemptKeys[0]];
assert.deepEqual(await room(),before);assert(attempts.length<=1);
const args=attempt?.safeOutput?.providerTurn?.toolCalls?.[0]?.arguments??null;
const result={arm,model:profile.model,serverModel:attempt?.reportedModel??null,providerEvidence:attempt?.providerEvidence??null,effort:'low',room:before,roomActions:0,board,seatPayloadHash:meta?.seatPayloadHash,attempts,boundary,cold,actionMenu,decideMs:elapsed,stop:returned?.reason??error,providerTransportProgress:attempt?.providerTransportProgress??null,http:attempt?.providerHttpStatus??null,outputHash:attempt?.outputHash??null,args};
await dump(path.join(out,'result.public.json'),result);
console.log(arm,model,attempts[0]?.status,boundary?.accepted,args?.deploymentDecision?.choice,result.serverModel,result.http);
