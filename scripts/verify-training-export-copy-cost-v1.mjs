import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {createStarcraftTmgTrainingExportRuntimeV1} from '../packages/training-data/training-export-v1.mjs';

// Actual known-enemy export hot spot: each streamed record deep-copies the
// immutable Native step repeatedly before serializing/hashing the same values.
const [source, root, mode] = process.argv.slice(2);
assert(['before', 'after'].includes(mode));
const output = path.join(root, mode);
await fs.mkdir(output, {recursive: true});
const header = JSON.parse(await fs.readFile(path.join(source, 'trajectory-checkpoint.json'), 'utf8')).header;
const step = JSON.parse(gunzipSync(await fs.readFile(path.join(source, 'steps/000000.json.gz'))));
const stringify = JSON.stringify;
const snapshot = stringify(step);
const trajectory = {...header, steps: [step]};
const runtime = createStarcraftTmgTrainingExportRuntimeV1({trajectoryVerifier: value => {
  assert.equal(value, trajectory);
}});
let redundantCopies = 0;
JSON.stringify = function(value, ...args) {
  if (value === step) redundantCopies++;
  return stringify(value, ...args);
};
const started = performance.now();
let result;
try { result = await runtime.exportToDirectory(trajectory, output); }
finally { JSON.stringify = stringify; }
const receipt = {status: 'running', elapsedMs: performance.now() - started, redundantCopies,
  realModelCalls: 0, originalRoomWrites: 0, scope: 'saved Native step; actual streamed export and file readback'};
try {
  assert.equal(stringify(step), snapshot);
  assert.equal(result.roundTrips.rlds.exactCanonicalParity, true);
  if (mode === 'after') {
    for (const name of Object.values(result.files)) {
      assert.deepEqual(gunzipSync(await fs.readFile(path.join(output, name))),
        gunzipSync(await fs.readFile(path.join(root, 'before', name))), name);
    }
    // Public in-memory exports must retain their independent copy semantics.
    const exported = runtime.exportMuzero(trajectory);
    exported.records[0].originalStep.toPlay = 'changed-only-in-return-value';
    assert.equal(stringify(step), snapshot);
  }
  assert.equal(redundantCopies, 0, 'streaming path repeatedly deep-copies the complete source step');
  receipt.status = 'passed';
} catch (error) { receipt.status = 'failed'; receipt.error = error.message; process.exitCode = 1; }
await fs.writeFile(path.join(root, mode + '.json'), stringify(receipt, null, 2));
console.log(stringify(receipt));
