// Bounded, read-only development context. No process, network or Provider calls.
import fs from 'node:fs/promises';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { boundedOutput, compareDevelopmentWorkIds, readBounded, readJson, renderCurrent, validateProgress }
  from './lib/development-context.mjs';
import { summarizeProductBoundary } from './lib/product-boundary-check.mjs';

const worktree = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const projectRoot = basename(dirname(worktree)) === '.worktrees'
  ? resolve(worktree, '../../..') : resolve(worktree, '..');
const OUTPUT_LIMIT = 16 * 1024;

function clip(text, bytes) {
  if (Buffer.byteLength(text) <= bytes) return text;
  let result = '';
  let used = 0;
  for (const character of text) {
    const size = Buffer.byteLength(character);
    if (used + size > bytes - 24) break;
    result += character;
    used += size;
  }
  return `${result}\n[excerpt shortened]`;
}

const stateFile = 'coordination/current-development.json';

export async function inspectDevelopmentStatus({ goalId } = {}) {
  const state = validateProgress(await readJson(join(worktree, stateFile)));
  const active = state.activeWork || { id: `T${state.ticket}/S${state.slice}` };
  const result = { activeWorkId: active.id, next: clip(state.next[0], 2000),
    runPolicy: clip(state.runPolicy, 1500), stateRef: stateFile };
  if (goalId !== undefined) {
    result.goal = { id: goalId, relation: compareDevelopmentWorkIds(active.id, goalId) };
  }
  if (active.boundaryRef) {
    result.boundaryRef = active.boundaryRef;
    try {
      const base = await fs.realpath(join(worktree, 'build'));
      const file = await fs.realpath(join(worktree, active.boundaryRef));
      const canonicalWorktree = await fs.realpath(worktree);
      if (base !== join(canonicalWorktree, 'build') || !file.startsWith(base + sep)) {
        throw Error('DEVELOPMENT_BOUNDARY_OUTSIDE_WORKTREE_BUILD');
      }
      result.boundary = summarizeProductBoundary(await readJson(file));
    } catch (error) {
      result.boundary = { status: 'unavailable', reason: error.code || error.message };
    }
  }
  boundedOutput(result, 8192);
  return result;
}

export async function inspectDevelopmentContext() {
  const sources = [];
  let current;
  try {
    const source = await readBounded(join(worktree, 'CURRENT_WORK.md'), 16 * 1024);
    try {
      const state = await readJson(join(worktree, 'coordination/current-development.json'));
      current = renderCurrent(state);
      sources.push({ file: 'coordination/current-development.json', authoritative: true,
        generatedMarkdownMatches: current === source.text });
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      current = source.text;
    }
    sources.push({ file: 'CURRENT_WORK.md', bytes: source.bytes, bytesRead: source.bytesRead,
      truncated: source.truncated });
  } catch (error) { current = `CURRENT_WORK.md unavailable: ${error.code}`; }
  const excerpts = {};
  for (const name of ['PROJECT_MEMORY.md', 'TASKS.md']) {
    try {
      const source = await readBounded(join(projectRoot, name), 64 * 1024);
      // Select complete recent bullet records only. Never interpret a partial tail as a complete entry.
      const text = source.truncated
        ? source.text.slice(0, Math.max(0, source.text.lastIndexOf('\n- '))) : source.text;
      const records = text.split(/\n(?=- )/)
        .filter(entry => /^- (?:\[[^\]]+\] )?(?:\*\*)?StarCraft\b/i.test(entry));
      excerpts[name] = records.slice(0, 2).map(entry => clip(entry.trim(), 1000));
      sources.push({ file: name, bytes: source.bytes, bytesRead: source.bytesRead,
        truncated: source.truncated, selectedEntries: excerpts[name].length });
      if (!records.length) excerpts[name] = ['No complete StarCraft entry in the bounded prefix; search this file explicitly if needed.'];
    } catch (error) { excerpts[name] = [`Unavailable: ${error.code}; no fallback to another project.`]; }
  }
  const result = {
    observedAt: new Date().toISOString(), worktree, current, excerpts, sources,
    limits: { outputBytes: OUTPUT_LIMIT, historyPrefixBytesPerFile: 64 * 1024 },
    note: 'Document snapshot, not live process verification. Latest user instruction wins. No run, resume, model or credential access. History and product data are unchanged.',
  };
  // Independent from the existing CURRENT_WORK size gate; even escaped text has
  // a bounded serialized output. A shortened excerpt is explicitly marked.
  for (const budget of [6000, 3000, 1000, 250]) {
    if (Buffer.byteLength(JSON.stringify(result, null, 2)) < OUTPUT_LIMIT) break;
    result.current = clip(current, budget);
    result.excerpts = Object.fromEntries(Object.entries(excerpts)
      .map(([name, entries]) => [name, entries.map(entry => clip(entry, Math.max(100, Math.floor(budget / 4))))]));
    result.outputShortened = true;
  }
  if (Buffer.byteLength(JSON.stringify(result, null, 2)) >= OUTPUT_LIMIT) {
    throw Error('CONTEXT_OUTPUT_LIMIT: inspect CURRENT_WORK.md directly; no history dump.');
  }
  return result;
}

if (typeof process !== 'undefined' && process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  if (args.length === 0) console.log(JSON.stringify(await inspectDevelopmentContext(), null, 2));
  else if (args[0] === '--status' && (args.length === 1 || args.length === 3 && args[1] === '--goal')) {
    console.log(boundedOutput(await inspectDevelopmentStatus({ goalId: args[2] }), 8192));
  } else {
    throw Error('Usage: inspect-development-context.mjs [--status [--goal T27/S272]]');
  }
}
