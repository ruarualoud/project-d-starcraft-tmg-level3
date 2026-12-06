import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {classifyPostgameSourceV1} from './postgame-paired-product-runtime-v1.mjs';
const need=(v,c)=>{if(!v)throw Error(c);};

// Adapter for the existing V2 Room-backed review port. Host resolvers supply
// frozen assets and materialize the replayed checkpoint; model refs never
// become filesystem paths or invented state/receipts.
export function createPostgameProductReviewExperimentAdapterV1({executor,
  resolveBundle,materializeCheckpoint,controls,horizon}){
  const normalized=r=>({ok:true,initialStateHash:r.sourceStateHash,
    replayMatchesCurrent:r.replayMatchesCurrent,metrics:r.metrics,
    trajectoryRef:r.trajectoryRef,windowComplete:r.windowComplete,
    opponentResponseTrace:r.opponentResponseTrace||[],trainingTruth:false});
  return Object.freeze({
    async run(input){
      need(input.isolatedBranchRequired===true&&input.sourceRoomMutationAllowed===false
        &&input.hiddenEvaluatorContextVisibleToGameplayAgent===false,'POSTGAME_REVIEW_ISOLATION_REQUIRED');
      const source=await materializeCheckpoint({sourceRoomId:input.sourceRoomId,
        checkpoint:input.sourceCheckpoint,envelope:input.initialEnvelope});
      need(source.stateHash===input.sourceCheckpoint.stateHash
        &&hash(input.initialEnvelope.state)===source.stateHash,'POSTGAME_REVIEW_SOURCE_MISMATCH');
      // V2's older reviewer has no engineering-contamination result channel.
      // Fail here, before buying either arm, rather than silently dropping it.
      need(classifyPostgameSourceV1(source).maySupportStrategyEvaluation,
        'POSTGAME_REVIEW_REQUIRES_AUDITED_SOURCE');
      const strategyBundle=await resolveBundle(input.subjectStrategyRef);
      const opponentBundle=await resolveBundle(input.opponentPolicy.strategySnapshotRef);
      need(hash(strategyBundle)===input.subjectStrategyRef.hash
        &&hash(opponentBundle)===input.opponentPolicy.strategySnapshotRef.hash,
        'POSTGAME_REVIEW_ASSET_MISMATCH');
      const result=await executor.run({executionKey:input.executionKey,armName:input.armName,
        source,subjectSeat:input.subjectSeat,strategyBundle,opponentBundle,
        controls:{...controls,randomSeed:input.rng.seed},horizon,trainingTruth:false});
      need(result.windowComplete,'POSTGAME_REVIEW_WINDOW_INCOMPLETE');
      return normalized(result);
    },
    async readExecution(input){
      const result=await executor.readExecution(input);
      if(result.status!=='completed')return result;
      if(!result.sourceEligibility?.maySupportStrategyEvaluation)
        return {status:'commit_unknown',reason:'POSTGAME_REVIEW_REQUIRES_AUDITED_SOURCE'};
      // Do not recover a truncated result as a completed V2 measurement.
      if(!result.windowComplete)return {status:'commit_unknown',reason:'POSTGAME_REVIEW_WINDOW_INCOMPLETE'};
      return {status:'completed',result:normalized(result)};
    },
  });
}
