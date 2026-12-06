import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createInterface} from 'node:readline';
import {DatabaseSync, backup} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
import {createPpoProgressWriter} from './support/starcraft-ppo-progress-writer.mjs';
import {loadPpoV31Inputs,openPpoV31Room} from './support/starcraft-ppo-v31-host-v1.mjs';

const self=fileURLToPath(import.meta.url), root=path.resolve(path.dirname(self),'..');
const base=path.join(root,'build/ppo-v31');
const args=Object.fromEntries(process.argv.slice(2).map(arg=>{
  const i=arg.indexOf('=');assert.ok(arg.startsWith('--') && i>2);return [arg.slice(2,i),arg.slice(i+1)];
}));
const parse=async file=>JSON.parse(await fs.readFile(file,'utf8'));
const save=(file,data)=>atomicWrite(file,JSON.stringify(data,null,2)+'\n');
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const neededFiles=id=>['authority.json','scope.json','runtime.json','roster-pair.json','behavior-checkpoint.json',id+'.seats.private.json'];
const free=async dir=>{const s=await fs.statfs(dir);return s.bavail*s.bsize;};

async function runNode(argv,onLine) {
  const proc=spawn(process.execPath,argv,{cwd:root,stdio:['ignore','pipe','inherit']});
  const lines=createInterface({input:proc.stdout});
  let handlerError;
  lines.on('line',line=>{try{onLine?.(line);}catch(e){handlerError??=e;}});
  await new Promise((resolve,reject)=>{
    proc.on('error',reject);
    proc.on('close',(code,signal)=>code===0?resolve():reject(Error('child exited '+(signal||code))));
  });
  if(handlerError)throw handlerError;
}

async function samplePrefix(directory,count) {
  const lines=(await fs.readFile(path.join(directory,'samples.ndjson'),'utf8')).split('\n');
  assert.ok(lines.length>count,'missing complete PPO sample');
  const prefix=lines.slice(0,count);
  prefix.forEach((line,i)=>assert.equal(JSON.parse(line).stateRevision,i));
  return prefix.length?prefix.join('\n')+'\n':'';
}

// Only the scratch backup is repacked. Its two authenticated JSON values and
// all original signed journal bytes remain independently readable by the engine.
async function compactFixture(source,out,id) {
  const scratch=path.join(out,'source-copy.sqlite'),packed=path.join(out,'template.sqlite');
  const original=new DatabaseSync(path.join(source,'room.sqlite'),{readOnly:true});
  try{await backup(original,scratch);}finally{original.close();}
  const db=new DatabaseSync(scratch);
  try {
    const config={key:Buffer.alloc(32,0x33),keyId:'t28-engineering-storage',trustLevel:'development_fixture'};
    const reader=createStarcraftTmgPrivatePayloadCodec(config);
    const writer=createStarcraftTmgPrivatePayloadCodec({...config,compressRoomSnapshots:true});
    const row=db.prepare('SELECT aggregate_cipher,initial_envelope_cipher FROM sc_rooms WHERE room_id=?').get(id);
    const pack=(cipher,field)=>{
      const aad='room:'+id+':'+field,plain=reader.decode(cipher,aad),encoded=writer.encode(plain,aad);
      assert.deepEqual(createStarcraftTmgPrivatePayloadCodec(config).decode(encoded,aad),plain);
      return encoded;
    };
    assert.equal(db.prepare('UPDATE sc_rooms SET aggregate_cipher=?,initial_envelope_cipher=? WHERE room_id=?')
      .run(pack(row.aggregate_cipher,'aggregate'),pack(row.initial_envelope_cipher,'initial-envelope'),id).changes,1);
    db.prepare('VACUUM INTO ?').run(packed);
  } finally{db.close();}
  return packed;
}

