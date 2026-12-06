import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {m,c,room,first,last,turns,base,read,write,hash,dbFor,loadFrame} from '../../fixture.mjs';
import {createStarcraftTmgPrivatePayloadCodec as codec} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/room-store/room-store-v1.mjs';
import {bindOfficialReleaseRulesRuntimeV2 as bind} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/source-data/official-release-context-v2.mjs';
import {publishWave4DualAuthoredSimulation as publish} from 'file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/scripts/support/wave4-dual-authored-simulation-release.mjs';
import {createStarcraftTmgSceneQueryServiceV1 as sceneService} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/online-agent-session/scene-query-service-v1.mjs';
const {input}=loadFrame(first);
let service,release;
async function spatial(q){if(!service){const db=dbFor('','room.sqlite'),cc=codec({key:read(base+'/rooms/'+room+'/host.private.json').storeKey,keyId:room+'-store'});
 const cp=n=>cc.decode(db.prepare('select checkpoint_cipher from sc_checkpoints where state_revision=?').get(n).checkpoint_cipher,'room:'+room+':checkpoint:'+n);
 const initial=cc.decode(db.prepare('select initial_envelope_cipher from sc_rooms').get().initial_envelope_cipher,'room:'+room+':initial-envelope'),start=cp(0),frozen=cp(2);db.close();assert.equal(hash(frozen.state),c.authority.stateHash);
 const agg={roomId:room,stateRevision:2,envelope:{...initial,state:frozen.state,stateHash:frozen.stateHash,stateRevision:2,journalHeadHash:frozen.journalHeadHash}};
 release=await publish({root:'/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/../first-movement-model-validation/frozen',directory:path.resolve(import.meta.dirname,'bound-rules','release')});const ctx=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});assert.equal(release.manifest.manifestHash,initial.matchBinding.releaseBinding.manifestHash);
 const rt=bind({context:ctx,runtime:ctx.resources.rulesRuntime.create({state:start.state})});assert.equal(rt.descriptor.runtimeHash,initial.matchBinding.rulesRuntimeBinding.runtimeHash);
 console.log('runtime and binding verified');service=sceneService({roomStore:{loadRoom:async id=>id===room?agg:null},rulesRuntime:rt,seatKey:'player1'});
 }return service.query(q);}


const slot=process.argv[2], files=import.meta.dirname+'/';
assert(/^(full|split)-(first|next|finish|repair)$/.test(slot));
const turn=read(files+slot+'.response.json').output.providerTurn.toolCalls[0];assert.equal(turn.name,'query_spatial_rules');
const args=turn.arguments;try{
 const q=await spatial({roomProjection:input.roomProjection,legalSpace:input.legalSpace,spatialObservation:input.spatialObservation,
  request:{requestId:args.requestId,queryKind:args.queryKind,arguments:JSON.parse(args.argumentsJson)}});
 assert.equal(q.authority.stateHash,c.authority.stateHash);const {queryReceiptHash,...body}=q;assert.equal(hash(body),queryReceiptHash);
 fs.writeFileSync(files+slot+'.query.json',JSON.stringify(q));console.log(q.queryKind,q.status,q.reason??'',q.queryReceiptHash);
} finally {release?.close();}
