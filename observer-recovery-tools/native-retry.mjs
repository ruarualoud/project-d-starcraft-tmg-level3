import fs from 'node:fs';import path from 'node:path';import {createPublicKey,createHash,verify} from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';import {DatabaseSync} from 'node:sqlite';import{execFileSync}from'node:child_process';import assert from 'node:assert/strict';
const B=path.dirname(fileURLToPath(import.meta.url)), I=process.cwd()+'/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration',load=s=>import(pathToFileURL(I+'/'+s)),read=p=>JSON.parse(fs.readFileSync(p)),[label,rel,attempt]=process.argv.slice(2),d=B+'/restored-wave1/'+rel;
const pathOut=B+'/'+label+'-native-'+attempt+'.json';if(fs.existsSync(pathOut))process.exit(0);
if(attempt==='v3'&&fs.existsSync(B+'/bounded-replay-planned.json'))process.exit(0);
const feed=process.argv.includes('--feed')?JSON.parse(fs.readFileSync(0,'utf8')):null;
const report={label,attempt,candidates:[],checks:[],ok:false};
const {hashStarcraftTmgContract:h,canonicalStarcraftTmgJson:canon}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const {createStarcraftTmgPrivatePayloadCodec}=await load('packages/room-store/room-store-v1.mjs');
const [key,pem]=JSON.parse(execFileSync('jq',['-c','[.storeEncryptionKeyBase64,.refereePublicKeyPem]',d+'/runner-private.json']));
let db;
if(feed){
 db={close(){},prepare(sql){if(sql.includes('initial_envelope_cipher'))return {get:()=>feed.i};if(sql.includes('sc_checkpoints'))return {get:(id,n)=>feed.cp[(sql.includes('<=')?'<=':'<')+n]};if(sql.includes('sc_private_journal'))return {iterate:(id,min)=>feed.priv.filter(v=>v.sequence>min)};throw Error('unexpected query');}};
}else{
const dbCopy=B+'/db-work/'+label+'-native';if(!fs.existsSync(dbCopy))fs.mkdirSync(dbCopy,{mode:0o700,recursive:true});for(const name of ['room.sqlite','room.sqlite-wal','room.sqlite-shm'])if(fs.existsSync(d+'/'+name)&&!fs.existsSync(dbCopy+'/'+name))fs.copyFileSync(d+'/'+name,dbCopy+'/'+name,fs.constants.COPYFILE_FICLONE_FORCE|fs.constants.COPYFILE_EXCL);
db=new DatabaseSync(dbCopy+'/room.sqlite',{readOnly:true});db.exec('pragma query_only=on');
}
try{
const {room_id:id,state_revision:n,initial_envelope_cipher:c,aggregate_cipher:ac}=db.prepare('select room_id,state_revision,initial_envelope_cipher,aggregate_cipher from sc_rooms').get();
const codec=createStarcraftTmgPrivatePayloadCodec({key,keyId:JSON.parse(c).keyId,cacheAggregatePayloads:false});
const env=codec.decode(c,'room:'+id+':initial-envelope'), binding=env.matchBinding,pub=createPublicKey(pem);
const chain=read(B+'/'+label+'-chain.json');assert.equal(chain.bindingHash,binding.bindingHash);assert.equal(chain.ed25519Reverified,true);
if(ac){const agg=codec.decode(ac,'room:'+id+':aggregate');assert.equal(agg.envelope.stateHash,h(agg.envelope.state));assert.equal(agg.envelope.stateHash,chain.stateHash);assert.equal(agg.envelope.journalHeadHash,chain.heads.at(-1).journalHash);report.aggregateStateHash=chain.stateHash;}
const {loadOfficialDevelopmentTrancheSourceLockFixtureV1:f,resolveOfficialDevelopmentTrancheFixtureRootV1:r}=await load('scripts/support/official-development-tranche-source-lock-fixture-v1.mjs');
const targets=label==='daelaam-source'?[149,n]:[n];report.signedCheckpoints=[];
for(const g of targets){const row=db.prepare('select state_revision k,checkpoint_cipher c from sc_checkpoints where room_id=? and state_revision<=? order by state_revision desc limit 1').get(id,g);if(!row)continue;const ck=codec.decode(row.c,'room:'+id+':checkpoint:'+row.k),{checkpointHash,refereeSignature:s,...core}=ck;assert.equal(h(core.state),chain.heads[row.k].stateHash);assert.equal(core.journalHeadHash,chain.heads[row.k].journalHash);assert.equal(h(core),s.contentHash);assert.equal(h({checkpoint:core,refereeSignature:s}),checkpointHash);assert(verify(null,Buffer.from(canon({schemaVersion:'starcraft_tmg_referee_signature_payload_v1',purpose:'checkpoint',keyId:s.keyId,canonicalization:s.canonicalization,hashAlgorithm:s.hashAlgorithm,contentHash:s.contentHash})),pub,Buffer.from(s.signature,'base64url')));report.signedCheckpoints.push({n:row.k,atOrBefore:g,stateHash:ck.stateHash});}
const {dataset,snapshot}=feed?(await load('packages/source-data/official-development-tranche-source-lock-v1.mjs')).verifyOfficialDevelopmentTrancheSourceLockV1({lock:feed.lock,sourceBytes:Object.fromEntries(Object.entries(feed.members).map(([k,x])=>[k,Buffer.from(x,'base64')]))}):await f({root:await r({root:I})});
const {createOfficialCurrentProductMatchRuntimeV1:liveBase}=await load('packages/product-composition/official-current-product-match-runtime-v1.mjs'),{createOfficialCurrentProductMatchRuntimeV6:liveSix}=await load('packages/product-composition/official-current-product-match-runtime-v6.mjs');
const archived=await load('packages/product-composition/archived/standard-room-aa4e3ac.mjs');const snap=feed?.pregame||read(d+'/decision-pregame-snapshot.json');
const {createOfficialStandardRoomInitialStateAuthorityV1:factory}=await load('packages/product-composition/official-standard-room-factory-v1.mjs');
let setup;const seeds=[['initial',()=>env.state],['official-setup',()=>(setup??=factory({dataset,snapshot,roomId:id,serverSeatPlan:['player1','player2'].map((seatKey,i)=>({label:['human','bot'][i],seatKey,roleMode:'supervisor',principalType:'human'})),mapConfiguration:snap.mapConfiguration,recipes:{...snap.referenceArmyRecipes,player1:snap.recipe}})).state]];
const preBase=(await import(pathToFileURL(B+'/preserved-pre-base.mjs'))).createOfficialCurrentProductMatchRuntimeV1;
if(label.endsWith('-cont')){
 const sibling=label.startsWith('daelaam')?'restart-20261110-daelaam-r1-v4':'restart-20261110-daybreak-r1-v4';const sd=B+'/restored-wave1/build/ticket-23-slice-248-standard-2000-aa-live-v1/'+sibling;
 const row=feed?.source??(()=>{const sq=new DatabaseSync(sd+'/room.sqlite',{readOnly:true});try{return sq.prepare('select room_id,initial_envelope_cipher from sc_rooms').get();}finally{sq.close();}})();
 const sk=JSON.parse(execFileSync('jq',['-c','.storeEncryptionKeyBase64',sd+'/runner-private.json']));
 seeds.unshift(['signed-source-initial',()=>createStarcraftTmgPrivatePayloadCodec({key:sk,keyId:JSON.parse(row.initial_envelope_cipher).keyId}).decode(row.initial_envelope_cipher,'room:'+row.room_id+':initial-envelope').state]);
}
const options=label.endsWith('-source')?[['preserved-pre',preBase,liveSix],['integration',liveBase,liveSix],['archive-nov09',archived.createBase,archived.createSingleton]]:[['integration',liveBase,liveSix],['preserved-pre',preBase,liveSix],['archive-nov09',archived.createBase,archived.createSingleton]];
for (const fname of ['wave1-pre-shade.mjs','wave1-post-shade.mjs'])if(fs.existsSync(B+'/'+fname)){const m=await import(pathToFileURL(B+'/'+fname));options.push([fname,m.createBase,m.createSingleton]);}
let rt;report.expectedRuntimeHash=binding.rulesRuntimeBinding.runtimeHash;
for (const [tag,base,six] of options){for(const [s,get] of seeds){try{const v=six({legacyRuntime:base({dataset,state:structuredClone(get())})});report.candidates.push({tag,seed:s,hash:v.descriptor.runtimeHash});if(v.descriptor.runtimeHash===report.expectedRuntimeHash){rt=v;report.matched={tag,seed:s};break;}}catch(e){report.candidates.push({tag,seed:s,error:String(e.message).slice(0,150)});}}if(rt)break;}
if(!rt)throw Error('No candidate has the frozen runtime hash');
const fingerprint=createHash('sha256').update(pub.export({type:'spki',format:'der'})).digest('hex');assert.equal(fingerprint,binding.refereePublicKeyFingerprint);
const auth={descriptor:{keyId:binding.refereeKeyId,publicKeyFingerprint:fingerprint,productionReady:false},verify:(v,s,purpose)=>!!s&&h(v)===s.contentHash&&purpose===s.purpose&&s.keyId===binding.refereeKeyId&&verify(null,Buffer.from(canon({schemaVersion:'starcraft_tmg_referee_signature_payload_v1',purpose,keyId:s.keyId,canonicalization:s.canonicalization,hashAlgorithm:s.hashAlgorithm,contentHash:s.contentHash})),pub,Buffer.from(s.signature,'base64url'))};
const {createStarcraftTmgAuthoritativeEngine:engine}=await load('packages/authoritative-engine/transition-v1.mjs');const eng=engine({rulesRuntime:rt,refereeCrypto:auth});
seeds.find(x=>x[0]==='official-setup')[1]();const {registerResumedMatchDependencies:register}=await load('scripts/support/ticket20-human-agent-demo-fixture-v1.mjs');register(eng,binding,{dependencies:{...setup.dependencies,dataSnapshot:{content:env.state.officialGameplayDataBundle}}},rt);
for(const goal of targets){
 const p=db.prepare('select state_revision k,checkpoint_cipher c from sc_checkpoints where room_id=? and state_revision<? order by state_revision desc limit 1').get(id,goal);
 const ck=p?codec.decode(p.c,'room:'+id+':checkpoint:'+p.k):null;const k=p?.k||0;const journal=[];
 if(ck){assert.equal(ck.stateHash,h(ck.state));assert.equal(ck.stateHash,chain.heads[k].stateHash);}
 for(const row of db.prepare('select sequence,payload_cipher from sc_private_journal where room_id=? and sequence>? order by sequence').iterate(id,ck?.privateJournalSequence||0)){
 const e=codec.decode(row.payload_cipher,'room:'+id+':private:'+row.sequence);if(e.type==='accepted_transition'&&e.payload.receipt.postStateRevision>k&&e.payload.receipt.postStateRevision<=goal)journal.push(e.payload.receipt);
 }
 assert.equal(journal.length,goal-k);assert(journal.length>0);
 const x=eng.replay({initialEnvelope:env,...(ck?{checkpoint:ck}:{}),journal});report.checks.push({from:k,to:goal,count:journal.length,ok:x.ok&&x.envelope.stateHash===chain.heads[goal].stateHash&&x.envelope.journalHeadHash===chain.heads[goal].journalHash,reason:x.reason||x.code||null,details:x.details&&{mismatches:x.details.mismatches,index:x.details.index,revision:x.details.stateRevision}});}
report.ok=report.checks.length===targets.length&&report.checks.every(x=>x.ok);
}catch(e){report.error=String(e.message).slice(0,350);}finally{db.close();}
fs.writeFileSync(pathOut,JSON.stringify(report,null,1),{flag:'wx',mode:0o600});console.log(label,attempt,report.ok,report.error||'');
