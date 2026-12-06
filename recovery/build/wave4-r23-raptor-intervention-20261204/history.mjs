import * as fs from 'node:fs';import {gunzipSync} from 'node:zlib';import path from 'node:path';
const rt="/Users/rualoud/Downloads/codex_project/project-d/build/wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime";const host=JSON.parse(fs.readFileSync(path.resolve(rt,'../state/host.private.json')));
const {createStarcraftTmgPrivatePayloadCodec}=await import(rt+'/packages/room-store/room-store-v1.mjs');
export const codec=createStarcraftTmgPrivatePayloadCodec({key:host.storeKey,keyId:host.roomId+'-store'}),room=host.roomId;
const unzip=n=>gunzipSync(fs.readFileSync(path.join(import.meta.dirname,'state',n))).toString();
export const checkpoint=n=>codec.decode(unzip('cp-'+n+'.gz'),'room:'+room+':checkpoint:'+n);
export function journal(){return JSON.parse(unzip('journal.gz')).map(([i,c])=>codec.decode(c,'room:'+room+':private:'+i));}
if(process.argv[1]===import.meta.filename){for(const e of journal()){let r=e.payload?.payload?.receipt??e.payload?.receipt??e.receipt??e;
if(r.postStateRevision || e.sequence===24)console.log(e.sequence,e.type,e.eventType,Object.keys(e.payload||{}),Object.keys(r).slice(0,24),r.postStateRevision,JSON.stringify(r.action??r.core?.action??{}).slice(0,160))}}
