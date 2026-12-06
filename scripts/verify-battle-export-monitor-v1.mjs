import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {classifyBattleProgressV1} from './monitor-ticket-23-battles-v1.mjs';
const [directory, output] = process.argv.slice(2);
const progress = JSON.parse(await fs.readFile(directory + '/progress.json', 'utf8'));
const exportProgress = JSON.parse(await fs.readFile(directory + '/terminal-export-progress.json', 'utf8'));
const now = Date.parse(exportProgress.at) + 1000;
const input = {run: {status: 'running'}, progress, exportProgress, isAlive: true, now};
const result = {status: 'running', modelCalls: 0};
try {
  assert.equal(classifyBattleProgressV1(input).health, 'exporting');
  assert.equal(classifyBattleProgressV1({...input, isAlive: false}).health, 'stopped');
  assert.equal(classifyBattleProgressV1({...input, now: now + 600000}).health, 'export_slow');
  assert.equal(classifyBattleProgressV1({...input, run: {status:'running', startedAt:new Date(now).toISOString()}}).health, 'running');
  result.status = 'passed';
} catch (error) { result.status = 'failed'; result.error = error.message; process.exitCode = 1; }
await fs.writeFile(output, JSON.stringify(result, null, 2));
console.log(JSON.stringify(result));
