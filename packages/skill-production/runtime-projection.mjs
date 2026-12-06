import path from 'node:path';
import { mkdir, lstat, rename, rm, link, symlink, realpath } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as delay } from 'node:timers/promises';
import { inspectDisposableRuntimeTreeV1 } from '../skill-generation-runtime/disposable-os-runner-v1.mjs';
import { hash, seal, fail } from './common.mjs';

// A derived execution artifact, never a replacement for the full pinned npm
// artifact. Only source maps and TypeScript declarations are omitted. JS,
// runtime TS, native libraries, package metadata, assets and symlinks remain.
export function projectRuntimeManifest(original) {
  const omitted = original.entries.filter(e => e.type === 'file' && /(?:\.map|\.d\.(?:ts|mts|cts))$/.test(e.path));
  const omittedPaths = new Set(omitted.map(e => e.path));
  const entries = original.entries.filter(e => !omittedPaths.has(e.path));
  // Keep any referenced target, even if it otherwise looks like a declaration.
  for (const e of entries.filter(e => e.type === 'symlink')) {
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(e.path), e.target));
    if (omittedPaths.has(target)) fail('PROJECTION_REFERENCED_OMITTED_FILE');
  }
  return { manifest: { ...original, entries, entryCount: entries.length,
    totalBytes: entries.reduce((n, e) => n + (e.sizeBytes || 0), 0) }, omitted };
}

async function limited(values, operation) {
  let next = 0;
  const completed = await Promise.allSettled(Array.from({ length: Math.min(64, values.length) }, async () => {
    while (next < values.length) { const item = values[next++]; await operation(item); }
  }));
  const failure = completed.find(result => result.status === 'rejected');
  if (failure) throw failure.reason;
}
async function exists(file) {
  try { await lstat(file); return true; }
  catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}

// SQLite releases the writer lock on process exit. Yield between attempts so a
// concurrent builder in this same Node process can complete its asynchronous I/O.
async function withBuildLock(filename, build) {
  const database = new DatabaseSync(filename);
  try {
    while (true) {
      try { database.exec('BEGIN IMMEDIATE'); break; }
      catch (error) {
        if (error.errcode !== 5 && error.errcode !== 6) throw error;
        await delay(50);
      }
    }
    await build();
  } finally { database.close(); }
}

export async function prepareExecutionProjection(repositoryRoot, pinned) {
  const full = await inspectDisposableRuntimeTreeV1({ repositoryRoot, sourceRoot: pinned.runtimeRoot });
  if (full.manifestHash !== pinned.receipt.runtimeTreeHash) fail('PINNED_RUNTIME_CONTENT_DRIFT');
  const { manifest, omitted } = projectRuntimeManifest(full.manifest);
  const manifestHash = hash(manifest);
  const cache = path.join(await realpath(repositoryRoot), 'vendor/dsh-execution-projections-v2');
  const identity = hash({ format: 2, parent: full.manifestHash, manifestHash,
    platform: process.platform, architecture: process.arch, node: process.versions.node });
  await mkdir(cache, { recursive: true, mode: 0o700 });
  if (await realpath(cache) !== cache) fail('EXECUTION_PROJECTION_CACHE_PATH_INVALID');
  const sourceRoot = path.join(cache, identity);
  const verify = async (directory) => {
    const inspected = await inspectDisposableRuntimeTreeV1({ repositoryRoot, sourceRoot: directory });
    if (inspected.manifestHash !== manifestHash) fail('EXECUTION_PROJECTION_CONTENT_DRIFT');
  };
  if (!(await exists(sourceRoot))) {
    await withBuildLock(path.join(cache, identity + '.lock.sqlite'), async () => {
      if (await exists(sourceRoot)) return;
      // An interrupted builder may have left only this unpublished staging directory.
      const stage = path.join(cache, identity + '.building');
      if (await exists(stage)) await rm(stage, { recursive: true });
      await mkdir(stage, { mode: 0o700 });
      await limited(manifest.entries.filter(e => e.type === 'directory'),
        e => mkdir(path.join(stage, e.path), { recursive: true, mode: 0o755 }));
      await limited(manifest.entries.filter(e => e.type !== 'directory'), e => e.type === 'file'
        ? link(path.join(full.sourceRoot, e.path), path.join(stage, e.path))
        : symlink(e.target, path.join(stage, e.path)));
      await verify(stage);
      await rename(stage, sourceRoot);
    });
  }
  await verify(sourceRoot);
  return { sourceRoot, manifestHash, receipt: seal({ version: 'dsh-execution-projection-v1',
    parentRuntimeTreeHash: full.manifestHash, executionRuntimeTreeHash: manifestHash,
    parentEntries: full.manifest.entryCount, executionEntries: manifest.entryCount,
    parentBytes: full.manifest.totalBytes, executionBytes: manifest.totalBytes,
    omittedFiles: omitted.length, omittedEntriesHash: hash(omitted),
    omissionPolicy: 'source_maps_and_typescript_declarations_only', codeModified: false,
    osIsolationUnchanged: true, trainingTruth: false }) };
}