async function coldVerify(directory,out,id,loaded) {
  const policy=await parse(path.join(directory,'behavior-checkpoint.json'));
  const host=await openPpoV31Room({loaded:loaded??await loadPpoV31Inputs(root),directory,roomId:id,
    matchId:id+'-chance',readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
  try {
    const bundle=await host.native.store.loadReplayBundle(id);
    const journal=bundle.privateJournal.filter(x=>x.payload.type==='accepted_transition').map(x=>x.payload.payload.receipt);
    const result=host.native.engine.replay({initialEnvelope:bundle.initialEnvelope,journal});
    assert.equal(result.ok,true,result.reason);
    assert.equal(result.envelope.stateHash,bundle.currentAggregate.envelope.stateHash);
    assert.equal(result.envelope.journalHeadHash,bundle.currentAggregate.envelope.journalHeadHash);
    assert.equal(journal.length,bundle.currentAggregate.stateRevision);
    const text=await samplePrefix(directory,journal.length);
    assert.equal(text,await fs.readFile(path.join(directory,'samples.ndjson'),'utf8'));
    const rows=text.trimEnd().split('\n').map(JSON.parse);
    for(const [i,r] of journal.entries())assert.equal(r.preStateHash,rows[i].stateHash);
    const semantics=journal.map(({action,proposal,events,chanceReveal,preStateHash,postStateHash})=>
      ({action,proposal,events,chanceReveal,preStateHash,postStateHash}));
    await save(out,{revision:journal.length,hash:result.envelope.stateHash,journalHead:result.envelope.journalHeadHash,
      sampleDigest:digest(rows),semanticsDigest:digest(semantics),originalRulesReplay:true,trainingTruth:false});
  } finally{host.native.close();}
}

async function prepareLane({index,source,shared,packed,out,local,id,start,end,seed}) {
  const lane=path.join(out,'lane-'+index),work=path.join(local,'lane-'+index,id);
  const replica=path.join(lane,'replica'),measure=path.join(lane,'collector');
  await fs.mkdir(work,{recursive:true});await fs.mkdir(replica,{recursive:true});
  await fs.copyFile(packed,path.join(work,'room.sqlite'));
  for(const name of neededFiles(id))await fs.copyFile(path.join(shared??source,name),path.join(work,name),
    shared?fs.constants.COPYFILE_FICLONE:0);
  await fs.writeFile(path.join(work,'samples.ndjson'),await samplePrefix(source,start),{flag:'wx',mode:0o600});
  await save(path.join(work,'benchmark-input.public.json'),{episodeId:id,benchmarkDirectory:work,revision:start});
  return {index,id,start,end,seed,lane,work,replica,measure};
}

async function runLane({index,id,start,end,seed,lane,work,replica,measure},mirror) {
  const transfers=[],staging=path.join(path.dirname(work),'transfer.sqlite');
  let latest,retainedBytes=0,requested=start,firstSignalAt,lastSignalAt,metadataReady=false;
  async function transfer(revision) {
    const began=performance.now();
    const db=new DatabaseSync(path.join(work,'room.sqlite'),{readOnly:true});
    let head;
    try {
      db.exec('BEGIN');
      head=db.prepare('SELECT room_revision,state_revision FROM sc_rooms WHERE room_id=?').get(id);
      assert.ok(head.state_revision>=revision);
      if(latest?.roomRevision===head.room_revision && latest.confirmedThrough>=revision)return;
      await backup(db,staging);
    } finally{db.close();}
    // No external-disk operation holds a read transaction on the local live WAL.
    const stagedAt=performance.now();
    const samples=await samplePrefix(work,head.state_revision);
    const snapshot=await fs.mkdtemp(path.join(replica,'snapshot-'));
    if(!metadataReady){
      for(const name of neededFiles(id)){
        const file=path.join(replica,name);
        await fs.copyFile(path.join(work,name),file,fs.constants.COPYFILE_EXCL);
        const handle=await fs.open(file,'r+');try{await handle.sync();}finally{await handle.close();}
      }
      metadataReady=true;
    }
    const target=path.join(snapshot,'room.sqlite');
    await fs.copyFile(staging,target,fs.constants.COPYFILE_EXCL);
    const dest=await fs.open(target,'r+');try{await dest.sync();}finally{await dest.close();}
    const verify=new DatabaseSync(target,{readOnly:true});
    try {
      assert.equal(verify.prepare('PRAGMA quick_check').get().quick_check,'ok');
      assert.deepEqual(verify.prepare('SELECT room_revision,state_revision FROM sc_rooms WHERE room_id=?').get(id),head);
    } finally{verify.close();}
    await atomicWrite(path.join(snapshot,'samples.ndjson'),samples);
    latest={snapshot:path.basename(snapshot),metadataDirectory:".",roomRevision:head.room_revision,revision:head.state_revision,confirmedThrough:revision};
    await save(path.join(replica,'current.public.json'),latest);
    transfers.push({...latest,localSnapshotMs:Math.round(stagedAt-began),totalMs:Math.round(performance.now()-began),
      sqliteBytes:(await fs.stat(target)).size});
  }
  const writer=mirror?createPpoProgressWriter(transfer):null;
  const started=performance.now();
  try {
    await runNode(['scripts/run-starcraft-ppo-v31.mjs','--mode=benchmark','--maxSteps='+end,'--seed='+seed,
      '--compressRoomSnapshots=true','--resume='+work,'--out='+measure],line=>{
      let row;try{row=JSON.parse(line);}catch{return;}
      if(row.episodeId===id && Number.isInteger(row.revision)){
        assert.ok(row.revision>requested);requested=row.revision;lastSignalAt=Date.now();firstSignalAt??=lastSignalAt;
        writer?.publish(row.revision);console.log(JSON.stringify({lane:index,revision:row.revision}));
      }
    });
  } finally {await writer?.finish();}
  const result=await parse(path.join(measure,'benchmark.public.json'));
  assert.equal(result.decisions,end);
  if(mirror){assert.equal(latest.confirmedThrough,end);assert.equal(latest.revision,end);}
  for(const dir of [work,path.dirname(work)])for(const item of await fs.readdir(dir,{withFileTypes:true}))
    if(item.isFile())retainedBytes+=(await fs.stat(path.join(dir,item.name))).size;
  return {lane:index,result,localDir:work,localRetainedBytes:retainedBytes,transfers,
    timedStart:firstSignalAt-result.recentStepTimings[0].elapsedMs,lastSignalAt,replica,latest,
    throughCollectorAndSyncMs:Math.round(performance.now()-started),trainingTruth:false};
}

if(args.verifyBatch) {
  const jobs=await parse(args.verifyBatch),loaded=await loadPpoV31Inputs(root);
  for(const job of jobs)await coldVerify(job.snapshot,job.cold,job.id,loaded);
} else if(args.verify) {
  await coldVerify(path.resolve(args.verify),path.resolve(args.proof),args.room);
} else {
  const source=path.resolve(args.source),id=path.basename(source),mirror=args.storage!=='external';
  const seed=Number(args.seed),end=Number(args.through),lanes=Number(args.lanes||1);
  assert.ok(Number.isSafeInteger(seed) && [1,4].includes(lanes));
  assert.ok(source.startsWith(base+path.sep));
  const out=await fs.mkdtemp(path.join(base,mirror?'local-spool-':'direct-disk-'));
  const localRoot=mirror?path.resolve(args.localRoot):out;
  await fs.mkdir(localRoot,{recursive:true});
  if(mirror)assert.notEqual((await fs.stat(localRoot)).dev,(await fs.stat(base)).dev,'benchmark needs two distinct filesystems');
  const local=await fs.mkdtemp(path.join(localRoot,'pilot-'));
  console.log(JSON.stringify({out,local,lanes}));
  const packed=args.template?path.resolve(args.template):await compactFixture(source,out,id);
  const db=new DatabaseSync(packed,{readOnly:true});
  let start;try{start=db.prepare('SELECT state_revision FROM sc_rooms WHERE room_id=?').get(id).state_revision;}finally{db.close();}
  assert.ok(end>start && end<=start+4,'pilot covers at most four signed steps');
  const initialFree=await free(local),packedSize=(await fs.stat(packed)).size;
  let inputsSize=0;for(const name of neededFiles(id))inputsSize+=(await fs.stat(path.join(source,name))).size;
  // Pilot-specific allowance for local backup, hot DB and WAL. Measure retained bytes below.
  const estimate=lanes*(inputsSize+6*packedSize+4*1024*1024);
  assert.ok(initialFree>estimate+128*1024*1024,'insufficient free space for this bounded benchmark');
  // APFS can clone this shared prefix on the internal volume. Each room owns
  // its own files even if a subsequent checkpoint or credential is replaced.
  let shared;
  if(lanes>1 && mirror){
    shared=path.join(local,'frozen-inputs');await fs.mkdir(shared);
    for(const name of neededFiles(id))await fs.copyFile(path.join(source,name),path.join(shared,name));
  }
  const prepared=await Promise.all(Array.from({length:lanes},(_,i)=>prepareLane({index:i+1,source,shared,packed,out,local,id,start,end,seed})));
  const outcomes=await Promise.allSettled(prepared.map(p=>runLane(p,mirror)));
  const failed=outcomes.find(o=>o.status==='rejected');if(failed)throw failed.reason;
  const reports=outcomes.map(o=>o.value);
  const wallMs=Math.max(...reports.map(x=>x.lastSignalAt))-Math.min(...reports.map(x=>x.timedStart));
  const commonOverlapMs=Math.max(0,Math.min(...reports.map(x=>x.lastSignalAt))-Math.max(...reports.map(x=>x.timedStart)));
  const jobs=[];
  for(const r of reports){
    const snapshot=mirror?path.join(r.replica,r.latest.snapshot):r.localDir;
    if(mirror)for(const name of neededFiles(id))await fs.copyFile(path.join(r.replica,name),path.join(snapshot,name));
    const cold=path.join(path.dirname(r.replica),'cold.public.json');
    jobs.push({snapshot,cold,id});
  }
  const jobFile=path.join(out,'cold-input.public.json');await save(jobFile,jobs);
  await runNode([self,'--verifyBatch='+jobFile]);
  for(const [i,r] of reports.entries()){
    r.proof=await parse(jobs[i].cold);assert.equal(r.proof.hash,r.result.finalStateHash);
    await save(path.join(path.dirname(r.replica),'report.public.json'),r);
  }
  if(args.reference){
    const ref=path.resolve(args.reference);
    const expectedRows=(await samplePrefix(ref,end)).trimEnd().split('\n').map(JSON.parse);
    const reference=await parse(path.join(ref,'replay.public.json'));
    const expectedSemantics=reference.journal.slice(0,end).map(({action,proposal,events,chanceReveal,preStateHash,postStateHash})=>
      ({action,proposal,events,chanceReveal,preStateHash,postStateHash}));
    for(const lane of reports){assert.equal(lane.proof.sampleDigest,digest(expectedRows));assert.equal(lane.proof.semanticsDigest,digest(expectedSemantics));}
  }
  await save(path.join(out,'report.public.json'),{id,start,end,seed,lanes,mirror,packed,initialFree,finalFree:await free(local),
    identicalReference:Boolean(args.reference),wallMs,commonOverlapMs,signedStepsPerMinute:lanes*(end-start)*60000/wallMs,reports,trainingTruth:false});
  console.log(JSON.stringify({out,lanes,complete:true}));
}
