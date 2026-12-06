import assert from 'node:assert/strict';
import fs from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import {directory} from './poland-budget-root.mjs';
import {openQueue,register,solverVersion,unpack} from './poland-long-jobs.mjs';
import {describe} from './poland-long-policy.mjs';
import {equippedStudyId,restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {requestContinuation} from './poland-search-receipt.mjs';
import {openGrid,verifyGridReceipt,gridReceipt} from './poland-opening-grid-store.mjs';
import {placementWindow,gridPoint,gridOrdinal,translateEntry} from './poland-deployment-grid.mjs';
import {gridBoundary} from './poland-grid-bound.mjs';
import {verifyGridBound} from './poland-verify-grid-bound.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const args=process.argv.slice(2);
const once=args.length===1&&args[0]==='--next';
const follow=once||args.length===1&&args[0]==='--work';
if (!follow&&(!args.length||args.some(a=>!/^--(?:per-lane=[1-9]\d*|unit=[\w-]+|base=[a-f0-9]{64})$/.test(a))))
  throw Error('Pass --per-lane=N with optional --unit=pieceId or --base=registeredOpeningJob');
const option=k=>args.find(a=>a.startsWith('--'+k+'='))?.split('=')[1];
const limit=Number(option('per-lane'));
assert(follow||(Number.isSafeInteger(limit)&&limit>0));
const unit=option('unit'),chosen=option('base');
const local=name=>JSON.parse(fs.readFileSync(new URL(name,directory)));
const source=restoreEquippedPolandRoom(),cold=restoreEquippedPolandRoom({reuse:false});
const original=source.root, live=studyFor(original,{},source.room);
const opening=local('equipped-match/opening-segments.public.json'),version=solverVersion();
assert.equal(opening.version,version); assert.equal(opening.source,original.stateHash);
assert.equal(original.matchBindingHash,local('equipped-release/first-deployment.public.json').binding);
assert.equal(cold.root.journalHeadHash,original.journalHeadHash);
const queue=openQueue(),db=openGrid();
try {
  const key=hash([opening.binding,opening.source,opening.journal]);
  const env=unpack(queue.prepare('SELECT envelope FROM root WHERE id=?').get(key).envelope);
  assert.equal(hash(env.state),original.stateHash); assert.equal(env.roomId,equippedStudyId);
  assert.equal(env.matchBindingHash,opening.binding); assert.equal(env.journalHeadHash,opening.journal);
  const table=studyFor(env,{},source.room),menu=table.menu(env),actual=live.menu(original);
  assert.equal(menu.space.legalSpaceHash,opening.legalSpace); assert.equal(menu.side,actual.side);
  function laneFor(job) {
    const saved=queue.prepare('SELECT proposal,action FROM job WHERE id=? AND root=? AND version=?').get(job,key,version);
    assert(saved,'Base must be a registered choice at this first deployment');
    const base=JSON.parse(saved.proposal);assert.equal(hash(base),saved.action);
    const domain=menu.space.parameterDomains.find(d=>d.domainId===base.domainId);
    assert(domain?.actionType==='deploy'&&(!unit||unit===domain.pieceId));
    const edge=domain.constraints.entrySegments.find(e=>e.segmentId===base.parameters.entrySegmentId);
    assert(edge);const window=placementWindow(domain,edge,base);
    const id=hash(['opening-grid/v1',original.matchBindingHash,original.journalHeadHash,key,job,window]);
    const p=base.parameters,leader=p.path.at(-1);
    const shape=hash({leader:p.leadingModelId,path:p.path.map(m=>({...m,xMilliInches:m.xMilliInches-leader.xMilliInches,
      yMilliInches:m.yMilliInches-leader.yMilliInches})),placements:p.placements.map(m=>({...m,xMilliInches:m.xMilliInches-leader.xMilliInches,
      yMilliInches:m.yMilliInches-leader.yMilliInches}))});
    db.prepare('INSERT OR IGNORE INTO lane VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(id,version,original.stateHash,original.matchBindingHash,
      original.journalHeadHash,env.matchBindingHash,domain.pieceId,edge.segmentId,job,shape,JSON.stringify(window));
    return {id,base,domain,edge,window,unit:domain.pieceId,entry:edge.segmentId};
  }
  const completed=db.prepare('SELECT 1 FROM probe WHERE lane=? AND ordinal=?');
  const rejectable=new Set(['PROPOSAL_INVALID','PARAMETER_INVALID','PARAMETER_DOMAIN_VIOLATION']);
  function probe(lane,ordinal) {
    if (completed.get(lane.id,ordinal)) return;
    const point=gridPoint(lane.window,ordinal);
    const proposal=translateEntry(lane.base,lane.domain,lane.edge,point);
    const check=live.engine.preview({envelope:original,seatAuthority:live.auth[actual.side],proposal,
      expectedLegalSpaceHash:actual.space.legalSpaceHash,expectedStateHash:original.stateHash,
      expectedStateRevision:original.stateRevision,expectedMatchBindingHash:original.matchBindingHash});
    let action=hash(proposal),job=null,r=null,reason=null;
    if (!check.ok) {
      const code=check.error?.code??check.reason;
      assert(rejectable.has(code),JSON.stringify(check.error??check.reason));
      reason={code,message:check.error?.message??check.message??code};
    } else {
      const core=check.preview.core;action=core.proposalHash;
      const expected=core.proposal.parameters,lead=expected.path.at(-1);
      assert.equal(expected.entryAlongEdgeMilliInches,point.along);
      assert.deepEqual(lead,proposal.parameters.path.at(-1));assert.deepEqual(expected.placements,proposal.parameters.placements);
      const candidate=table.engine.preview({envelope:env,seatAuthority:table.auth[menu.side],proposal:core.proposal});
      assert(candidate.ok,JSON.stringify(candidate.error));
      const mirror=candidate.preview.core;assert.equal(mirror.proposalHash,action);
      assert.equal(hash(mirror.action),hash(core.action));
      const applied=live.commit(original,actual,core.proposal,'opening-grid-'+action);r=applied.receipt;
      verifyGridReceipt(r,{unit:lane.unit,entry:lane.entry,source:original.stateHash,binding:original.matchBindingHash,parent:original.journalHeadHash});
      assert.equal(r.legalSpaceHash,actual.space.legalSpaceHash);
      const replay=cold.room.engine.replay({initialEnvelope:cold.root,journal:[r]});
      assert(replay.ok,JSON.stringify(replay.error));
      assert.equal(replay.envelope.stateHash,applied.envelope.stateHash);assert.equal(replay.envelope.journalHeadHash,r.journalHash);
      const piece=replay.envelope.state.pieces.find(v=>v.id===lane.unit);
      assert.equal(piece.deploymentStatus,'deployed');
      const positions=[{...lead,modelId:expected.leadingModelId},...expected.placements];
      assert.equal(positions.length,piece.models.length);
      for (const pose of positions) {
        const m=piece.models.find(m=>m.id===pose.modelId);
        assert(m?.isOnField&&!m.isDestroyed);
        assert.equal(Math.round(1000*m.xInches),pose.xMilliInches);assert.equal(Math.round(1000*m.yInches),pose.yMilliInches);
        assert.equal(m.baseRotationDegrees??0,pose.rotationDegrees??0);
      }
      job=register(queue,env,mirror.proposal,{...describe(menu,mirror.proposal),ruleActionHash:hash(mirror.action)});
      assert(requestContinuation(queue,job));
    }
    db.exec('BEGIN IMMEDIATE');
    try {
      if (!completed.get(lane.id,ordinal)) {
        if (r) db.prepare('INSERT OR IGNORE INTO witness VALUES(?,?)').run(r.journalHash,JSON.stringify(r));
        db.prepare('INSERT INTO probe VALUES(?,?,?,?,?,?,?,?)').run(lane.id,ordinal,point.along,point.depth,action,job,r?.journalHash??null,
          reason?JSON.stringify(reason):null);
      }
      db.exec('COMMIT');
    } catch(error) {db.exec('ROLLBACK');throw error;}
    console.log(lane.unit,lane.entry,ordinal,point.along,point.depth,job??reason.code,r?.journalHash??reason.message);
  }
  const counts=db.prepare('SELECT count(*) AS count FROM probe WHERE lane=?'),verifiedBounds=new Map(),rawCursors=new Map();
  function firstRaw(lane){
    let n=rawCursors.get(lane.id)??0;
    while(completed.get(lane.id,n))n++;
    rawCursors.set(lane.id,n);return n;
  }
  const currentBound=db.prepare('SELECT proof,nextIndex FROM boundary WHERE lane=?');
  const advanceBound=db.prepare('UPDATE boundary SET nextIndex=max(nextIndex,?) WHERE lane=?');
  const noShortcut=new Set();
  const anchor=db.prepare('SELECT journal FROM probe WHERE lane=? AND ordinal=0');
  function nextCandidate(lane){
    let saved=currentBound.get(lane.id);
    if(!saved&&!noShortcut.has(lane.id)){
      const signed=anchor.get(lane.id)?.journal;
      if(signed){
        const proof=verifyGridBound(db,original,live,actual,lane,gridReceipt(signed));
        if(proof)saved=currentBound.get(lane.id);else noShortcut.add(lane.id);
      }
    }
    if(!saved)return {ordinal:firstRaw(lane)};
    let checked=verifiedBounds.get(lane.id);
    if(!checked){
      const cert=JSON.parse(saved.proof),receipt=gridReceipt(cert.receipt);
      assert.equal(receipt.preStateHash,original.stateHash);
      assert.equal(receipt.previousJournalHash,original.journalHeadHash);
      const fresh=gridBoundary(original.state,lane.domain,lane.edge,lane.base,lane.window,receipt);
      // A different rules version invalidates the geometric shortcut. Native previews remain available.
      if(!fresh||fresh.digest!==cert.digest)return {ordinal:firstRaw(lane)};
      checked=fresh.inside;verifiedBounds.set(lane.id,checked);
    }
    let i=saved.nextIndex;
    for(;i<checked.total;i++){
      const raw=gridOrdinal(lane.window,gridPoint(checked,i));
      if(!completed.get(lane.id,raw))return {ordinal:raw,cursor:i+1};
    }
    return {ordinal:null,cursor:i};
  }
  function advanceOne(lane){
    const choice=nextCandidate(lane);
    const exhausted=choice.ordinal===null||choice.ordinal>=lane.window.total;
    if(!exhausted)probe(lane,choice.ordinal);
    if(choice.cursor!==undefined)advanceBound.run(choice.cursor,lane.id);
    return !exhausted;
  }
  if (follow) {
    const todo=db.prepare("SELECT job,wanted FROM request WHERE version=? AND status IN ('queued','running') ORDER BY updated,job LIMIT 1");
    for (;;) {
      const task=todo.get(version);
      if (!task) {if(once)break;await delay(3000);continue;}
      try {
        const lane=laneFor(task.job),count=counts.get(lane.id).count;
        let exhausted=false;
        if(count<task.wanted){
          db.prepare("UPDATE request SET status='running' WHERE job=?").run(task.job);
          exhausted=!advanceOne(lane);
        }
        db.prepare("UPDATE request SET status=CASE WHEN wanted<=? OR ? THEN 'complete' ELSE 'queued' END,updated=? WHERE job=?")
          .run(counts.get(lane.id).count,Number(exhausted),Date.now(),task.job);
      } catch(error) {
        if (error.errcode===5) {await delay(1000);continue;}
        db.prepare("UPDATE request SET status='error',error=?,updated=? WHERE job=?").run(error.message.slice(0,500),Date.now(),task.job);
        console.error(task.job,error.stack);if(once)throw error;
      }
      if(once)break;
    }
  } else {
    const seeds=chosen?[chosen]:opening.rows.filter(r=>!unit||r.unit===unit).map(row=>row.jobs[0]);
    assert(seeds.length);
    const lanes=seeds.map(laneFor);
    let advanced;
    do {
      advanced=false;
      for(const lane of lanes)if(counts.get(lane.id).count<limit&&advanceOne(lane))advanced=true;
    } while(advanced);
  }
} finally { db.close();queue.close(); }
