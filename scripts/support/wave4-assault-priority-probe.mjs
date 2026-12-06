import {Worker} from 'node:worker_threads';
import {performance} from 'node:perf_hooks';

const unavailable = reason => ({status: 'unknown', reason});

function receive(worker, ms) {
  return new Promise(resolve => {
    const finish = result => {
      clearTimeout(timer);
      worker.off('message', finish);
      worker.off('error', failed);
      worker.off('exit', failed);
      resolve(result);
    };
    const failed = () => finish(unavailable('worker_unavailable'));
    const timer = setTimeout(() => finish(unavailable('deadline')), ms);
    worker.once('message', finish);
    worker.once('error', failed);
    worker.once('exit', failed);
  });
}

// Host-only for isolated visible-board experiments. A snapshot search cannot open this port.
export function createWave4AssaultPriorityProbe({
  root, initialFile, initialHash, roomId, matchBindingHash, manifestHash, runtimeHash,
  deadlineMs = 90000, startupMs = 240000
}) {
  if (![deadlineMs, startupMs].every(n => Number.isSafeInteger(n) && n > 0)
      || deadlineMs > 90000 || startupMs > 240000) throw Error('priority_probe_budget_invalid');
  let worker, warmup, ready = false, occupied = false, retired = false;
  async function close() {
    retired = true;
    const instance = worker;
    worker = null;
    if (instance) await instance.terminate();
  }
  async function warm() {
    if (retired) return unavailable('worker_closed');
    if (!warmup) warmup = (async () => {
      const start = performance.now();
      worker = new Worker(new URL('./wave4-assault-priority-probe-worker.mjs', import.meta.url), {
        workerData: {root, initialFile, authority: {initialHash, runtimeHash}}
      });
      worker.on('error', () => { retired = true; });
      worker.once('exit', () => { retired = true; });
      const result = await receive(worker, startupMs);
      ready = result.status === 'ready';
      if (result.status !== 'ready') await close();
      return {...result, elapsedMs: Math.round(performance.now() - start)};
    })();
    return warmup;
  }
  async function inspect(input, stateFile) {
    const start = performance.now();
    const {authority, finiteActions, parameterDomains} = input.spatialActionSpace;
    const obs = input.spatialObservation;
    if (authority?.sceneScope?.kind !== 'live_room' || authority.roomId !== roomId ||
        authority.matchBindingHash !== matchBindingHash || authority.releaseBinding?.manifestHash !== manifestHash ||
        authority.releaseBinding?.runtimeHash !== runtimeHash || authority.stateHash !== obs.stateHash ||
        authority.stateRevision !== obs.stateRevision || authority.spatialObservationHash !== obs.observationHash ||
        obs.viewer?.seatKey !== authority.seatKey || obs.viewer.visibilityScope !== 'seat' ||
        !obs.viewer.sourceWasExactViewerShape) return unavailable('scope_mismatch');
    if (finiteActions.length !== 2 || parameterDomains.length ||
        !['player1', 'player2'].every(side => finiteActions.some(({action}) =>
          action?.chosenFirstActorSideKey === side && action.sideKey === authority.seatKey &&
          action.phase === 'assault' && action.actionType === 'choose_first_actor' &&
          action.sourceRuntimeKind === 'phase_initiative' && action.sourceAction?.chosenFirstActorSideKey === side))) return null;
    if (obs.units.length > 32 || obs.models.length > 128) return unavailable('board_limit');
    if (retired || !ready || !worker || occupied) return unavailable('worker_unavailable');
    occupied = true;
    try {
      const pending = receive(worker, deadlineMs);
      worker.postMessage({stateFile, authority: {stateHash: obs.stateHash, runtimeHash},
        units: obs.units.map(({unitId, unitName, sideKey}) => ({unitId, unitName, sideKey})),
        candidates: finiteActions.map(({candidateId, action}) => ({candidateId, action}))});
      const result = await pending;
      if (result.reason === 'deadline' || result.reason === 'worker_unavailable') await close();
      return {...result, elapsedMs: Math.round(performance.now() - start)};
    } finally {
      occupied = false;
    }
  }
  return {warm, inspect, close};
}
