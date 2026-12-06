import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode,createSqliteStarcraftTmgLiveDecisionStoreV1 as sqlite} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createStarcraftTmgLiveFlashDecisionPortV1 as port,selectStarcraftTmgPlannerLocalReplayAttemptV1 as replay} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/live-flash-decision-port-v1.mjs';
const root=import.meta.dirname;
const denied=[];
const forbid=n=>()=>{denied.push(n);throw Error(n);};globalThis.fetch=forbid('network');
const items=[];
for(const arm of ['Gate','Far']){
 const source=arm==='Gate'?path.resolve(root,'../wave4-r23-deployment-reachability-20261204'):root;
 const setup=JSON.parse(gunzipSync(await fs.readFile(path.join(source,'state',arm+'-complete-input.gz'))));
 const input={...setup.input,memory:setup.input.matchMemory};
 for(const model of ['mini','luna']){
  const livePath=path.join(root,arm+'-'+model,'live'),r=JSON.parse(await fs.readFile(path.join(livePath,'result.public.json')));
  if(!r.args){items.push({arm,model,replayable:false,status:r.attempts[0]?.status});continue;}
  const db=new DatabaseSync(path.join(livePath,'live-decisions.sqlite'),{readOnly:true});
  let record,choice;
  try{for(const row of db.prepare('select payload from experiment_commits order by revision').iterate()){
   const seed=decode(row.payload),c=Object.values(seed.decisions).find(c=>c.authority.stateHash===r.board);
   if(c?.attempts?.[c.attemptKeys[0]]?.status==='completed'&&!c.processedAttemptKeys.length){record=seed;choice=c;break;}
  }}finally{db.close();}
  assert(choice);const key=choice.choiceKey,sk=record.scope.scopeKey,k=choice.attemptKeys[0],original=choice.attempts[k];
  assert.deepEqual(original.safeOutput.providerTurn.toolCalls[0].arguments,r.args);
  for(const variant of ['original','equivalent','missing-fact','wrong-board-fact','different-opinions']){
  const sourceRecord=structuredClone(record),at=sourceRecord.decisions[key].attempts[k],args=at.safeOutput.providerTurn.toolCalls[0].arguments;
  const reflection=args.deploymentDecision.reflection,ctx=choice.decisionChangeReviewContext;
  const facts=ctx.facts.filter(f=>f.material);const fn=(f)=>reflection.impacts.find(i=>i.factIds.includes(f.factId));
  if(variant!=='original'){
   const material={};
   for(const f of facts){
    const matched=fn(f);
    if(!matched && variant!=='different-opinions')continue;
    material[f.factId]={assumptionRef:matched?.assumptionRef??'plan-assumption-0',impact:variant==='different-opinions'?(f===facts[0]?'weakens':'no_material_effect'):matched.impact};
   }
   const extra=reflection.impacts.map(i=>({...i,factIds:i.factIds.filter(id=>!facts.some(f=>f.factId===id))})).filter(i=>i.factIds.length);
   args.deploymentDecision.reflection={decisionEffect:reflection.decisionEffect,material,additionalImpacts:extra};
   if(variant==='missing-fact')delete material[facts[0].factId];
   if(variant==='wrong-board-fact'){material['review-fact-stale']=material[facts[0].factId];delete material[facts[0].factId];}
   const {hashStarcraftTmgContract:hash}=await import('../wave4-offline-resume-20261204/planner-checkpoint/packages/authoritative-engine/referee-crypto-v1.mjs');
   at.outputHash=hash(at.safeOutput);
  }
  const store=sqlite({filename:':memory:'});await store.commit(sk,null,{...sourceRecord,revision:0});
  let menu=null,correction=null;
  const stop=Error('offline_boundary');
  const hook={load:store.load,async commit(scope,rev,next){const saved=await store.commit(scope,rev,next);assert(saved.ok);const c=next.decisions[key];if(c.semanticCorrectionRounds>0){correction=c.warnings.find(v=>v.startsWith('SEMANTIC_CORRECTION_REQUIRED:'));throw stop;}return saved;}};
  const agent=port({store:hook,profileCandidates:[record.selectedProfile],providerInteractionMode:'native_tools',
   providerSupervisor:{sendTurn:forbid('send'),readState:forbid('new-state')},
   profileAvailabilityPort:{check:forbid('discovery')},strategySkillPort:{resolve:forbid('new-skill')},spatialQueryPort:{query:forbid('new-query')},
   promptArtifactStore:{put:({artifact})=>{const stage=artifact.nodes.find(n=>n.nodeId==='agent-stage').content.stage;
    assert.equal(stage,'action');const props=artifact.agentLoop.tools.find(t=>t.function.parameters.properties?.selection)?.function.parameters.properties;
    menu={stage,kinds:props?.selection?.properties?.kind?.enum??[],candidates:props?.candidateId?.enum??[]};throw stop;},release:forbid('release')}});
  try{await agent.decide(input);}catch(e){if(e!==stop)throw e;}
  const after=await store.load(sk);store.close();const saved=after.decisions[key];
  assert.equal(after.usage.providerCalls,record.usage.providerCalls);
  assert.deepEqual(saved.attempts[k].safeOutput,at.safeOutput);assert.equal(saved.attempts[k].outputHash,at.outputHash);
  const signed=saved.stage==='action'&&saved.plannerResultAttemptKey===k;
  const decision=saved.plannerResult;const row=setup.rows.find(x=>x.candidateId===decision?.recommendedCandidateId);
  let exact=null;
  if(signed){
   assert(menu);assert.equal(replay(saved,input,{eligibleAlreadyRevalidatedAttemptKeys:[k],onlyValid:true}),k);
   if(row&&decision.formationIntentSource?.kind==='certified_deployment_instantiation'){
    const q=setup.receipts.find(x=>x.queryReceiptHash===decision.formationIntentSource.queryReceiptHash);
    assert.equal(q.result.actionHash,row.actionHash);assert.deepEqual(menu.kinds,['host_exact']);assert.deepEqual(menu.candidates,[row.candidateId]);exact=row.actionHash;
   }
  }
  const expected=variant==='different-opinions'||((variant==='original'||variant==='equivalent')&&model==='luna');
  assert.equal(!!signed,expected,JSON.stringify({arm,model,variant,correction}));
  items.push({arm,model,variant,synthetic:variant!=='original',replayable:true,signed,firstLiveSigned:r.boundary?.accepted??false,originalOutputHash:original.outputHash,correction,menu,exact,providerCalls:0});
  }
 }
}
assert.deepEqual(denied,[]);
await fs.writeFile(path.join(root,'keyed-replay.public.json'),JSON.stringify({items,newProviderCalls:0,roomActions:0},null,2)+'\n');
console.log(items.map(x=>[x.arm,x.model,x.signed,!!x.exact]));
