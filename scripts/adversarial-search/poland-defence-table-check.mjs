import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {directory,writeJson} from './poland-budget-root.mjs';
import {defenceTrials} from './poland-defence-trials.mjs';
import {requestContinuation} from './poland-search-receipt.mjs';
import {openQueue} from './poland-long-jobs.mjs';

const revision = Number(process.argv[2] ?? 83);
const port = Number(process.argv[3] ?? 18947);
assert(Number.isInteger(port) && port > 0 && port <= 65535);
const origin = 'http://127.0.0.1:' + port;
const local = defenceTrials(revision);
assert(local);
async function post(api,scene) {
  const response = await fetch(origin + '/desk-api/' + api, {method:'POST',
    headers:{origin,'content-type':'application/json'},body:JSON.stringify({scene}),signal:AbortSignal.timeout(300000)});
  assert([200,202].includes(response.status), scene + ' ' + api + ' ' + response.status);
  return response.json();
}
const response = await fetch(origin + '/equipped-receipts/defence/' + revision + '.json');
assert.equal(response.status,200);
const published = await response.json();
assert.equal(published.receipt,local.receipt);
assert.equal(published.source,local.source);
assert.equal(published.continuations.length,local.entries.size);
const queue = openQueue();
try {
  const rows = [];
  for (const shown of published.continuations) {
    const {summary,record} = local.entries.get(shown.saves);
    assert.deepEqual(shown,summary);
    for (;;) {
      const result = await post('prepare',shown.scene);
      if (result.ready) break;
      assert(result.preparing);
      await delay(3000);
    }
    const table = await post('state',shown.scene);
    assert.equal(table.revision,0,'The persistent player study has already advanced');
    assert.equal(table.stateHash,shown.state);
    assert.equal(table.origin,null);
    assert.equal(table.sourceValue,null);
    assert.equal(table.branch,null);
    assert(table.jobs.length && table.jobs.every(j => j.side === table.seat));
    const job = table.jobs[0];
    const stored = queue.prepare('SELECT room,pre,action FROM job WHERE id=?').get(job.job);
    assert.equal(stored.pre,table.stateHash);
    assert.equal(stored.action,job.hash);
    assert.notEqual(stored.room,record.id);
    const nativeResponse = await fetch(origin + '/starcraft-tmg-level3/product/v1/rooms/' + stored.room + '/revision');
    assert.equal(nativeResponse.status,200);
    const native = await nativeResponse.json();
    assert.equal(native.roomId,stored.room);
    assert.equal(native.stateRevision,table.revision);
    assert.equal(native.stateHash,shown.state);
    assert(requestContinuation(queue,job.job,''),'Budget continuation could not be requested');
    rows.push({scene:shown.scene,trialJournal:shown.journal,state:shown.state,saves:shown.saves,
      damage:shown.damage,marker:shown.marker,room:stored.room,seat:table.seat,action:job.hash,job:job.job,
      sourceRevision:revision,trialMoves:shown.moves.length,player1Interval:table.interval,player2Interval:table.protossInterval});
    console.log(shown.scene,table.stateHash.slice(0,12),job.job.slice(0,12),shown.marker);
  }
  assert.equal(new Set(rows.map(r=>r.job)).size,rows.length);
  assert.equal(new Set(rows.map(r=>r.room)).size,rows.length);
  writeJson(new URL('equipped-match/defence-table-'+revision+'.public.json',directory),
    {schema:'equipped-defence-trial-table-check/v1',source:published.source,sourceReceipt:published.receipt,
      revision,rows,trainingTruth:false});
} finally { queue.close(); }
