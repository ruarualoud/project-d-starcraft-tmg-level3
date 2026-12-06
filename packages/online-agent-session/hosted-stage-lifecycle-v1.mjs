// Operational diagnostics only; no task input/result enters either observer.
export async function runHostedStageWithLifecycleV1({record,operation,task,observeStage,observeLifecycle,monotonicNow=()=>performance.now(),wallNow=()=>new Date().toISOString()}){
 if(!observeStage&&!observeLifecycle)return task();
 const started=monotonicNow();let stage='stage_completed';
 const emit=state=>{if(!observeLifecycle)return;try{const pending=observeLifecycle({schemaVersion:'starcraft_tmg_hosted_bot_stage_lifecycle_v1',roomId:record.scope.roomId,seatKey:record.scope.seatKey,
  operation,stage:state,stateRevision:record.lastObservedStateRevision??null,stateHash:record.lastObservedStateHash??null,elapsedMs:Math.round(monotonicNow()-started),recordedAt:wallNow()});if(pending&&typeof pending.catch==='function')pending.catch(()=>{});}catch{}};
 emit('stage_started');
 try{return await task();}catch(error){stage='stage_failed';throw error;}finally{
  emit(stage);
  if(observeStage)try{observeStage({schemaVersion:'starcraft_tmg_hosted_bot_stage_observation_v1',roomId:record.scope.roomId,seatKey:record.scope.seatKey,lastObservedStateRevision:record.lastObservedStateRevision??null,
   operation,elapsedMs:Math.round(monotonicNow()-started),recordedAt:wallNow()});}catch{}
 }
}
