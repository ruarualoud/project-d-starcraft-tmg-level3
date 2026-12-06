export function projectWave4LocalDecisionFailureV1(error,{root,roomId,seatKey,scopeKey}={}){
 const name=/^[A-Za-z][A-Za-z0-9]*Error$/.test(String(error?.name||''))?error.name:'Error';
 const code=/^[A-Z][A-Z0-9_]{0,120}$/.test(String(error?.code||''))?error.code:null;
 const message=String(error?.message||'');
 const safeMessage=name==='ReferenceError'&&/^[A-Za-z_$][A-Za-z0-9_$]* is not defined$/.test(message)?message:null;
 const frames=String(error?.stack||'').split('\n').slice(1).filter(line=>line.trimStart().startsWith('at ')&&line.includes('file://'+root+'/')).slice(0,12).map(line=>line.replaceAll('file://'+root+'/','').trim().slice(0,400));
 return {schemaVersion:'wave4_local_decision_failure_diagnostic_v1',roomId,seatKey,scopeKey,errorName:name,errorCode:code,safeMessage,sourceFrames:frames,observedAt:new Date().toISOString(),privateDiagnosticOnly:true,modelInput:false,mutationAuthority:false,trainingTruth:false};
}
