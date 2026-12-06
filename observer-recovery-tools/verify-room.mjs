import fs from 'node:fs'; import path from 'node:path'; import {DatabaseSync} from 'node:sqlite'; import {spawnSync} from 'node:child_process'; import {createHash,createPublicKey,verify as sigVerify} from 'node:crypto'; import assert from 'node:assert/strict'; import {fileURLToPath,pathToFileURL} from 'node:url';
const B=path.dirname(fileURLToPath(import.meta.url)),P=process.cwd(),I=P+'/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration';
const dir=process.argv[2], kind=process.argv[3], label=process.argv[4], dbdir=process.argv[5];const code=I;
const load=async(s)=>import(pathToFileURL(code+'/'+s)); const {hashStarcraftTmgContract:hash,canonicalStarcraftTmgJson:canonical}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const {createStarcraftTmgPrivatePayloadCodec}=await load('packages/room-store/room-store-v1.mjs');
const write=(name,obj)=>fs.writeFileSync(path.join(B,name),JSON.stringify(obj,null,1),{flag:'wx',mode:0o600});
const generated=dbdir==='--stream'?JSON.parse(fs.readFileSync(0,'utf8')):null;
const db=generated?{exec(){},close(){},prepare(sql){if(sql.includes('initial_envelope_cipher'))return {get:()=>generated.info};if(sql.includes('sc_checkpoints'))return {get:(id,n)=>generated.check[n]};if(sql.includes('sc_private_journal'))return {iterate:()=>generated.priv,get:()=>({n:generated.priv.length})};if(sql.includes('sc_public_journal'))return {iterate:()=>generated.pub,get:()=>({n:generated.pub.length})};throw new Error('unexpected read query');}}:new DatabaseSync(path.join(dbdir,'room.sqlite'),{readOnly:true}); db.exec('PRAGMA query_only=ON');
const info=db.prepare('select room_id,state_revision,initial_envelope_cipher from sc_rooms').get();
if(!info){write(label+'-chain.json',{roomRows:0});process.exit(0)}
const id=info.room_id;
if(kind==='preparing'){const events=[];let binding,boundFingerprint;for(const item of db.prepare('select payload_json from sc_public_journal where room_id=? order by sequence').iterate(id)){const ev=JSON.parse(item.payload_json);if(ev.payload.matchBinding){binding=ev.payload.matchBinding.bindingHash;boundFingerprint=ev.payload.matchBinding.refereePublicKeyFingerprint;}if(ev.payload.journalHash)events.push({revision:ev.payload.postStateRevision,stateHash:ev.payload.postStateHash,journalHash:ev.payload.journalHash});}write(label+'-chain.json',{roomId:id,rowRevision:info.state_revision,publicBindingHash:binding,refereeFingerprint:boundFingerprint,publicReceiptHeads:events,publicRows:db.prepare('select count(*) n from sc_public_journal').get().n,privateRows:db.prepare('select count(*) n from sc_private_journal').get().n});process.exit(0)}
// Project only the room-store decrypt field and the PUBLIC verification field in a child process. Never select login, bearer, HMAC or referee private-key fields.
const mixed=kind==='wave1'?'runner-private.json':'host.private.json';
const selected=spawnSync('/usr/bin/jq',['-c',kind==='wave1'?'[.storeEncryptionKeyBase64,.refereePublicKeyPem,.currentProductRuntimeVariant]':'[.storeKey,.publicKey,null]',path.join(dir,mixed)],{encoding:'utf8',stdio:['ignore','pipe','ignore']});assert.equal(selected.status,0);
const [storeKey,pem,variant]=JSON.parse(selected.stdout);
const codec=createStarcraftTmgPrivatePayloadCodec({key:storeKey,keyId:JSON.parse(info.initial_envelope_cipher).keyId});
const initial=codec.decode(info.initial_envelope_cipher,'room:'+id+':initial-envelope');const binding=initial.matchBinding;const pub=pem?createPublicKey(pem):null;
const fingerprint=pub?createHash('sha256').update(pub.export({type:'spki',format:'der'})).digest('hex'):null;
if(pub)assert.equal(fingerprint,binding.refereePublicKeyFingerprint);
function verified(v,s,purpose){
 if(!s||s.schemaVersion!=='starcraft_tmg_referee_signature_v1'||s.purpose!==purpose||s.keyId!==binding.refereeKeyId||s.hashAlgorithm!=='sha256'||s.signatureAlgorithm!=='ed25519'||s.contentHash!==hash(v))return false;
 if(!pub)return true;
 const payload={schemaVersion:'starcraft_tmg_referee_signature_payload_v1',purpose,keyId:s.keyId,canonicalization:s.canonicalization,hashAlgorithm:s.hashAlgorithm,contentHash:s.contentHash};
 return sigVerify(null,Buffer.from(canonical(payload)),pub,Buffer.from(s.signature,'base64url'));
}
const {bindingHash,refereeSignature:bindingSig,...bc}=binding;
assert.equal(hash(bc),bindingHash);assert(verified(bc,bindingSig,'match_binding'));assert.equal(initial.stateHash,hash(initial.state));
const all=[],events=[],heads=[{revision:0,stateHash:initial.stateHash,journalHash:initial.journalHeadHash}];let seq=0;
for(const e of db.prepare('select sequence,payload_cipher from sc_private_journal where room_id=? order by sequence').iterate(id)){
 assert.equal(e.sequence,++seq);const ev=codec.decode(e.payload_cipher,'room:'+id+':private:'+seq);if(ev.type!=='accepted_transition')continue;
 const r=ev.payload.receipt;const {journalHash,refereeSignature,audit,...v}=r;const last=heads.at(-1);
 assert(verified(v,refereeSignature,'accepted_receipt'));assert.equal(hash({receipt:v,refereeSignature}),journalHash);assert.equal(v.roomId,id);assert.equal(v.matchBindingHash,bindingHash);assert.equal(v.preStateRevision,last.revision);assert.equal(v.postStateRevision,last.revision+1);assert.equal(v.previousJournalHash,last.journalHash);assert.equal(v.preStateHash,last.stateHash);assert.equal(hash(v.events),v.eventsHash);
 all.push(r);heads.push({revision:v.postStateRevision,stateHash:v.postStateHash,journalHash});
}
assert.equal(info.state_revision,all.length);
for(const e of db.prepare('select payload_json from sc_public_journal where room_id=? order by sequence').iterate(id)){
 const r=JSON.parse(e.payload_json).payload;if(!r.journalHash)continue;
 const t=all[events.length];assert.equal(r.journalHash,t.journalHash);assert.equal(r.refereeSignature.signature,t.refereeSignature.signature);assert.equal(r.postStateHash,t.postStateHash);events.push(r.journalHash);
}
assert.equal(events.length,all.length);
const authorityAggregate=generated?.aggregate??(!generated&&['original','restart'].includes(kind)?db.prepare('select aggregate_cipher from sc_rooms where room_id=?').get(id)?.aggregate_cipher:null);
if(authorityAggregate){const full=codec.decode(authorityAggregate,'room:'+id+':aggregate');assert.equal(full.stateRevision,all.length);assert.equal(hash(full.envelope.state),heads.at(-1).stateHash);assert.equal(full.envelope.journalHeadHash,heads.at(-1).journalHash);}
write(label+'-chain.json',{id,revision:all.length,stateHash:heads.at(-1).stateHash,bindingHash,refereeFingerprint:binding.refereePublicKeyFingerprint,ed25519Reverified:!!pub,aggregateChecked:!!authorityAggregate,privateEvents:seq,publicTransitions:events.length,runtime:binding.rulesRuntimeBinding,heads});
if(kind!=='wave1'){db.close();process.exit(0);}
const {loadOfficialDevelopmentTrancheSourceLockFixtureV1:dataset,resolveOfficialDevelopmentTrancheFixtureRootV1:root}=await load('scripts/support/official-development-tranche-source-lock-fixture-v1.mjs');
const start=Date.now();let engineInfo={label,variant,checks:[]};
try{
 const cached=generated?.fixture;const {dataset:data}=cached?(await load('packages/source-data/official-development-tranche-source-lock-v1.mjs')).verifyOfficialDevelopmentTrancheSourceLockV1({lock:cached.lock,sourceBytes:Object.fromEntries(Object.entries(cached.members).map(([k,v])=>[k,Buffer.from(v,'base64')]))}):await dataset({root:await root({root:I})});
 const runt=async v=>(await load('packages/product-composition/official-current-product-match-runtime-v'+v+'.mjs'))['createOfficialCurrentProductMatchRuntimeV'+v];
 const base=(await runt(1))({dataset:data,state:initial.state});
 let rules=base;
 if(variant==='singleton_identity_v6')rules=(await runt(6))({legacyRuntime:base});
 else if(['charge_endpoint_v2','charge_access_v3','charge_cross_section_v4','charge_round_path_v5'].includes(variant)){
  rules=(await runt(2))({legacyRuntime:base});if(['charge_access_v3','charge_cross_section_v4'].includes(variant))rules=(await runt(3))({legacyRuntime:rules});
  if(variant==='charge_cross_section_v4')rules=(await runt(4))({legacyRuntime:rules});if(variant==='charge_round_path_v5')rules=(await runt(5))({legacyRuntime:rules});
 }
 if(rules.descriptor.runtimeHash!==binding.rulesRuntimeBinding.runtimeHash&&variant==='singleton_identity_v6'){
  const a=await load('packages/product-composition/archived/standard-room-aa4e3ac.mjs');rules=a.createSingleton({legacyRuntime:a.createBase({dataset:data,state:initial.state})});
 }
 assert.equal(rules.descriptor.runtimeHash,binding.rulesRuntimeBinding.runtimeHash,'frozen runtime hash mismatch');
 const {createStarcraftTmgAuthoritativeEngine:engineFactory}=await load('packages/authoritative-engine/transition-v1.mjs');
 assert(pub);const eng=engineFactory({rulesRuntime:rules,refereeCrypto:{descriptor:{keyId:binding.refereeKeyId,publicKeyFingerprint:fingerprint,productionReady:false},verify:verified}});
 const targets=Array.from(new Set([...(label==='daelaam-source'?[149]:[]),all.length]));
 for(const n of targets){
  const cp=db.prepare('select state_revision,checkpoint_cipher from sc_checkpoints where room_id=? and state_revision<? order by state_revision desc limit 1').get(id,n);
  const ck=cp?codec.decode(cp.checkpoint_cipher,'room:'+id+':checkpoint:'+cp.state_revision):null;
  if(ck){assert.equal(ck.stateHash,heads[cp.state_revision].stateHash);assert.equal(ck.journalHeadHash,heads[cp.state_revision].journalHash);}
  const tail=all.slice(cp?.state_revision||0,n),replay=eng.replay({initialEnvelope:initial,...(ck?{checkpoint:ck}:{}),journal:tail});
  const end={target:n,from:cp?.state_revision||0,replayed:replay.appliedCount??0,ok:replay.ok===true&&replay.envelope?.stateHash===heads[n].stateHash&&replay.envelope?.journalHeadHash===heads[n].journalHash,reason:replay.reason||replay.code||null};
  engineInfo.checks.push(end);if(!end.ok)throw new Error('native replay rejected '+String(replay.reason||''));
 }
 engineInfo.ok=true;
}catch(e){engineInfo.ok=false;engineInfo.error=String(e.message).slice(0,400);}
engineInfo.elapsedMs=Date.now()-start;write(label+'-native.json',engineInfo);console.log(label,info.state_revision,engineInfo.ok);db.close();
if(label.endsWith('source')||label.endsWith('cont')){const img=spawnSync('python3',['-B',path.join(B,'verify-room-images.py'),label,generated?'yes':'no'],{stdio:['ignore','inherit','inherit']});if(img.status!==0)throw new Error('room image verification failed');}
