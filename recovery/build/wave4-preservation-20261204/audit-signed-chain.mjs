import {createInterface} from 'node:readline';
import assert from 'node:assert/strict';
import {createStarcraftTmgPrivatePayloadCodec} from '../../starcraft-tmg-level3/packages/room-store/room-store-v1.mjs';
import {createStarcraftTmgRefereeCrypto,hashStarcraftTmgContract as hash} from '../../starcraft-tmg-level3/packages/authoritative-engine/referee-crypto-v1.mjs';
let codec,crypto,init,tip,room,rev=0,head,state,aggregate,reason,events=0;
for await(const line of createInterface({input:process.stdin})){
 if(reason)continue;
 try{
 const x=JSON.parse(line);
 if(x.kind==='setup'){
 const s=x.host;room=x.room;assert.equal(s.roomId,room);
 codec=createStarcraftTmgPrivatePayloadCodec({key:s.storeKey,keyId:room+'-store'});
 crypto=createStarcraftTmgRefereeCrypto({privateKey:s.privateKey,hmacSecret:s.hmacSecret,keyId:room+'-referee'});
 init=codec.decode(x.initial,'room:'+room+':initial-envelope');
 assert.equal(init.stateRevision,0);assert.equal(hash(init.state),init.stateHash);
 const {bindingHash,refereeSignature,...binding}=init.matchBinding;
 assert.equal(hash(binding),bindingHash);assert.ok(crypto.verify(binding,refereeSignature,'match_binding'));
 head=init.journalHeadHash;state=init.stateHash;
 }else if(x.kind==='event'){
 const e=codec.decode(x.cipher,'room:'+room+':private:'+x.seq);events++;
 if(e.type!=='accepted_transition')continue;
 const {journalHash,refereeSignature,audit,...core}=e.payload.receipt;
 assert.ok(crypto.verify(core,refereeSignature,'accepted_receipt'),'bad receipt signature');
 assert.equal(hash({receipt:core,refereeSignature}),journalHash);
 assert.equal(core.matchBindingHash,init.matchBindingHash);
 assert.equal(core.previousJournalHash,head);assert.equal(core.preStateRevision,rev);
 assert.equal(core.postStateRevision,rev+1);assert.equal(core.preStateHash,state);
 rev++;head=journalHash;state=core.postStateHash;
 }else if(x.kind==='tip'){
 aggregate=codec.decode(x.cipher,'room:'+room+':aggregate');tip=aggregate.envelope;
 assert.equal(hash(tip.state),tip.stateHash);assert.equal(tip.stateHash,state);
 assert.equal(tip.journalHeadHash,head);assert.equal(aggregate.stateRevision,rev);assert.equal(tip.stateRevision,rev);
 }
 }catch(e){reason=e.code==='ERR_ASSERTION'?'signature, binding or state chain mismatch at '+rev:e.name+': '+String(e.message).slice(0,80);}
}
console.log(JSON.stringify({signedVerified:rev,privateEvents:events,stateHash:state,tipVerified:!!tip&&!reason,error:reason||null}));
