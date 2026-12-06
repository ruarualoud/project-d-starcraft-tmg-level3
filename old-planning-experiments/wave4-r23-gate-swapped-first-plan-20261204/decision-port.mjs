import {createStarcraftTmgLiveFlashDecisionPortV1 as create} from '../wave4-r23-deployment-first-plan-20261204/cross-831bf110/runtime/packages/online-agent-session/live-flash-decision-port-v1.mjs';

let observe = null;
export function observePlanningCommit(hook) { observe = hook; }
export function createStarcraftTmgLiveFlashDecisionPortV1(options) {
  const store = options.store;
  return create({...options,store:{...store,async commit(scope,revision,record) {
    const result = await store.commit(scope,revision,record);
    if (result.ok && observe) await observe(record);
    return result;
  }}});
}
