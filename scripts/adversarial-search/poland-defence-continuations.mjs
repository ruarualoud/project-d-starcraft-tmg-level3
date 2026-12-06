import assert from 'node:assert/strict';
import fs from 'node:fs';
import {directory, writeJson} from './poland-budget-root.mjs';
import {createEquippedReplayReader, verifiedEquippedStep} from './poland-equipped-history.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {saveVerifiedPosition} from './poland-verified-positions.mjs';
import {defenceTrials,defenceCheckpoint,replayDefenceTrial} from './poland-defence-trials.mjs';
import {matchesRecordedDefence} from './poland-defence-evidence.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const revision = Number(process.argv[2] ?? 83);
assert(Number.isSafeInteger(revision) && revision >= 0);
const path = name => new URL('equipped-match/' + name, directory);
const read = name => JSON.parse(fs.readFileSync(path(name)));
const sourceReceipt = verifiedEquippedStep(revision + 1).receipt;
const rolls = read('defence-outcomes-' + revision + '.public.json');
assert(matchesRecordedDefence(rolls, sourceReceipt) && rolls.remaining === 0);
const source = restoreEquippedPolandRoom();
const cold = restoreEquippedPolandRoom({reuse:false});
const anchor = createEquippedReplayReader(source.room).at(revision);
assert.equal(anchor.stateHash, sourceReceipt.preStateHash);
assert.equal(anchor.journalHeadHash, sourceReceipt.previousJournalHash);
if (process.argv.includes('--restore')) {
  const saved = defenceTrials(revision);
  assert(saved, 'Signed defence continuations are required for checkpoint recovery');
  for (const entry of saved.entries.values()) {
    const env = replayDefenceTrial(cold,anchor,entry);
    assert.equal(env.stateHash,entry.summary.state);
    console.log('restored',entry.summary.saves,env.stateHash);
  }
  process.exit(0);
}
const sourceRoll = source.room.engine.replay({initialEnvelope:anchor, journal:[sourceReceipt]});
assert(sourceRoll.ok, JSON.stringify(sourceRoll.error));
const groups = new Map();

function fork({room, authority}, id) {
  const binding = room.engine.createMatchBinding({roomId:id, matchId:id, gameId:anchor.gameId,
    dependencies:authority.dependencies, dataVersion:authority.dataVersion});
  for (const key of ['rulesArtifactHash','executorArtifactHash','sourceSnapshotHash','dataSnapshotHash',
    'geometryArtifactHash','actionSchemaHash','rngSchemeId']) {
    assert(anchor.matchBinding[key], key);
    assert.equal(binding[key], anchor.matchBinding[key], key);
  }
  const root = room.engine.createEnvelope({roomId:id, matchBinding:binding, gameId:anchor.gameId,
    state:anchor.state, stateRevision:revision, privateJournalSequence:anchor.privateJournalSequence});
  assert.equal(root.stateHash, anchor.stateHash);
  assert.notEqual(root.matchBindingHash, anchor.matchBindingHash);
  return {root, trial:studyFor(root,{},room)};
}

function finite(decision, accepts) {
  const [entry, ...others] = decision.space.finiteActions.filter(row => accepts(row.action));
  assert(entry && !others.length, 'Expected one matching finite action in the native menu');
  return {kind:'finite', actionKey:entry.actionKey};
}

function pass(decision) {
  const matches = decision.space.parameterDomains.filter(d => d.actionType === 'pass_reaction_family_window');
  assert.equal(matches.length, 1, 'Expected a native pass in the reaction window');
  return {kind:'parameterized', domainId:matches[0].domainId, parameters:{}};
}

function menuSummary(d) {
  return {side:d.side, legalSpace:d.space.legalSpaceHash, finite:d.space.finiteActions.map(a => a.action.actionType),
    domains:d.space.parameterDomains.map(a => a.actionType)};
}

