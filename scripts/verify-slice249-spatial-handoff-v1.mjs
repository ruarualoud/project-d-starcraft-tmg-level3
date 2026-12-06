import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {resumeSlice249FixtureV1} from './support/slice249-resume-fixture-v1.mjs';
import {createActiveSandboxRoomPortV1} from '../packages/strategy-skills/active-sandbox-room-port-v1.mjs';
import {createActiveSandboxExplorationV1} from '../packages/strategy-skills/active-sandbox-exploration-v1.mjs';
import {createActiveSandboxAgentDriverV1} from '../packages/strategy-skills/active-sandbox-agent-driver-v1.mjs';
import {compileActiveSandboxProviderArtifactV1} from '../packages/strategy-skills/active-sandbox-provider-artifact-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';

const [source,live,configFile,out]=process.argv.slice(2),id='spatial-query-handoff';
await fs.mkdir(out,{recursive:true,mode:0o700});
const report={status:'running',checks:[],realModelCalls:0,newNativeActions:0,originalRoomWrites:0};
let roomStore,store;
try{
  const resumed=await resumeSlice249FixtureV1({source,live,configFile,roomFile:out+'/room.sqlite'});
  roomStore=resumed.roomStore;
  const roomPort=createActiveSandboxRoomPortV1({roomRuntime:resumed.fixture.roomRuntime,
    rulesRuntime:resumed.fixture.rulesRuntime,bindings:resumed.bindings,sourceRoomIds:[resumed.owner.roomId]});
  const initial=await roomPort.observe('s249-agent-player1');
  assert.equal(initial.stateRevision,2);
  const sourceDb=new DatabaseSync(live+'/exploration.sqlite',{readOnly:true});
  const old=JSON.parse(sourceDb.prepare('select record_json from sc_postgame_review_v2 where review_id=?')
    .get('sandbox-agent-pilot').record_json);sourceDb.close();
  const framePort={async capture(o){return {ref:`${o.branchId}-r${o.stateRevision}-${o.seat}.png`,
    stateHash:o.stateHash,seat:o.seat,mimeType:'image/png'};},async read(f){return fs.readFile(live+'/'+f.ref);}};
  let nativeQueries=0,sends=0;
  const port={...roomPort,async queryFacts(...args){nativeQueries++;return roomPort.queryFacts(...args);}};
  store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/queries.sqlite'});
  let sandbox=createActiveSandboxExplorationV1({store,roomPort:port,framePort});
  await sandbox.create({id,source:{...old.source,engineeringContinuationAfterSavedActions:2},
    branches:old.branches,bundlesBySeat:old.bundlesBySeat,maxActionsPerTrial:1});
  await sandbox.propose(id,0,{goal:'核对当前单位间距和控制资格',hypothesis:'几何距离与控制资格是不同事实',
    expectedObservation:'四个同源查询分别返回范围明确的结果',disconfirmingObservation:'工具结果缺失或跨状态',limits:'工程查询验收，不证明策略优劣'});
  const units=initial.facts.pieces.filter(p=>p.isOnField&&!p.isDestroyed&&p.models?.some(m=>m.isOnField&&!m.isDestroyed));
  const a=units.find(p=>p.sideKey===initial.seat),b=units.find(p=>p.sideKey!==initial.seat);
  const model=p=>p.models.find(m=>m.isOnField&&!m.isDestroyed);
  const reference=p=>({unitId:p.id,modelId:model(p).id});
  const requests=[
    {kind:'spatial',queryKind:'base_edge_distance',arguments:{source:reference(a),target:reference(b)}},
    {kind:'spatial',queryKind:'within_and_wholly_within',arguments:{source:reference(a),targetUnitId:b.id,rangeMilliInches:3000}},
    {kind:'spatial',queryKind:'mission_marker_control',arguments:{}},
    {kind:'spatial',queryKind:'space.inspect_relationships',arguments:{subjectUnitIds:[a.id],targetIds:[b.id],intent:'观察当前底盘关系，不推断未来动作'}},
    {kind:'spatial',queryKind:'base_edge_distance',arguments:{subjectUnitIds:[a.id],targetIds:[b.id]}},
  ];
  const outputs=[];
  const sessionForSeat=async()=>({profile:{model:'injected-semantic-queries'},
    compile:o=>compileActiveSandboxProviderArtifactV1({observation:o,sessionId:'spatial-handoff',sessionBindingHash:'c'.repeat(64)}),
    async send(artifact){
      const current=JSON.parse(artifact.nodes.find(n=>n.nodeType==='user-message').content.text);
      assert.equal(current.availableQueries.length,4);
      assert(artifact.nodes.some(n=>n.nodeType==='frozen-strategy-assets'));
      const delivered=artifact.nodes.find(n=>n.nodeType==='native-query-results')?.content||[];
      assert.equal(delivered.length,sends);
      for(let i=0;i<delivered.length;i++)assert.deepEqual(delivered[i].result,outputs[i]);
      const query=requests[sends++];assert(query);return {ok:true,output:{sandbox:{query}}};
    }});
  let driver=createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat});
  for(const request of requests){
    const next=await driver.step(id);outputs.push(next.result);
    await fs.writeFile(out+'/query-results.json',JSON.stringify(outputs,null,2));
    assert.equal(next.status,'awaiting_reply');
    assert.equal(next.result.stateRevision,initial.stateRevision);
    assert.equal(next.result.seat,initial.seat);
    assert.equal(next.result.source,'shared_native_spatial_runtime');
  }
  report.checks.push('Five outer-driver semantic queries reach the real shared spatial runtime; each result reaches the next prompt unchanged.');
  report.receiptSummaries=outputs.map(o=>({queryKind:o.receipt.queryKind,precision:o.receipt.precision,status:o.receipt.status,reason:o.receipt.reason}));
  assert(outputs.slice(0,4).every(o=>o.receipt.status!=='unknown'&&o.receipt.precision!=='unknown'),JSON.stringify(report.receiptSummaries));
  const invalid=outputs[4].receipt;assert(invalid.status==='unknown'||invalid.precision==='unknown');
  assert.equal(invalid.result,null);assert(invalid.repairContext?.expectedArguments);
  const marker=outputs[2].receipt.result;assert.equal(marker.awardedVictoryPoints,false);
  assert(Array.isArray(marker.markerResults)&&marker.markerResults.length>0);
  await assert.rejects(()=>roomPort.queryFacts({...initial,stateRevision:initial.stateRevision+1},requests[0]),/SANDBOX_OBSERVATION_STALE/);
  await assert.rejects(()=>roomPort.queryFacts(initial,{...requests[2],arguments:{stateHash:initial.stateHash}}),/HOST_BINDING_FORBIDDEN/);
  report.checks.push('Current Native control is distinct from awarded VP; invalid geometry remains unknown with its correction contract; stale state and model-owned bindings rejected.');
  const saved=await sandbox.read(id),queryCount=nativeQueries;
  store.close();store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/queries.sqlite'});
  sandbox=createActiveSandboxExplorationV1({store,roomPort:port,framePort});
  assert.deepEqual(await sandbox.readFacts(id,saved.pending.turnId,requests[0]),outputs[0]);
  assert.equal(nativeQueries,queryCount);
  const cold=await sandbox.modelObservation(id);const payload=JSON.parse(cold.content[0].text);
  assert.deepEqual(payload.deliveredFacts.map(r=>r.result),outputs);
  const final=await roomPort.observe(initial.branchId);
  assert.equal(final.stateHash,initial.stateHash);assert.equal(final.stateRevision,initial.stateRevision);
  report.checks.push('Cold recovery reuses saved query without recomputing; all five results reach the actual next action input; Native state unchanged.');
  report.injectedReplies=sends;report.nativeQueries=nativeQueries;
  report.frameSha256=createHash('sha256').update(Buffer.from(cold.content[1].data,'base64')).digest('hex');
  report.status='passed';
}catch(error){report.status='failed';report.error=error.stack;}
finally{store?.close();roomStore?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
