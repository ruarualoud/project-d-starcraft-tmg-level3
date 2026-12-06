import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createInterface} from 'node:readline';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';

const [work, prior, out, finalReview] = process.argv.slice(2);
const extraFinite = process.argv[6] === '--extra-finite';
const read = file => fs.readFile(file, 'utf8').then(JSON.parse);
const write = (name, value) => fs.writeFile(path.join(out, name), JSON.stringify(value) + '\n', {flag: 'wx', mode: 0o600});
const mod = filename => import(pathToFileURL(path.join(work, filename)));
const {loadPpoV31Inputs, openPpoV31Room, enumeratePpoCandidates, knowledgeAtEnvelope} =
  await mod('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {hashStarcraftTmgContract: hash} = await mod('packages/authoritative-engine/referee-crypto-v1.mjs');
const {projectStarcraftTmgStateForViewerV3: project} = await mod('packages/room-runtime/in-memory-room-v1.mjs');
const {resolveStarcraftTmgEffectiveActingSideV1: actor} = await mod('packages/online-agent-session/effective-acting-side-v1.mjs');
const {encodeVisibleDecision} = await mod('packages/ppo/decision-port-v1.mjs');

const proof = await read(path.join(out, 'restored.public.json'));
const first = await read(path.join(prior, 'verification.public.json'));
const priorObs = await read(path.join(prior, 'root-input.json'));
const last = await read(path.join(finalReview, 'first-terminal-external-readback.public.json'));
const policy = await read(path.join(proof.restoredRoom, 'behavior-checkpoint.json'));
const trace = [];
const input = createReadStream(path.join(last.restoredRoom, 'samples.ndjson'));
const lines = createInterface({input, crlfDelay: Infinity});
try {
  for await (const line of lines) {
    const s = JSON.parse(line);
    if (s.stateRevision >= proof.revision) trace.push(s);
    if (s.stateRevision === proof.revision + 2) break;
  }
} finally {lines.close(); input.destroy();}
assert.equal(trace.length, 3);
const loaded = await loadPpoV31Inputs(work);
const host = await openPpoV31Room({loaded, readOnly:true, directory:proof.restoredRoom, roomId:proof.room,
  matchId:proof.room+'-chance', sceneKind:policy.freeze.scenario, candidateVersion:policy.freeze.candidateVersion});
const {engine, store} = host.native;
function menu(envelope) {
  const seat = actor(envelope.state).sideKey;
  const legal = engine.legalSpace(envelope, {internalServerAuthority:true, sideKey:seat});
  assert.equal(legal.sideKey, seat);
  const {candidates, coverage} = enumeratePpoCandidates(host.rulePort, envelope, legal, policy.freeze.candidateVersion);
  const projection = {state:project(envelope.state, seat), viewer:{seatKey:seat},
    room:{stateRevision:envelope.stateRevision, stateHash:envelope.stateHash}};
  const knowledge = knowledgeAtEnvelope(envelope, projection, loaded.inputs.dataset,
    policy.freeze.candidateVersion, policy.encoderVersion);
  const observation = encodeVisibleDecision({roomProjection:projection, legalSpace:legal, candidates, freeze:policy.freeze, knowledge});
  assert.deepEqual(observation.candidates.map(c => c.key), candidates.map(c => c.key));
  assert.ok(candidates.length && new Set(candidates.map(c => c.key)).size === candidates.length);
  return {seat, legal, candidates, observation, coverage};
}
function summary(m) {
  const types = {};
  for (const c of m.candidates) types[c.semantic.actionType] = (types[c.semantic.actionType] ?? 0) + 1;
  return {seat:m.seat, menuSize:m.candidates.length, types, legalSpaceHash:m.legal.legalSpaceHash,
    observationHash:hash(m.observation), offeredKeys:m.candidates.map(c=>c.key)};
}
try {
  const aggregate = await store.loadOwnedRoom(proof.room);
  const root = aggregate.envelope;
  const head = envelope => [envelope.stateRevision, envelope.stateHash, envelope.journalHeadHash];
  const baseline = head(root);
  assert.deepEqual(baseline, [30, proof.stateHash, proof.receiptHash]);
  function applyBranch(envelope, current, candidate) {
    const authority = Object.values(aggregate.grants).find(g=>g.authority?.seatKey===current.seat).authority;
    const bound = {envelope, seatAuthority:authority, expectedStateRevision:envelope.stateRevision};
    const prev = engine.preview({...bound, proposal:candidate.proposal, expectedLegalSpaceHash:current.legal.legalSpaceHash,
      expectedStateHash:envelope.stateHash, expectedMatchBindingHash:envelope.matchBindingHash});
    assert.ok(prev.ok, JSON.stringify(prev.rejection));
    const confirmed = engine.confirmPreview({envelope, preview:prev.preview, seatAuthority:authority});
    assert.ok(confirmed.ok, JSON.stringify(confirmed.rejection));
    const controlLease = engine.issueControlLease({seatAuthority:authority, sessionId:'archived-two-ply-test', leaseFence:1});
    const result = engine.apply({...bound, preview:prev.preview, confirmation:confirmed.confirmation, controlLease,
      idempotencyKey:'tree-'+envelope.stateRevision+'-'+candidate.key});
    assert.ok(result.ok, JSON.stringify(result.rejection));
    const replay = engine.replay({initialEnvelope:envelope, journal:[result.receipt], reuseVerifiedPrefix:false});
    assert.ok(replay.ok, replay.reason);assert.deepEqual(head(replay.envelope), head(result.envelope));
    assert.equal(result.receipt.applyingSeatKey, current.seat);
    assert.equal(envelope.stateHash, result.receipt.preStateHash);
    assert.equal(result.receipt.legalSpaceHash, current.legal.legalSpaceHash);
    assert.equal(result.envelope.stateRevision, envelope.stateRevision+1);
    return {envelope:replay.envelope, receipt:result.receipt};
  }
  let rootMenu, report, indices;
  if (extraFinite) {
    report = await read(path.join(out, 'native-tree.public.json'));
    assert.ok(report.archivedHeadUnchanged && report.branches.length === 2);
    assert.equal(report.rootStateHash, root.stateHash);
    const seat = actor(root.state).sideKey;
    const legal = engine.legalSpace(root, {internalServerAuthority:true, sideKey:seat});
    assert.equal(legal.legalSpaceHash, report.root.legalSpaceHash);
    const [action] = legal.finiteActions;
    assert.equal(legal.finiteActions.length, 1);
    const idx = priorObs.candidates.findIndex(c => c.key === action.actionKey);
    assert.ok(idx >= 0 && !report.branches.some(b => b.rootIndex === idx));
    const candidate = {key:action.actionKey, proposal:{kind:'finite',actionKey:action.actionKey}, semantic:action.action};
    assert.deepEqual(candidate.proposal, trace[0].candidateProposals[idx]);
    rootMenu = {seat, legal, candidates: Object.assign(Array(report.root.menuSize), {[idx]: candidate})};
    indices = [idx];
  } else {
    rootMenu = menu(root);
    assert.deepEqual(rootMenu.observation, priorObs);
    assert.equal(rootMenu.legal.legalSpaceHash, trace[0].legalSpaceHash);
    indices = [first.mostVisitedRootIndex, first.archivedChoiceIndex];
    assert.equal(new Set(indices).size, 2);
    report = {kind:'archived_native_two_ply', room:proof.room, archiveSha256:proof.archiveSha256,
      root:summary(rootMenu), rootStateHash:root.stateHash, branches:[], trainingTruth:false};
  }
  console.log('verified root', root.stateRevision, rootMenu.seat, rootMenu.candidates.length);
  for (const idx of indices) {
    const candidate = rootMenu.candidates[idx];
    console.log('expanding', idx, candidate.semantic.actionType);
    const child = applyBranch(root, rootMenu, candidate).envelope;
    const childMenu = menu(child);
    const historical = idx===first.archivedChoiceIndex;
    const b = {rootIndex:idx, rootKey:candidate.key, actionType:candidate.semantic.actionType,
      stateHash:child.stateHash, child:summary(childMenu), nativeRootEdgeReplay:true, leaves:[]};
    if(historical) {
      assert.equal(child.stateHash, trace[1].stateHash);
      assert.deepEqual(childMenu.observation, trace[1].observation);
      assert.equal(childMenu.legal.legalSpaceHash, trace[1].legalSpaceHash);
      b.originalChildReproduced=true;
    }
    // Cover two different choices when available, favoring a turn handoff probe.
    // Keep the full native menu in the report and explicitly mark sampled edges.
    const chosen = [...new Set([childMenu.candidates.findIndex(c=>c.semantic.actionType==='finish_activation'),0,
      childMenu.candidates.length-1].filter(i=>i>=0))].slice(0,2);
    for (const i of chosen) {
      const c = childMenu.candidates[i];
      const leaf = applyBranch(child, childMenu, c).envelope;
      const terminal=Boolean(leaf.state.terminal || leaf.state.gameOver);
      const row={childIndex:i, key:c.key, actionType:c.semantic.actionType, stateHash:leaf.stateHash,
        seat:terminal?null:actor(leaf.state).sideKey, terminal, verifiedReplay:true};
      if(historical && trace[1].actionKey===c.key) {
        assert.equal(leaf.stateHash, trace[2].stateHash);
        assert.equal(row.seat, trace[2].toPlay);
        row.originalGrandchildReproduced=true;
      }
      b.leaves.push(row);
    }
    // Only the acting seat's candidate encodings cross into latent search.
    const actionRows=childMenu.observation.candidates;
    const bytes=JSON.stringify(actionRows);
    b.featureFile='child-actions-'+idx+'.json';b.featureSha256=createHash('sha256').update(bytes).digest('hex');
    await fs.writeFile(path.join(out,b.featureFile), bytes, {flag:'wx',mode:0o600});
    report.branches.push(b);
    console.log('verified branch', idx, childMenu.seat, b.child.types, b.leaves.map(l=>[l.actionType,l.seat]));
  }
  const reread=await store.loadOwnedRoom(proof.room);
  assert.deepEqual(head(reread.envelope),baseline);assert.deepEqual(head(root),baseline);
  assert.notEqual(report.branches[0].stateHash,report.branches[1].stateHash);
  report.archivedHeadUnchanged=true;
  await write(extraFinite?'native-tree-with-finite.public.json':'native-tree.public.json',report);
} finally {host.native.close();}
