import {createStarcraftTmgReadonlyQueryDiagnosticsV1} from '../../packages/online-agent-session/readonly-query-diagnostics-v1.mjs';
import path from 'node:path';
import { createStarcraftTmgHostedBotSeatRuntimeV1 } from '../../packages/online-agent-session/hosted-bot-seat-runtime-v1.mjs';
import { createStarcraftTmgMatchDecisionContinuityV1 } from '../../packages/online-agent-session/match-decision-continuity-v1.mjs';
import { createStarcraftTmgPlayerSpatialObservationV1 } from '../../packages/online-agent-session/player-spatial-observation-v1.mjs';
import { createStarcraftTmgSceneQueryServiceV1 } from '../../packages/online-agent-session/scene-query-service-v1.mjs';
import { createSqliteStarcraftTmgHostedBotSeatStoreV1 } from '../../packages/online-agent-session/sqlite-hosted-bot-seat-store-v1.mjs';
import { createSqliteStarcraftTmgMatchDecisionJournalV1 } from '../../packages/online-agent-session/sqlite-match-decision-journal-v1.mjs';
import { createStarcraftTmgTurnPlanRuntimeV1 } from '../../packages/online-agent-session/turn-plan-runtime-v1.mjs';
import { bindOfficialReleaseRulesRuntimeV2 } from '../../packages/source-data/official-release-context-v2.mjs';

export async function attachWave4HostedSeats({native, bound, roomId, matchId, directory, credentials,
  createDecisionPort, automationConsent, pregameRosterPlans}) {
  const current = () => native.store.loadRoom(roomId);
  const head = await current();
  const binding = head.envelope.matchBinding;
  if (binding.matchId !== matchId || binding.releaseBinding?.manifestHash !== bound.context.manifest.manifestHash) {
    throw new Error('WAVE4_HOSTED_ROOM_BINDING_MISMATCH');
  }
  const rulesRuntime = bindOfficialReleaseRulesRuntimeV2({context: bound.context, runtime: bound.runtime});
  const runtimes = new Map();
  const resources = [];
  async function detach() {
    try {
      await Promise.all(Array.from(runtimes.values(), seat => seat.runtime.close()));
    } finally {
      for (const resource of resources.reverse()) resource.close();
    }
  }
  const approvedAt = automationConsent.approvedAt ?? new Date().toISOString();
  try {
    const store = createSqliteStarcraftTmgHostedBotSeatStoreV1({filename: path.join(directory, 'hosted-seats.sqlite')});
    resources.push(store);
    const journal = createSqliteStarcraftTmgMatchDecisionJournalV1({filename: path.join(directory, 'hosted-decisions.sqlite')});
    resources.push(journal);
    for (const seatKey of ['player1', 'player2']) {
      const scope = Object.freeze({gameId: binding.gameId, roomId, matchBindingHash: binding.bindingHash, seatKey});
      const continuity = createStarcraftTmgMatchDecisionContinuityV1({journal});
      const turnPlan = createStarcraftTmgTurnPlanRuntimeV1({decisionContinuity: continuity});
      const queryDiagnostics = createStarcraftTmgReadonlyQueryDiagnosticsV1({directory: path.join(directory, seatKey), roomId, seatKey});
      const scene = createStarcraftTmgSceneQueryServiceV1({roomStore: native.store, rulesRuntime, seatKey,
        observeQueryDiagnostic: queryDiagnostics.observe, observeQueryLifecycle: queryDiagnostics.observe, observeQueryBatchDiagnostic: queryDiagnostics.observe});
      const memoryQueryPort = {query: request => continuity.query({...request, scope})};
      const decisionPort = await createDecisionPort({scope, spatialQueryPort: scene, memoryQueryPort});
      const stageDiagnostics = createStarcraftTmgReadonlyQueryDiagnosticsV1({directory: path.join(directory, seatKey), roomId, seatKey, channel: 'hosted_stage'});
      const runtime = createStarcraftTmgHostedBotSeatRuntimeV1({
        observeStageLifecycle: stageDiagnostics.observe,
        roomPort: native.room, store, decisionPort, decisionContinuity: continuity, turnPlanRuntime: turnPlan,
        spatialObservationProjector: createStarcraftTmgPlayerSpatialObservationV1,
        spatialActionQueryRuntime: scene, matchMode: 'agent_vs_agent',
      });
      runtimes.set(seatKey, {runtime, turnPlan, scope});
      await runtime.attach({scope, seatToken: credentials[seatKey].seatToken, autoDrive: false,
        automationConsent: {approved: true, approvedBy: 'human', scope: 'current_match_bot_seat', approvedAt},
        pregameRosterPlan: pregameRosterPlans?.[seatKey]});
    }
  } catch (error) {
    await detach();
    throw error;
  }
  function seat(seatKey) {
    const found = runtimes.get(seatKey);
    if (!found) throw new TypeError('WAVE4_HOSTED_UNKNOWN_SEAT');
    return found;
  }
  return {
    current,
    drive(seatKey,retryOnlyAttemptKey) {
      const {runtime, scope} = seat(seatKey);
      return runtime.drive({scope,...(retryOnlyAttemptKey?{retry:true,retryOnlyAttemptKey}:{})});
    },
    async readSeat(seatKey) {
      const {runtime, scope, turnPlan} = seat(seatKey);
      await turnPlan.hydrate({scope});
      return {hosted: await runtime.read({scope}), plan: turnPlan.read({scope})};
    },
    replay(seatKey) {
      seat(seatKey);
      return native.room.replayRoom({roomId, seatToken: credentials[seatKey].seatToken});
    },
    async close() {
      try { await detach(); } finally { native.close(); }
    },
  };
}
