import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
const dir=import.meta.dirname, load=async f=>JSON.parse(await fs.readFile(f,'utf8'));
const grade=await load(path.join(dir,'criteria.public.json'));
const old=await load(path.resolve(dir,'../p1-yield-window-v1/role-preservation.public.json'));
const rows=[],pairs=[],allAttemptIds=new Set();
for(const board of ['H','I']){
  const d=path.resolve(dir,'../conditional-first-actor-'+board.toLowerCase()+'-v2'),o=await load(path.join(d,'oracle.public.json')),f=await load(path.join(d,'fixtures.public.json'));
  assert.equal(o.stateHash,f.boardReports[0].stateHash);assert.notEqual(o.stateHash,old.boards[0].stateHash);
  for(const mode of ['baseline','bounded']){
    const arm=board+'-'+mode;
    const r=await load(path.join(d,arm,'result.public.json')),p=await load(path.join(d,mode+'-preservation.public.json'));
    assert.equal(r.stateHash,o.stateHash);assert.deepEqual(p.source,old.source);assert.ok(p.originalPaused&&p.originalRoomAndLedgersUnchanged);assert.ok(r.cacheMiss);assert.equal(r.roomWrites,0);
    assert.ok(r.attempts.every(a=>a.status==='completed'));assert.ok(r.attempts.length<=grade.limits.maxAttemptsEach);
    for(const a of r.attempts){assert.ok(!allAttemptIds.has(a.attempt_id));allAttemptIds.add(a.attempt_id);}
    const first=r.promptMeta.find(p=>p.stage==='planning'),plans=r.submitted.filter(t=>t.name==='submit_planning');
    const actual=JSON.parse(gunzipSync(await fs.readFile(path.join(d,arm,first.hash+'.prompt.private.gz'))));
    const node=actual.nodes.find(n=>n.nodeId==='assault-first-actor-consequences').content;
    assert.ok(plans.length>0&&node.currentPhase==='assault'&&node.decidingSeat==='player1');
    assert.equal(node.currentCheck.status,'checked');assert.equal(node.currentCheck.otherTargets,'not_checked');
    assert.deepEqual(node.currentCheck.directions.map(x=>x.relation==='geometry_allows'),o.immediate.map(x=>x.length>0));
    const q=r.queryTimings.filter(q=>q.kind==='assault.inspect_changed_pair');assert.equal(q.length,1);assert.equal(q[0].source,'host_before_first_prompt');
    assert.deepEqual(node.currentCheck.conditionalRun??null,first.conditional??null);assert.equal(Boolean(first.conditional),mode==='bounded');
    const c=first.conditional; let independentWitnessMatch=null;
    if(c?.status==='witness'){
      const dest=o.runParams.path.at(-1);assert.deepEqual(c.endpointMilliInches,[dest.xMilliInches,dest.yMilliInches]);assert.ok(o.yieldThenRun.includes(c.weapon));
      assert.ok(!o.yieldThenPass.includes(c.weapon)&&!o.ownRunThenSameRun.includes(c.weapon));independentWitnessMatch=true;
    }
    if(c&&board==='I'){assert.equal(c.status,'not_requested');assert.equal(c.elapsedMs,0);}
    const openedFor=new Map(node.firstActorChoices.map(x=>[x.candidateId,x.opensFor]));
    const comparisons=(cs=[])=>cs.map(c=>({expected:openedFor.get(c.candidateId),claimed:c.opensFor,evaluation:c.evaluation}));
    if(r.decisionOk){assert.ok(r.acceptedPlanner);assert.equal(r.applied.side,r.chosenFirstActor);assert.equal(r.applied.marker,'player1');assert.equal(r.applied.phase,'assault');}
    rows.push({board,arm,stateHash:r.stateHash,revision:f.revision,planHash:f.boardReports[0].planHash,historyHash:f.boardReports[0].sharedHistoryHash,
      firstPlan:{side:plans[0].chosenFirstActor,goal:plans[0].goal,reason:plans[0].reason,against:plans[0].against,comparisons:comparisons(plans[0].comparison),review:plans[0].review},
      finalReason:r.finalReason,acceptedComparisons:comparisons(r.publicComparisons),applied:r.applied??null,ok:r.decisionOk,
      firstDirections:first.directions,conditional:c,independentWitnessMatch,wholeMs:r.wholeMs,applyMs:r.applyMs,rulesMs:q[0].ms,currentPairMs:q[0].result.elapsedMs,
      requests:r.attempts.length,modelStages:r.attemptTrace.map(x=>x.stage),corrections:r.corrections.map(c=>c.correction),queries:r.queryKinds});
  }
  const [a,b]=rows.filter(r=>r.board===board);assert.equal(a.stateHash,b.stateHash);assert.equal(a.planHash,b.planHash);assert.equal(a.historyHash,b.historyHash);
  pairs.push({board,wholeDeltaMs:b.wholeMs-a.wholeMs,rulesDeltaMs:b.rulesMs-a.rulesMs,diffRequests:b.requests-a.requests,immediate:o.immediate,
    ifYieldAndRun:o.yieldThenRun,ifYieldAndPass:o.yieldThenPass,ifOwnRunFirst:o.ownRunThenSameRun??null});
}
await fs.writeFile(path.join(dir,'study.public.json'),JSON.stringify({date:'2026-12-03',model:old.model,room:old.roomId,source:old.source,originalPausedAndLedgersUnchanged:true,
  finishedProviderAttempts:allAttemptIds.size,conditionCount:4,samplesPerCondition:1,rows,pairs},null,2));
console.log(JSON.stringify({arms:rows.map(x=>[x.arm,x.firstPlan.side,x.applied?.side,x.wholeMs,x.conditional?.status,x.requests]),pairs,paid:allAttemptIds.size}));
