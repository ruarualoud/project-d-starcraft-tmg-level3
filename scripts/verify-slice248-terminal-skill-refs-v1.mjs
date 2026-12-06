import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { bindDecisionStrategySkillRefsV1 as bind } from '../packages/training-data/player-view-trajectory-v1.mjs';
const [dir, out] = process.argv.slice(2);
await fs.mkdir(out, { recursive: true });
const failed = JSON.parse(await fs.readFile(dir + '/failure.json', 'utf8'));
const seats = failed.lastManifest.orchestrator.experimentCell.seats;
const result = { status: 'running', modelCalls: 0, originalRoomWrites: 0, traces: 0 };
try {
  assert.equal(failed.details.failure.message, 'compact strategy Skill reference is invalid');
  await fs.writeFile(out + '/skill-refs-red-evidence.json', JSON.stringify({
    code: failed.code, message: failed.details.failure.message, failedAt: failed.failedAt,
    revision: failed.lastManifest.room.stateRevision,
  }, null, 2));
  for (const seat of ['player1', 'player2']) {
    const db = new DatabaseSync(dir + '/seats/' + seat + '/bot-seat.sqlite', { readOnly: true });
    const rows = db.prepare('SELECT record_json FROM sc_hosted_bot_seat_records').all(); db.close();
    for (const row of rows) for (const trace of JSON.parse(row.record_json).traces) {
      const refs = bind(trace.strategySkillRefs, seats[seat].skillRefs);
      assert.deepEqual(refs.used.map(x => x.id), trace.strategySkillRefs);
      assert.deepEqual(refs.used.map(({id, version, hash}) => ({id, version, hash})),
        trace.strategySkillRefs.map(id => seats[seat].skillRefs.find(x => x.id === id)));
      result.traces++;
    }
  }
  const frozen = seats.player1.skillRefs;
  assert.equal(bind([frozen[0].id], frozen).used.length, 1);
  assert.equal(bind([], frozen).used.length, 0);
  assert.equal(bind([`${frozen[0].id}@${frozen[0].hash}`], frozen).used[0].version, frozen[0].version);
  assert.throws(() => bind([frozen[0].id], []), /absent/);
  assert.throws(() => bind(['not-in-seat'], frozen), /absent/);
  assert.throws(() => bind([`${frozen[0].id}@wrong`], frozen), /differs/);
  assert.throws(() => bind([{...frozen[0], version:'wrong'}], frozen), /differs/);
  assert.throws(() => bind([frozen[0].id, frozen[0].id], frozen), /duplicate/);
  result.status = 'passed'; result.claimedSubsetNotExpanded = true;
} catch (error) { result.status = 'failed'; result.error = error.message; }
await fs.writeFile(out + '/skill-refs-green-result.json', JSON.stringify(result, null, 2));
console.log(JSON.stringify(result)); process.exitCode = result.status === 'passed' ? 0 : 1;
