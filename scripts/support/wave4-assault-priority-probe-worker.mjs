import fs from 'node:fs/promises';
import {parentPort, workerData} from 'node:worker_threads';
import {gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {applyOfficialPhaseInitiativeV1} from '../../packages/rule-atoms/official-phase-initiative-executor-v1.mjs';
import {createOfficialHumanConfirmedRuntimeV2} from '../../packages/product-composition/official-human-confirmed-runtime-v1.mjs';
import {loadWave4AgentMatchInputsV1} from './wave4-agent-match-host-v1.mjs';
import {createWave4ScopedNativeRuntime} from './wave4-turret-room-v1.mjs';

async function readState(file) {
  if ((await fs.stat(file)).size > 4 * 1024 * 1024) throw Error('snapshot_limit');
  return JSON.parse(gunzipSync(await fs.readFile(file), {maxOutputLength: 24 * 1024 * 1024}));
}

async function inspect(runtime, {stateFile, authority, units, candidates}) {
  const state = await readState(stateFile);
  if (hash(state) !== authority.stateHash || runtime.descriptor.runtimeHash !== authority.runtimeHash ||
      state.phase !== 'assault' || state.pieces.length > 64) throw Error('snapshot_mismatch');
  const visible = new Map(units.map(u => [u.unitId, u.sideKey]));
  const branches = [];
  for (const {candidateId, action} of candidates) {
    const side = action.chosenFirstActorSideKey;
    const next = applyOfficialPhaseInitiativeV1(state, action.sourceAction).state;
    if (next.activeSideKey !== side || next.phase !== 'assault') throw Error('transition_mismatch');
    const menu = runtime.enumerate(next, {sideKey: side});
    const shots = [];
    for (const d of menu.parameterDomains) {
      if (d.actionType !== 'ranged_attack' || visible.get(d.pieceId) !== side) continue;
      const targets = [];
      for (const id of d.parameterSchema.targetUnitId.enum) {
        if (!visible.has(id) || visible.get(id) === side) continue;
        const plan = d.constraints.targetPlans?.find(p => p.targetUnitId === id);
        targets.push({unitId: id, hitDice: plan?.chance?.layout?.hit ?? null});
      }
      if (targets.length) shots.push({shooter: d.pieceId, weapon: d.weaponName, targets});
    }
    if (shots.length > 32 || shots.reduce((n, s) => n + s.targets.length, 0) > 128) throw Error('menu_limit');
    branches.push({candidateId, firstActor: side, phase: next.phase, markerHolder: next.firstPlayerSideKey, shots});
  }
  return {status: 'known', scope: 'immediate_visible_parameterized_ranged_attacks',
    visibleUnits: units, branches};
}

async function boot({root, initialFile, authority}) {
  const initial = await readState(initialFile);
  if (hash(initial) !== authority.initialHash) throw Error('initial_mismatch');
  const inputs = await loadWave4AgentMatchInputsV1(root);
  const runtime = createOfficialHumanConfirmedRuntimeV2(createWave4ScopedNativeRuntime({
    inputs, runtimeInitialState: initial, ...initial.simulationRuntimeInputs.native
  }));
  if (runtime.descriptor.runtimeHash !== authority.runtimeHash) throw Error('runtime_mismatch');
  return runtime;
}

try {
  const runtime = await boot(workerData);
  parentPort.postMessage({status: 'ready'});
  parentPort.on('message', async request => {
    try {
      parentPort.postMessage(await inspect(runtime, request));
    } catch (error) {
      const reasons = ['snapshot_limit', 'snapshot_mismatch', 'transition_mismatch', 'menu_limit'];
      parentPort.postMessage({status:'unknown', reason:reasons.includes(error.message) ? error.message : 'rules_unavailable'});
    }
  });
} catch {
  parentPort.postMessage({status:'unknown', reason:'runtime_unavailable'});
}
