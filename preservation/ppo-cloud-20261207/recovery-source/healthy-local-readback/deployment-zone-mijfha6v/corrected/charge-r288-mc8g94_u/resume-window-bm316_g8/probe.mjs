
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createInterface} from 'node:readline';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
const [root,dir,out,mode]=process.argv.slice(2),roomId=path.basename(dir);
const {openPpoV31Room,loadPpoV31Inputs}=await import(pathToFileURL(path.join(root,'scripts/support/starcraft-ppo-v31-host-v1.mjs')));
const {hashStarcraftTmgContract:hash}=await import(pathToFileURL(path.join(root,'packages/authoritative-engine/referee-crypto-v1.mjs')));
const {replaySampleReceipts}=await import('./'+mode+'.mjs');
const policy=JSON.parse(await fs.readFile(path.join(dir,'behavior-checkpoint.json'),'utf8'));
const host=await openPpoV31Room({loaded:await loadPpoV31Inputs(root),directory:dir,roomId,matchId:roomId+'-chance',readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
const count=4, priv=[],samples=[],db=new DatabaseSync(path.join(dir,'room.sqlite'),{readOnly:true});
const pub=db.prepare("select json_extract(payload_json,'$.payload') payload from sc_public_journal where room_id=? and json_extract(payload_json,'$.type')='accepted_transition' order by sequence limit ?").all(roomId,count).map(r=>JSON.parse(r.payload));
db.close();assert.equal(pub.length,count);
const stream=createReadStream(path.join(dir,'samples.ndjson'),{encoding:'utf8'});
try{for await(const line of createInterface({input:stream,crlfDelay:Infinity})){samples.push(JSON.parse(line));if(samples.length===count)break}}finally{stream.destroy()}
for(let seq=1;priv.length<count;seq++){
 const row=await host.native.store.loadPrivateJournalEntryAt(roomId,seq);assert.ok(row);
 if(row.payload.type==='accepted_transition')priv.push(row);
}
function freeze(v){if(v&&typeof v==='object'&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v)}return v}
const bundle={initialEnvelope:freeze(host.initial),privateJournal:freeze(priv),currentAggregate:{envelope:{stateHash:pub.at(-1).postStateHash,journalHeadHash:pub.at(-1).journalHash,stateRevision:count}}};
const checks=[],intervals=[],engine=host.native.engine;
let previous;const wrapper={...host,native:{...host.native,engine:{...engine,replay(input){
 const anchor=input.initialEnvelope;const rs=input.journal;const t=performance.now();const result=engine.replay(input);const ms=performance.now()-t;
 assert.ok(result.ok);const n=result.envelope.stateRevision;
 assert.equal(result.envelope.stateHash,pub[n-1].postStateHash);assert.equal(result.envelope.journalHeadHash,pub[n-1].journalHash);
 checks.push([n,result.envelope.stateHash,result.envelope.journalHeadHash]);intervals.push({base:anchor.stateRevision,receipts:rs.length,ms:Math.round(ms)});
 previous={anchor,rs};return result;
}}}};
const t=performance.now(),result=replaySampleReceipts(wrapper,bundle,samples),elapsedMs=Math.round(performance.now()-t);
assert.equal(result.envelope.stateRevision,count);
const linked=samples.map((x,i)=>{assert.equal(x.receiptHash,pub[i].journalHash);assert.equal(x.postStateHash,pub[i].postStateHash);assert.equal(hash(x.signedProposal??x.proposal),pub[i].proposalHash);return [x.stateHash,x.receiptHash,x.postStateHash,hash(x.signedProposal??x.proposal)]});
const incorrect=structuredClone(previous.rs);incorrect.at(-1).postStateHash='0'.repeat(64);
const bad=engine.replay({initialEnvelope:previous.anchor,journal:incorrect,reuseVerifiedPrefix:mode==='prefix'});
assert.ok(!bad.ok,'altered receipt accepted');
const output={mode,sampleCount:count,elapsedMs,intervals,checks,linkedHash:hash(linked),rejectedAltered:bad.reason?.code??bad.error?.code??true,receiptCount:intervals.reduce((s,x)=>s+x.receipts,0)};
await fs.writeFile(path.join(out,mode+'.public.json'),JSON.stringify(output,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(output));
await host.native.store.close();
