import assert from 'node:assert/strict';
import fs from 'node:fs';
import {directory} from './poland-budget-root.mjs';
import {matchesRecordedDefence} from './poland-defence-evidence.mjs';
import {verifiedEquippedStep} from './poland-equipped-history.mjs';
import {readVerifiedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const file = name => new URL('equipped-match/' + name, directory);
const read = name => JSON.parse(fs.readFileSync(file(name)));
const cache = new Map();

// Read the exact local dice law independently of the two played continuations.
// Derive public damage and casualty figures from the signed attack events.
export function defenceTrials(revision) {
  if (!Number.isInteger(revision) || revision < 0 || revision > 9999) return null;
  const name = 'defence-continuations-' + revision + '.public.json';
  const stat = fs.statSync(file(name), {throwIfNoEntry:false});
  if (!stat) return null;
  const source = verifiedEquippedStep(revision + 1)?.receipt;
  if (!source) return null;
  const stamp = [stat.ino, stat.size, stat.mtimeMs, source.journalHash].join('/');
  const cached = cache.get(revision);
  if (cached?.stamp === stamp) return cached.result;
  const proof = read(name), rolls = read('defence-outcomes-' + revision + '.public.json');
  assert(matchesRecordedDefence(rolls,source) && rolls.remaining === 0);
  assert.equal(proof.schema,'equipped-defence-continuations/v1');
  assert.equal(proof.revision,revision);
  assert.equal(proof.source,source.preStateHash);
  assert.equal(proof.binding,source.matchBindingHash);
  assert.equal(proof.parent,source.previousJournalHash);
  assert.equal(proof.receipt,source.journalHash);
  assert.equal(proof.action,source.proposalHash);
  assert(/^[a-f0-9]{64}$/.test(proof.journalsDigest));
  assert.equal(proof.journals,'defence-trial-journals-' + revision + '-' + proof.journalsDigest + '.json');
  const bundle = read(proof.journals);
  assert.equal(hash(bundle),proof.journalsDigest);
  assert.equal(bundle.source,proof.source);
  assert.equal(bundle.parent,proof.parent);
  assert.equal(bundle.sourceBinding,proof.binding);
  const entries = new Map();
  assert.equal(bundle.trials.length,proof.rows.length);
  for (const record of bundle.trials) {
    const {journal} = record;
    const first = journal[0], last = journal.at(-1);
    const faces = first.chanceReveal.reveals.map(d => d.outcome);
    const row = rolls.rows.find(r => hash(r.faces) === hash(faces));
    assert(row);
    assert.equal(first.preStateHash,proof.source);
    assert.equal(hash(first.action),hash(source.action));
    assert.deepEqual(first.chanceReveal.spec,source.chanceReveal.spec);
    assert.equal(first.eventsHash,row.events);
    assert.notEqual(record.binding,proof.binding);
    let state = proof.source, parent = first.previousJournalHash;
    const moves = [];
    for (const [i,r] of journal.entries()) {
      const {journalHash,refereeSignature,audit,...body} = r;
      assert(verifyPolandReceipt(body,refereeSignature));
      assert.equal(hash({receipt:body,refereeSignature}),journalHash);
      assert.equal(r.matchBindingHash,record.binding);
      assert.equal(r.roomId,record.id);
      assert.equal(r.previousJournalHash,parent);
      assert.equal(r.preStateHash,state);
      assert.equal(r.preStateRevision,revision+i);
      assert.equal(r.postStateRevision,revision+i+1);
      assert.equal(hash(r.events),r.eventsHash);
      if (i > 0) {
        assert(!r.chanceReveal);
        assert(['resolve_ranged_attack_evade_pool','pass_reaction_family_window'].includes(r.action.actionType));
      }
      moves.push({side:r.applyingSeatKey,kind:r.action.actionType,journal:journalHash});
      state = r.postStateHash;
      parent = journalHash;
    }
    const attack = last.events.find(e => e.type === 'ranged_attack');
    assert(attack);
    assert.equal(attack.stages.armour.saves,row.saves);
    const observed = proof.rows.find(b => b.trial === record.id);
    assert.equal(observed?.finalJournal,parent);
    assert.equal(observed.finalState,state);
    assert.equal(observed.saves,row.saves);
    assert(!entries.has(row.saves));
    const scene = 'a'+revision+'-'+row.saves;
    const id = 'poland-r1-equipped-e'+revision+'-'+hash([scene,parent]).slice(0,12);
    const summary = {scene,saves:row.saves,faces,stageMass:[rolls.countBySaves[row.saves],rolls.total],
      shooter:attack.pieceId,target:attack.targetId,damage:attack.stages.damage.totalDamage,
      marker:attack.postDamageMarker,casualties:attack.casualtyModelIds,destroyed:attack.targetDestroyed,moves,
      state,journal:parent,wholeGameSoleWin:null};
    entries.set(row.saves,{summary,record,id,revision,sourceBinding:proof.binding,sourceJournal:proof.parent});
  }
  assert.deepEqual([...entries.keys()].sort(),Object.keys(rolls.countBySaves).map(Number).sort());
  const result = {entries,receipt:source.journalHash,source:proof.source};
  cache.set(revision,{stamp,result});
  return result;
}

export function defenceScene(name) {
  const match = /^a(0|[1-9]\d{0,3})-(0|[1-9]\d{0,2})$/.exec(name);
  if (!match) return null;
  const entry = defenceTrials(Number(match[1]))?.entries.get(Number(match[2]));
  return entry ? {id:entry.id,revision:entry.revision,defence:entry} : null;
}

export function defenceRoom(id) {
  const match = /^poland-r1-equipped-e(0|[1-9]\d{0,3})-[a-f0-9]{12}$/.exec(id);
  if (!match) return null;
  const trials = defenceTrials(Number(match[1]));
  if (trials) for (const entry of trials.entries.values()) {
    if (entry.id === id) return {id,revision:entry.revision,defence:entry};
  }
  return null;
}

export function defenceCheckpoint(journal) {
  assert(/^[a-f0-9]{64}$/.test(journal));
  return file('verified/defence-trials/' + journal + '.deflate');
}

export function replayDefenceTrial({room,authority},anchor,entry) {
  const {record,summary,revision} = entry;
  assert.equal(anchor.stateRevision,revision);
  assert.equal(anchor.matchBindingHash,entry.sourceBinding);
  assert.equal(anchor.journalHeadHash,entry.sourceJournal);
  assert.equal(anchor.stateHash,record.journal[0].preStateHash);
  const matchBinding = room.engine.createMatchBinding({roomId:record.id,matchId:record.id,gameId:anchor.gameId,
    dependencies:authority.dependencies,dataVersion:authority.dataVersion});
  assert.equal(matchBinding.bindingHash,record.binding);
  const initialEnvelope = room.engine.createEnvelope({roomId:record.id,gameId:anchor.gameId,matchBinding,
    state:anchor.state,stateRevision:revision,privateJournalSequence:anchor.privateJournalSequence});
  assert.equal(initialEnvelope.stateHash,anchor.stateHash);
  const checkpoint = defenceCheckpoint(summary.journal);
  const saved = readVerifiedPosition(room.engine,initialEnvelope,record.journal.at(-1),checkpoint);
  if (saved) return saved;
  const replay = room.engine.replay({initialEnvelope,journal:record.journal});
  assert(replay.ok,JSON.stringify(replay.error));
  assert.equal(replay.envelope.stateHash,summary.state);
  assert.equal(replay.envelope.journalHeadHash,summary.journal);
  saveVerifiedPosition(room.engine,replay.envelope,checkpoint);
  return replay.envelope;
}
