// Navigation only: no product tests, native actions, Provider or environment probe.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { navigationBudgets, assertNavigation, readJson, renderCurrent } from './lib/development-context.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export async function verifyDevelopmentNavigation({ directory = root, staged = false } = {}) {
  const changed = staged ? execFileSync('git',['diff','--cached','--name-only','--diff-filter=ACMR'],{cwd:directory,encoding:'utf8'}).trim().split('\n') : null;
  const relevant = ['CURRENT_WORK.md','AGENTS.md','coordination/current-development.json'];
  if (staged && !changed.some(p=>relevant.includes(p))) return { status:'not_affected',checks:[] };
  const read = async name => staged
    ? execFileSync('git',['show',`:${name}`],{cwd:directory,encoding:'utf8'})
    : fs.readFile(path.join(directory,name),'utf8');
  const checks=[];
  for (const b of navigationBudgets) {
    const text=await read(b.path);
    checks.push({file:b.path,...assertNavigation(text,b.path)});
  }
  let state;
  if (staged) state=JSON.parse(await read('coordination/current-development.json'));
  else state=await readJson(path.join(directory,'coordination/current-development.json'));
  if(await read('CURRENT_WORK.md')!==renderCurrent(state))throw Error('CURRENT_VIEW_STALE: run update-development-context; stage the source and its view together');
  return {status:'passed',checks,generatedViewMatches:true};
}
if (typeof process !== 'undefined' && process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  console.log(JSON.stringify(await verifyDevelopmentNavigation({staged:process.argv.includes('--staged')})));
}
