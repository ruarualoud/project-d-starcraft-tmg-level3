import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {atomicWrite} from '../lib/development-context.mjs';
const need=(v,c)=>{if(!v)throw Object.assign(Error(c),{code:c});};
const read=async f=>JSON.parse(await fs.readFile(f,'utf8'));
// A capture is supplied by the real CUA browser. This module records and gates
// it; it neither renders a board nor substitutes an image for the browser.
export async function recordActualPhaseScreenshotV1({directory,roomId,revision,stateHash,screenshot,
  captureMethod,observedCaption,capturedAt,readCurrent}) {
  const root=await fs.realpath(directory),file=await fs.realpath(screenshot);
  need(file.startsWith(root+path.sep)&&/\.jpe?g$/i.test(file),'ACTUAL_SCREENSHOT_PATH_REQUIRED');
  need(['cua_tab_screenshot','cua_cdp_Page.captureScreenshot'].includes(captureMethod),'ACTUAL_CUA_CAPTURE_METHOD_REQUIRED');
  need(typeof observedCaption==='string'&&observedCaption.includes(roomId)&&observedCaption.includes(stateHash)
    &&new RegExp('r\\s*'+revision+'(?:\\D|$)','i').test(observedCaption),'ACTUAL_CAPTION_AUTHORITY_REQUIRED');
  need(typeof readCurrent==='function','ACTUAL_SCREENSHOT_CURRENT_AUTHORITY_REQUIRED');
  const pendingFile=path.join(root,'phase-screenshot.pending.public.json'),pending=await read(pendingFile);
  const same=a=>a?.roomId===roomId&&a.revision===revision&&a.stateHash===stateHash;
  need(same(pending)&&pending.schema==='starcraft_tmg_phase_screenshot_gate_v1','ACTUAL_SCREENSHOT_PENDING_MISMATCH');
  need(same(await readCurrent()),'ACTUAL_SCREENSHOT_NATIVE_AUTHORITY_MISMATCH');
  const bytes=await fs.readFile(file);need(bytes.length>1000&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255,'ACTUAL_JPEG_REQUIRED');
  const sha256=createHash('sha256').update(bytes).digest('hex');
  const ack={roomId,revision,stateHash,capturedBy:'cua_repl',actualHumanTable:true,screenshot:file,
    captureMethod,capturedAt:capturedAt||new Date().toISOString(),screenshotSha256:sha256,byteLength:bytes.length};
  const receipt={schemaVersion:'starcraft_tmg_actual_phase_screenshot_receipt_v1',boundary:pending,
    capture:ack,observedCaption,trainingTruth:false};
  const archive=path.join(root,'phase-screenshots','r'+String(revision).padStart(4,'0')+'.public.json');
  await fs.mkdir(path.dirname(archive),{recursive:true});
  let previous=null;try{previous=await read(archive);}catch(e){if(e.code!=='ENOENT')throw e;}
  if(previous)need(same(previous.boundary)&&previous.capture?.screenshotSha256===sha256
    &&previous.capture?.screenshot===file,'ACTUAL_SCREENSHOT_ARCHIVE_CONFLICT');
  else await atomicWrite(archive,JSON.stringify(receipt,null,2)+'\n');
  // Keep an immutable per-revision receipt before publishing the legacy gate
  // acknowledgement. A crash between the two is safe and retryable.
  need(same(await read(pendingFile))&&same(await readCurrent()),'ACTUAL_SCREENSHOT_AUTHORITY_CHANGED');
  await atomicWrite(path.join(root,'phase-screenshot.ack.public.json'),JSON.stringify(previous?.capture||ack,null,2)+'\n');
  return {ok:true,archive,receipt:previous||receipt,reused:!!previous};
}
