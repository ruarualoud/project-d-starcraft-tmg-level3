import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {Session} from 'node:inspector/promises';
import path from 'node:path';
import {createInterface} from 'node:readline';
import {pathToFileURL} from 'node:url';

const [root, work, mode] = process.argv.slice(2);
const read = async file => JSON.parse(await fs.readFile(file, 'utf8'));
const load = file => import(pathToFileURL(path.join(root, file)));
const save = (name, value) => fs.writeFile(path.join(work, name), JSON.stringify(value, null, 2) + '\n', {mode:0o600, flag:'wx'});
const source = await read(path.join(work, 'source.public.json'));
const restore = await read(path.join(work, 'restore.public.json'));
const sample = await read(path.join(work, 'sample.private.json'));
const {loadPpoV31Inputs, openPpoV31Room, enumeratePpoCandidates, verifyPpoRecordedMenu, knowledgeAtEnvelope} = await load('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {verifyPolicy, seatSamplingStreams, replaySampledDecision} = await load('packages/ppo/actor-critic-v1.mjs');
const {encodeVisibleDecision} = await load('packages/ppo/decision-port-v1.mjs');
const {hashStarcraftTmgContract:hash} = await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const directory = restore.restoredRoom, roomId = restore.room;
const loaded = mode==='preflight'
  ? {inputs:{dataset:await read(path.join(root,'content/source-releases/wave4-20261127/dataset.json'))}}
  : await loadPpoV31Inputs(root);
const policy = await read(path.join(directory,'behavior-checkpoint.json'));
verifyPolicy(policy);
assert.equal(policy.policyId, source.actorPolicy);
assert.equal(restore.stateHash, source.preStateHash);
assert.equal(restore.receiptHash, source.preReceipt);
const streams = seatSamplingStreams(source.seed);
let prefix = 0;
for await (const line of createInterface({input:createReadStream(path.join(directory,'samples.ndjson')), crlfDelay:Infinity})) {
  const row = JSON.parse(line);
  assert.equal(row.stateRevision, prefix++);
  streams[row.toPlay].next();
  assert.equal(streams[row.toPlay].state, row.rngAfter);
}
assert.equal(prefix, source.preRevision);
let host;
if(mode==='preflight'){
  const {openWave3EngineeringStoreV1}=await load('scripts/support/wave3-room-boundary-fixture-v1.mjs');
  const store=openWave3EngineeringStoreV1({directory,filename:'room.sqlite',readOnly:true});
  host={native:{store,close:()=>store.close()}};
}else {
  host=await openPpoV31Room({loaded,directory,roomId,matchId:roomId+'-chance',readOnly:true,
    sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
}
assert.equal(loaded.inputs.dataset.datasetHash,policy.freeze.datasetHash);
const cpuMs = mark => {const {user,system} = process.cpuUsage(mark); return (user+system)/1000;};
const stageResults = {};
async function profile(name, operation) {
  const session = new Session();
  session.connect();
  try {
    await session.post('Profiler.enable');
    await session.post('Profiler.setSamplingInterval',{interval:5000});
    await session.post('Profiler.start');
    const start = process.cpuUsage();
    const result = await operation();
    const elapsed = cpuMs(start);
    const {profile:trace} = await session.post('Profiler.stop');
    await fs.writeFile(path.join(work,name+'.cpuprofile'),JSON.stringify(trace),{mode:0o600,flag:'wx'});
    const top = trace.nodes.filter(n=>n.hitCount>0).sort((a,b)=>b.hitCount-a.hitCount).slice(0,20)
      .map(({callFrame,hitCount})=>({file:callFrame.url.replace(pathToFileURL(root).href+'/',''), function:callFrame.functionName,
        line:callFrame.lineNumber+1, samples:hitCount}));
    stageResults[name] = {processCpuMs:elapsed,samples:trace.samples.length,top};
    await save(name+'.public.json',stageResults[name]);
    return result;
  } finally {session.disconnect();}
}
async function measure() {
  const {envelope} = await host.native.store.loadOwnedRoom(roomId);
  assert.equal(envelope.stateRevision, source.preRevision);
  assert.equal(envelope.stateHash, source.preStateHash);
  const {projectStarcraftTmgStateForViewerV3:project} = await load('packages/room-runtime/in-memory-room-v1.mjs');
  const {verifyPpoSeatKnowledge} = await load('scripts/support/starcraft-ppo-seat-visibility-audit.mjs');
  assert.equal(envelope.journalHeadHash,source.preReceipt);
  const projection = seat => ({state:project(envelope.state,seat),viewer:{seatKey:seat},
    room:{stateHash:envelope.stateHash,stateRevision:envelope.stateRevision}});
  const roomProjection=projection(source.seat);
  const known = p => knowledgeAtEnvelope(envelope,p,loaded.inputs.dataset,policy.freeze.candidateVersion,policy.encoderVersion);
  const knowledge=known(roomProjection);
  const other=source.seat==='player1'?'player2':'player1';
  verifyPpoSeatKnowledge(envelope,knowledge,loaded.inputs.dataset,'open');
  verifyPpoSeatKnowledge(envelope,known(projection(other)),loaded.inputs.dataset,'open');
  if(mode==='preflight') {
    assert.equal(knowledge.revision,source.preRevision);assert.equal(knowledge.seat,sample.toPlay);
    assert.equal(sample.observationHash,hash(sample.observation));assert.equal(sample.observationHash,source.observationHash);
    assert.equal(sample.candidateOrder.length,source.candidateCount);
    const draw=replaySampledDecision(policy,sample.observation,streams[source.seat],sample);
    assert.deepEqual(draw.probabilities,sample.probabilities);assert.equal(draw.index,source.index);
    await save('cold-profile-preflight.public.json',{room:roomId,revision:envelope.stateRevision,hash:envelope.stateHash,
      originalReceipt:envelope.journalHeadHash,bothSeatsVerified:true,storedActorObservation:sample.observationHash,
      originalSeedDraw:draw.index,candidates:sample.candidateOrder.length,nativeMenuRerun:false,trainingTruth:false});
    return;
  }
  const legalSpace = await profile('legal-space',()=>host.native.engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:source.seat}));
  assert.equal(legalSpace.legalSpaceHash, sample.legalSpaceHash);
  const queryByAction = {}, port = host.rulePort;
  let bindCpuMs = 0;
  const measured = {...port, bindParameterQuery(state, seat) {
    const start = process.cpuUsage();
    const query = port.bindParameterQuery(state, seat);
    bindCpuMs += cpuMs(start);
    return (domain, params) => {
      const row = queryByAction[domain.actionType] ??= {calls:0,rejected:0,processCpuMs:0};
      row.calls++;
      const mark = process.cpuUsage();
      try {return query(domain,params);}
      catch (error) {row.rejected++;throw error;}
      finally {row.processCpuMs += cpuMs(mark);}
    };
  }};
  const menu = await profile('spatial-menu',()=>enumeratePpoCandidates(measured,envelope,legalSpace,policy.freeze.candidateVersion));
  verifyPpoRecordedMenu(menu.candidates,sample);
  assert.deepEqual(menu.coverage,sample.candidateCoverage);
  const observation = encodeVisibleDecision({roomProjection,legalSpace,candidates:menu.candidates,knowledge,freeze:policy.freeze});
  assert.equal(hash(observation),source.observationHash);
  const draw = replaySampledDecision(policy,observation,streams[source.seat],sample);
  assert.deepEqual(draw.probabilities,sample.probabilities);
  assert.equal(draw.index,source.index);
  const final = await host.native.store.loadOwnedRoom(roomId);
  assert.equal(final.envelope.stateHash,envelope.stateHash);
  await save('verification.public.json',{roomId,preRevision:source.preRevision,preStateHash:envelope.stateHash,
    originalStep:source.revision,sourceArchive:restore.archiveSha256,menu:menu.candidates.length,matchedCoverage:true,
    matchedOrderingAndProposals:true,matchedObservation:source.observationHash,matchedFrozenSeedDraw:draw.index,
    policy:policy.policyId,bindCpuMs,queryByAction,stages:stageResults,originalTiming:source.liveTiming,
    profilePath:'native_cold_replay',bothSeatsVerified:true,newCommittedActions:0,countsAsCampaignMatch:false,trainingTruth:false});
}
try { await measure(); } finally {host.native.close();}
