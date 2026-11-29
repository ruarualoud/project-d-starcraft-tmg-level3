import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { compileWave4PvpDataCandidate } from './compile-wave4-pvp-data-candidate.mjs';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const directory = path.resolve(root, process.argv[2]);
assert.ok(directory.startsWith(path.join(root, 'build/wave4-web') + path.sep));
const baselineName = process.argv[3];
assert.ok(baselineName && path.basename(baselineName) === baselineName);
const read = async name => JSON.parse(await fs.readFile(path.join(directory, name), 'utf8'));
const [state, scope, baseline, { context }] = await Promise.all([
  fs.readFile(path.join(directory, 'coverage-checkpoint.json.gz')).then(bytes => JSON.parse(gunzipSync(bytes))),
  read('scope.json'),
  read(baselineName),
  compileWave4PvpDataCandidate(root),
]);
assert.equal(state.phase, 'assault');
const stateHash = hash(state);
assert.ok(baseline.declarations.parameterDomains.length);
assert.ok(baseline.declarations.parameterDomains.every(row => row.constraints.stateHash === stateHash));
assert.equal(hash(baseline.declarations), baseline.menuHash);
const component = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
  definitionIds: scope.characteristicRuntimeDefinitionIds, sourceDefinitionIds: scope.sourceDefinitionIds,
  ...scope.runtimeOptions });
const cpuMilliseconds = started => {
  const { user, system } = process.cpuUsage(started);
  return Math.round((user + system) / 1000);
};
const start = process.cpuUsage();
const menu = component.rangedDeclaration.enumerate(state);
const firstEnumerationCpuMs = cpuMilliseconds(start);
assert.deepEqual(menu, baseline.declarations);
const beforeShape = structuredClone(state);
const repeatedStart = process.cpuUsage();
assert.deepEqual(component.rangedDeclaration.enumerate(beforeShape), baseline.declarations);
const repeatedEnumerationCpuMs = cpuMilliseconds(repeatedStart);

menu.parameterDomains[0].constraints.choices[0].targets.length = 0;
assert.deepEqual(component.rangedDeclaration.enumerate(beforeShape), baseline.declarations);
const attacker = beforeShape.pieces.find(row => row.id === 'siege');
beforeShape.scores.player1 += 1;
const changedDomain = component.rangedDeclaration.enumerate(beforeShape).parameterDomains[0];
assert.ok(changedDomain);
assert.equal(changedDomain.constraints.stateHash, hash(beforeShape));
assert.notEqual(changedDomain.domainId, baseline.declarations.parameterDomains[0].domainId);
attacker.activatedPhases.assault = true;
assert.deepEqual(component.rangedDeclaration.enumerate(beforeShape).parameterDomains, []);
assert.equal(hash(state), stateHash);
console.log(JSON.stringify({ stateHash, menuHash: baseline.menuHash,
  baselineCpuMs: baseline.cpuMs, firstEnumerationCpuMs, repeatedEnumerationCpuMs,
  terrainCount: state.board.terrain.length, coveredSelections: baseline.declarations.parameterDomains.flatMap(
    row => row.constraints.choices.map(choice => ({ ability: choice.reactionAbilityName, targets: choice.targets.length }))),
  deepEqualMenu: true, returnedMenuMutationIsolated: true, mutatedStateCacheMiss: true }));
