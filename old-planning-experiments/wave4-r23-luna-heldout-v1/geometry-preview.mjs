import fs from 'node:fs/promises';import{gunzipSync}from'node:zlib';import path from 'node:path';import{evaluate}from'./evaluate-board.mjs';
const base=path.resolve(import.meta.dirname,'../wave4-r23-deployment-reachability-20261204');
const rt=path.resolve(import.meta.dirname,'../wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime');
const local=p=>import(path.join(rt,p));const {hashStarcraftTmgContract:hash}=await local('packages/authoritative-engine/referee-crypto-v1.mjs');
const get=async n=>JSON.parse(await fs.readFile(path.join(base,n)));const offsets=JSON.parse(await fs.readFile(new URL('selected-offsets.json',import.meta.url)));
for(const ref of ['A','B']){
 const s=JSON.parse(gunzipSync(await fs.readFile(path.join(base,'state','Gate-'+ref+'-assault.gz'))));
 const w=await get(ref+'-window-witness.json');
 const move=(model,dx,dy)=>{model.xInches=Math.round((model.xInches+dx/1000)*1000)/1000;model.yInches=Math.round((model.yInches+dy/1000)*1000)/1000;};
 const rap=s.pieces.find(u=>u.id===w.attacker);for(const m of [rap,...rap.models])move(m,offsets.Gate[0]+1450,offsets.Gate[1]);
 if(ref==='B'){const piece=s.pieces.find(u=>u.id===w.unit);const follower=piece.models.find(m=>m.id===w.params.placements[0].modelId);follower.xInches=20.100;follower.yInches=31.100;}
 console.log('geometry preview ONLY',ref,s.activeSideKey);
 const result=await evaluate({local,hash},'Gate',{ref,unitId:w.unit},s,w);console.log('preview result',ref,result.status);
}
