import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, realpath, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { prepareExecutionProjection } from '../packages/skill-production/runtime-projection.mjs';
import { inspectDisposableRuntimeTreeV1 } from '../packages/skill-generation-runtime/disposable-os-runner-v1.mjs';

const self = fileURLToPath(import.meta.url);

async function projections(root) {
  const sourceRoot = path.join(root, 'vendor/pinned');
  const inspected = await inspectDisposableRuntimeTreeV1({ repositoryRoot: root, sourceRoot });
  const pinned = { runtimeRoot: sourceRoot, receipt: { runtimeTreeHash: inspected.manifestHash } };
  return Promise.all([prepareExecutionProjection(root, pinned), prepareExecutionProjection(root, pinned)]);
}

if (process.argv[2] === '--child') {
  console.log(JSON.stringify(await projections(await realpath(process.argv[3]))));
} else {
  const build = path.resolve(import.meta.dirname, '../build');
  await mkdir(build, { recursive: true });
  const root = await mkdtemp(path.join(build, 'verify-execution-projection-'));
  try {
    const source = path.join(root, 'vendor/pinned');
    await mkdir(source, { recursive: true });
    await writeFile(path.join(source, 'entry.js'), 'export default 1;');
    await writeFile(path.join(source, 'entry.d.ts'), 'declare const value: number;');
    const run = async () => JSON.parse((await promisify(execFile)(
      process.execPath, [self, '--child', root])).stdout);
    const warm = (await Promise.all([run(), run()])).flat();
    const published = warm[0].sourceRoot;
    const first = await stat(published);
    for (const result of [...warm, ...await run()]) assert.deepEqual(result, warm[0]);
    assert.equal((await stat(published)).ino, first.ino);
    const roots = await readdir(path.dirname(published), { withFileTypes: true });
    assert.equal(roots.filter(entry => entry.isDirectory()).length, 1);
    assert.deepEqual(await readdir(published), ['entry.js']);
    await writeFile(path.join(published, 'unexpected'), 'detect drift on cold reuse');
    await assert.rejects(projections(root), { code: 'EXECUTION_PROJECTION_CONTENT_DRIFT' });
    assert.equal(await readFile(path.join(source, 'entry.js'), 'utf8'), 'export default 1;');
    console.log('Concurrent builders, cold reuse, omission policy and drift rejection passed.');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