function resolveTrial(id) {
  const {root, trial} = fork(source, id);
  const decision = trial.menu(root);
  assert.equal(decision.side, sourceReceipt.applyingSeatKey);
  const proposal = finite(decision, a => hash(a) === hash(sourceReceipt.action));
  const result = trial.commit(root, decision, proposal, 'armour-trial-' + revision);
  const first = result.receipt;
  const faces = first.chanceReveal.reveals.map(d => d.outcome);
  const row = rolls.rows.find(r => r.faces.every((face,i) => face === faces[i]));
  assert(row && row.faces.length === faces.length);
  // This cross-room comparison binds the trial to an independently evaluated
  // source outcome. Each later signed action remains in its own trial journal.
  assert.deepEqual(first.chanceReveal.spec, sourceReceipt.chanceReveal.spec);
  assert.equal(first.preStateHash, sourceReceipt.preStateHash);
  assert.equal(hash(first.action), hash(sourceReceipt.action));
  assert.equal(first.eventsHash, row.events);
  assert.equal(first.events.find(e => e.armourFacts).armourFacts.armour.saves, row.saves);
  if (groups.has(row.saves)) return;
  const journal = [first], menus = [menuSummary(decision)];
  let env = result.envelope;
  let attack;
  while (!attack && journal.length < 8) {
    const d = trial.menu(env);
    const hasEvade = d.space.finiteActions.some(a => a.action.actionType === 'resolve_ranged_attack_evade_pool');
    const p = hasEvade ? finite(d, a => a.actionType === 'resolve_ranged_attack_evade_pool') : pass(d);
    const applied = trial.commit(env, d, p, 'armour-follow-' + journal.length);
    assert(!applied.receipt.chanceReveal, 'This continuation requires an additional chance outcome');
    journal.push(applied.receipt);
    menus.push(menuSummary(d));
    env = applied.envelope;
    attack = applied.receipt.events.find(e => e.type === 'ranged_attack');
  }
  assert(attack, 'Attack has not finished');
  const restored = fork(cold,id);
  const replay = restored.trial.engine.replay({initialEnvelope:restored.root,journal});
  assert(replay.ok, JSON.stringify(replay.error));
  assert.equal(replay.envelope.stateHash, env.stateHash);
  assert.equal(replay.envelope.journalHeadHash, env.journalHeadHash);
  saveVerifiedPosition(restored.trial.engine,replay.envelope,defenceCheckpoint(env.journalHeadHash));
  const next = menuSummary(restored.trial.menu(replay.envelope));
  assert.deepEqual(next, menuSummary(trial.menu(env)));
  const target = env.state.pieces.find(p => p.id === attack.targetId);
  assert(target);
  const observation = {saves:row.saves, faces, stageMass:[rolls.countBySaves[row.saves], rolls.total],
    trial:id, binding:root.matchBindingHash, rootJournal:root.journalHeadHash, events:row.events,
    finalState:env.stateHash, finalJournal:env.journalHeadHash, target:target.id, shooter:attack.pieceId,
    incomingDamage:attack.stages.damage.totalDamage, damageMarker:target.damageMarker, destroyed:!!target.isDestroyed,
    models:target.models.map(m => ({id:m.id,destroyed:!!m.isDestroyed,damage:m.damage??null})),
    scores:env.state.scores, menus, next, moves:journal.map(r => ({kind:r.action.actionType,
      side:r.applyingSeatKey, journal:r.journalHash, before:r.preStateHash, after:r.postStateHash})),
    terminal:!!env.state.gameOver, wholeGameSoleWin:null};
  groups.set(row.saves, {observation,journal});
  console.log('verified', row.saves, faces.join(','), target.id, target.damageMarker, 'moves', journal.length);
}

// Different native bindings give independently signed, reproducible samples.
// Sample frequency never supplies the mass of a save class.
const cohort = hash([anchor.matchBindingHash, anchor.journalHeadHash, sourceReceipt.proposalHash]).slice(0,16);
const count = Object.keys(rolls.countBySaves).length;
let trials = 0;
while (groups.size < count && trials < 64) {
  resolveTrial('poland-r1-equipped-armour-' + cohort + '-' + trials++);
}
assert.equal(groups.size, count, 'Missing a signed continuation for one or more save counts');
const entries = [...groups.values()].sort((a,b) => a.observation.saves - b.observation.saves);
const bundle = {schema:'equipped-defence-trial-journals/v1',source:anchor.stateHash,
  parent:anchor.journalHeadHash, sourceBinding:anchor.matchBindingHash, revision,
  trials:entries.map(({observation, journal}) => ({id:observation.trial, binding:observation.binding, journal}))};
const journals = 'defence-trial-journals-' + revision + '-' + hash(bundle) + '.json';
writeJson(path(journals), bundle);
const report = {schema:'equipped-defence-continuations/v1',revision,source:anchor.stateHash,
  binding:anchor.matchBindingHash,parent:anchor.journalHeadHash,receipt:sourceReceipt.journalHash,action:sourceReceipt.proposalHash,
  exactDiceTotal:rolls.total,trialCount:trials,followPolicy:'resolve_evade_and_pass_reactions',
  rows:entries.map(e => e.observation), journals, journalsDigest:hash(bundle),trainingTruth:false};
writeJson(path('defence-continuations-' + revision + '.public.json'), report);
console.log('saved', revision, entries.length, 'branches from', trials, 'signed trials');
