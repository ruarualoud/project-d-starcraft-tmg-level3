import path from 'node:path';
import {readFile,mkdir} from 'node:fs/promises';
import {setTimeout as wait} from 'node:timers/promises';
import {atomicWrite} from '../lib/development-context.mjs';

export function phaseScreenshotBoundaryV1(before,after,roomId){
  const previous=before.envelope.state,current=after.envelope.state;
  if(after.stateRevision<=before.stateRevision||(!current.terminal&&!current.gameOver
    &&previous.round===current.round&&previous.phase===current.phase))return null;
  return {schema:'starcraft_tmg_phase_screenshot_gate_v1',roomId,revision:after.stateRevision,
    stateHash:after.envelope.stateHash,endedRound:previous.round,endedPhase:previous.phase,
    currentRound:current.round,currentPhase:current.phase,scores:current.scores,
    terminal:Boolean(current.terminal||current.gameOver),trainingTruth:false};
}
export function createPhaseScreenshotGateV1({directory,roomId}){
  const root=path.resolve(directory),pendingFile=path.join(root,'phase-screenshot.pending.public.json');
  const ackFile=path.join(root,'phase-screenshot.ack.public.json');
  async function read(file){try{return JSON.parse(await readFile(file,'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}}
  async function waitForCapture(){
    const pending=await read(pendingFile);if(!pending)return;
    while(true){
      const ack=await read(ackFile);
      if(ack?.roomId===roomId&&ack.revision===pending.revision&&ack.stateHash===pending.stateHash
        &&ack.capturedBy==='cua_repl'&&ack.actualHumanTable===true
        &&typeof ack.screenshot==='string'&&path.resolve(ack.screenshot).startsWith(root+path.sep)
        &&/\.jpe?g$/i.test(ack.screenshot)){
        try{if((await readFile(ack.screenshot)).length>1000)return;}catch(e){if(e.code!=='ENOENT')throw e;}
      }
      await wait(1000);
    }
  }
  return {waitForCapture,async afterAction(before,after){
    const boundary=phaseScreenshotBoundaryV1(before,after,roomId);if(!boundary)return;
    await mkdir(root,{recursive:true});
    await atomicWrite(pendingFile,JSON.stringify(boundary,null,2));
    console.log(JSON.stringify({event:'phase_screenshot_required',...boundary}));
    await waitForCapture();
  }};
}
