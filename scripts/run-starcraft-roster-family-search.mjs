import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {createPolicy,verifyPolicy} from '../packages/ppo/actor-critic-v1.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {setTimeout as delay} from 'node:timers/promises';
import {atomicWrite} from './lib/development-context.mjs';
import {currentRosterJobRoom,rosterCollectorIsRunning,runRosterJobs,startCompletedCollectionMirror,withRosterCollectorLease} from './support/starcraft-roster-campaign-scheduler.mjs';
import {createWave4PvpFullBudgetStandardRosters} from './compile-wave4-pvp-data-candidate.mjs';
import {STANDARD_SCENARIO,CLOSED_STANDARD_SCENARIO,loadPpoV31Inputs} from './support/starcraft-ppo-v31-host-v1.mjs';
import {hasCompletePpoSeatVisibility} from './support/starcraft-ppo-seat-visibility-audit.mjs';
import {OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_VERSION} from '../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {FAMILY_SEARCH,auditedCandidate,localRosterCandidates,makeRosterPair,rosterId,rosterSimilarity,
  selectFamilyRepresentatives} from '../packages/roster-strategist/roster-family-search-v1.mjs';
import {searchRosterExactBudgetRepairsV1} from '../packages/roster-strategist/roster-exact-budget-repair-search-v1.mjs';
import {nativeTerminalReward} from '../packages/ppo/training-data-v1.mjs';
import {PLAYER_ENCODER} from '../packages/ppo/player-knowledge-v2.mjs';
import {MOVEMENT_CANDIDATES} from '../packages/ppo/movement-relations-v1.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {values:options}=parseArgs({options:{mode:{type:'string',default:'prepare'},source:{type:'string'},drafts:{type:'string'},
  locked:{type:'string'},out:{type:'string',default:'build/ppo-v31/roster-families-01'},seeds:{type:'string',default:'2101,2102'},
  workers:{type:'string',default:'1'},compressRoomSnapshots:{type:'boolean',default:false},mirrorState:{type:'string'},
  expectedSpatialVersion:{type:'string'},
  keepRoom:{type:'string',multiple:true,default:[]},
  mirrorDestination:{type:'string'},holdout:{type:'string',default:'8801,8802,8803,8804,8805,8806,8807,8808'}}});
assert.equal(Boolean(options.mirrorState),Boolean(options.mirrorDestination));
const out=path.resolve(root,options.out);
assert.ok(out.startsWith(path.join(root,'build/ppo-v31')+'/'));
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const write=(p,v)=>atomicWrite(p,JSON.stringify(v,null,2)+'\n');
async function optional(file){try{return await read(file);}catch(error){if(error.code==='ENOENT')return null;throw error;}}
function seeds(raw){
  const values=raw.split(',').map(Number);
  assert.ok(values.length&&values.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=4294967295));
  assert.equal(new Set(values).size,values.length);return values;
}
const manifestFile=path.join(out,'campaign.json');
const jobsDir=path.join(out,'pairs');
const spatialLockFile=path.join(out,'spatial-runtime-lock.public.json');
let spatialVersion;
async function checkSpatialRuntime() {
  const saved=await optional(spatialLockFile);
  if(saved)assert.equal(saved.schema,'starcraft_roster_spatial_runtime_lock_v1');
  const expected=options.expectedSpatialVersion??saved?.version??OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_VERSION;
  assert.equal(OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_VERSION,expected,'campaign spatial runtime changed');
  if(saved||options.expectedSpatialVersion||options.mode==='prepare')
    await freezeFile(spatialLockFile,{schema:'starcraft_roster_spatial_runtime_lock_v1',version:expected});
  return expected;
}
async function builderInputs(){
  const {inputs}=await loadPpoV31Inputs(root);
  return {builder:createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:inputs.artifacts.armyBuilder,
    releaseContext:inputs.context}),release:{manifestHash:inputs.context.manifest.manifestHash,datasetHash:inputs.dataset.datasetHash}};
}
async function freezeFile(file,body){
  const previous=await optional(file);
  if(previous){assert.deepEqual(previous,body,'frozen campaign input changed: '+file);return;}
  await fs.writeFile(file,JSON.stringify(body,null,2)+'\n',{flag:'wx'});
}
async function jobsFor(campaign,group,mode,subjectIds,stage,batch,entries){
  const other=campaign.groups.find(row=>row.faction!==group.faction);
  const opponents=mode==='locked'?[other.locked]:other.representatives;
  const scene=mode==='locked'?STANDARD_SCENARIO:CLOSED_STANDARD_SCENARIO;
  const jobs=[];
  for(const subject of subjectIds)for(const opponent of opponents)for(const seed of batch){
    for(const seat of ['player1','player2']){
      const ordered=[entries[subject].input,entries[opponent].input];
      if(seat==='player2')ordered.reverse();
      const pair=makeRosterPair(ordered,campaign.release,scene);
      await freezeFile(path.join(jobsDir,pair.pairHash+'.json'),pair);
      const job={stage,mode,subject,opponent,seed,seat,pairHash:pair.pairHash};
      jobs.push({...job,id:hash(job)});
    }
  }
  return jobs;
}
async function prepare(){
  assert.ok(Boolean(options.source)!==Boolean(options.drafts),'choose --source or --drafts');
  const {builder,release}=await builderInputs();
  const source=options.source?await read(options.source):{
    mode:'native_exact_budget',rows:(await read(options.drafts)).map(input=>({
      seat:input.sideKey,result:searchRosterExactBudgetRepairsV1({armyBuilderPort:builder,sourceCandidateInput:input,
        maximumMatches:4,maximumBuilderEvaluations:24,maximumAddedUnits:6})}))};
  if(options.drafts){
    await fs.mkdir(out,{recursive:true});
    await freezeFile(path.join(out,'exact-budget-options.json'),source);
  }
  const entries={},groups=[];
  const searchSeeds=seeds(options.seeds),holdoutSeeds=seeds(options.holdout);
  assert.ok(holdoutSeeds.every(seed=>!searchSeeds.includes(seed)));
  const baselines=options.locked?await read(options.locked):createWave4PvpFullBudgetStandardRosters();
  assert.ok(Array.isArray(baselines)&&baselines.length===2);
  assert.equal(new Set(baselines.map(r=>r.factionRecordKey)).size,2);
  for(const fixed of baselines){
    const faction=fixed.factionRecordKey;
    const original=source.rows.flatMap(row=>row.result.matches).filter(m=>m.candidateInput.factionRecordKey===faction);
    assert.ok(original.length);
    const inputs=[fixed,...original.map(m=>m.candidateInput)],ids=[];
    for(const input of inputs){
      const row=auditedCandidate(builder,input);
      assert.ok(row,'selected source is not an exact legal roster in this release');
      entries[row.id]??=row;ids.push(row.id);
    }
    const representatives=selectFamilyRepresentatives(inputs);
    const similarity=representatives.map(id=>representatives.map(other=>rosterSimilarity(entries[id].input,entries[other].input)));
    groups.push({faction,locked:rosterId(fixed),ids:[...new Set(ids)],representatives,similarity});
  }
  const campaign={schema:'starcraft_roster_search_v1',settings:FAMILY_SEARCH,sourceHash:hash(source),release,groups,
    entries,searchSeeds,holdoutSeeds,actor:{encoderVersion:PLAYER_ENCODER,candidateVersion:MOVEMENT_CANDIDATES,initializationSeed:17},
    fitScope:'engineering_standard_hold_position',trainingTruth:false};
  await fs.mkdir(jobsDir,{recursive:true});
  await freezeFile(manifestFile,campaign);
  await checkSpatialRuntime();
  const jobs=[];
  for(const group of groups)for(const mode of ['locked','faction_pool'])
    jobs.push(...await jobsFor(campaign,group,mode,group.representatives,'explore',searchSeeds,entries));
  await freezeFile(path.join(out,'explore.json'),jobs);
  console.log(JSON.stringify({out,candidates:Object.keys(entries).length,groups:groups.map(g=>({faction:g.faction,
    representatives:g.representatives.length,similarity:g.similarity})),jobs:jobs.length}));
}


function jobDir(job){return path.join(out,'games',job.id);}
async function gameScore(campaign,job){
  const dir=jobDir(job),collection=await optional(path.join(dir,'collection.public.json'));
  if(!collection)return null;
  const verification=await optional(path.join(dir,'verification.public.json'));
  if(!verification)return null;
  assert.equal(verification.sourceCollectionHash,hash(collection));
  assert.equal(collection.results.length,1);assert.equal(verification.results.length,1);
  const [item]=collection.results,[cold]=verification.results;
  assert.equal(path.dirname(item.directory),dir);
  assert.equal(cold.rolloutHash,item.rolloutHash);
  assert.equal(cold.episodeId,item.episodeId);
  assert.equal(cold.finalStateHash,item.finalStateHash);
  if(!item.terminated||item.truncated||!cold.terminal||!cold.coldProcessReplay||!cold.actorReencodingMatches
    ||!cold.admission.technicalEligibilityChecksPassed||cold.fullMatch.reasons.some(reason=>reason!=='full_match_not_admitted'))return null;
  if(await optional(path.join(item.directory,'failure.public.json')))return null;
  if(!hasCompletePpoSeatVisibility(cold,job.mode==='locked'?'open':'closed'))return null;
  assert.deepEqual(cold.fullMatch.minerals,{player1:2000,player2:2000});
  const policy=await read(path.join(dir,'behavior-checkpoint.json'));
  verifyPolicy(policy);assert.equal(policy.policyId,collection.policyId);assert.equal(verification.policyId,policy.policyId);
  assert.equal(policy.freeze.rosterPairHash,job.pairHash);
  assert.equal(policy.freeze.spatialRuntimeVersion,spatialVersion??OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_VERSION);
  assert.equal(policy.encoderVersion,campaign.actor.encoderVersion);
  assert.equal(policy.freeze.candidateVersion,campaign.actor.candidateVersion);
  assert.equal(policy.freeze.candidateManifestHash,campaign.release.manifestHash);
  assert.equal(policy.freeze.datasetHash,campaign.release.datasetHash);
  const reference=createPolicy({globalSize:policy.critic.input,candidateSize:policy.actor.input-policy.critic.input,
    freeze:policy.freeze,encoderVersion:policy.encoderVersion,seed:campaign.actor.initializationSeed});
  assert.equal(reference.policyId,policy.policyId,'操盘权重发生变化');
  assert.equal(cold.rosterEvaluation.pairHash,job.pairHash);
  assert.equal(cold.rosterEvaluation.seed,job.seed);
  const draws=cold.rosterEvaluation.seedDrawsBySeat;
  assert.ok(draws && ['player1','player2'].every(seat=>Number.isSafeInteger(draws[seat])&&draws[seat]>=0));
  assert.equal(draws.player1+draws.player2,item.acceptedJournal);
  assert.equal(item.acceptedJournal,cold.checks.actions);
  const value=cold.rosterEvaluation.scoresBySeat[job.seat];
  assert.ok([-1,0,1].includes(value));
  assert.equal(value,nativeTerminalReward({...item.terminal,terminal:true},job.seat));
  return value;
}
function rank(ids,jobs,scores){
  return ids.map(id=>{
    const own=jobs.filter(job=>job.subject===id);
    const outcomes=own.map(job=>scores.get(job.id));
    const wins=outcomes.filter(x=>x===1).length,draws=outcomes.filter(x=>x===0).length;
    return {id,games:own.length,wins,draws,losses:own.length-wins-draws,
      winRate:wins/own.length,points:(wins+draws*0.5)/own.length};
  }).sort((a,b)=>b.winRate-a.winRate||b.points-a.points||a.id.localeCompare(b.id));
}
function comparePaired(jobs,scores,parent,child){
  // Average over seats AND opponents for each seed before counting independent blocks.
  const deltas=[];
  for(const seed of new Set(jobs.map(j=>j.seed))){
    const at=id=>jobs.filter(j=>j.seed===seed&&j.subject===id).sort((a,b)=>a.opponent.localeCompare(b.opponent)||a.seat.localeCompare(b.seat));
    const a=at(parent),b=at(child);
    assert.ok(a.length && a.length===b.length);
    let wins=0,points=0;
    for(const [i,j] of a.entries()){
      assert.equal(j.opponent,b[i].opponent);assert.equal(j.seat,b[i].seat);
      const previous=scores.get(j.id),next=scores.get(b[i].id);
      wins+=Number(next===1)-Number(previous===1);
      points+=(next-previous)/2;
    }
    deltas.push({seed,winRate:wins/a.length,points:points/a.length});
  }
  const positive=deltas.filter(d=>d.winRate>0).length,negative=deltas.filter(d=>d.winRate<0).length;
  const n=positive+negative;
  // Exact one-sided paired sign test, ties excluded.
  let term=2**(-n),p=0;
  for(let k=0;k<=n;k++){if(k>=positive)p+=term;term*=((n-k)/(k+1));}
  return {deltas,winRateGain:deltas.reduce((s,r)=>s+r.winRate,0)/deltas.length,
    pointReward:deltas.reduce((s,r)=>s+r.points,0)/deltas.length,oneSidedSignP:p};
}
async function advance(){
  const campaign=await read(manifestFile),explore=await read(path.join(out,'explore.json'));
  const status=[],pending=[];let currentBuilder;
  for(const group of campaign.groups)for(const mode of ['locked','faction_pool']){
    const entries={...campaign.entries},stageFile=stage=>path.join(out,stage+'-'+mode+'-'+group.locked+'.json');
    let jobs=explore.filter(j=>j.mode===mode&&group.representatives.includes(j.subject)),parent,finalist;
    for(const stage of ['explore','local','holdout']){
      const scores=new Map();
      for(const job of jobs){const result=await gameScore(campaign,job);if(result!==null)scores.set(job.id,result);}
      if(scores.size<jobs.length){
        pending.push(...jobs.filter(j=>!scores.has(j.id)));
        status.push({faction:group.faction,mode,stage,verified:scores.size,scheduled:jobs.length});break;
      }
      const ids=[...new Set(jobs.map(j=>j.subject))],standings=rank(ids,jobs,scores);
      if(stage==='holdout'){
        const paired=comparePaired(jobs,scores,parent,finalist);
        const promoted=paired.winRateGain>0&&paired.pointReward>0&&paired.oneSidedSignP<=0.05;
        status.push({faction:group.faction,mode,stage,standings,parent,finalist,paired,promoted,
          selected:promoted?finalist:parent,scope:campaign.fitScope});break;
      }
      if(stage==='explore'){
        parent=standings[0].id;
        const previous=await optional(stageFile('local-candidates'));
        if(previous){
          assert.equal(previous.parent,parent);assert.deepEqual(previous.standings,standings);
          for(const row of previous.children)entries[row.id]=row;
          jobs=await jobsFor(campaign,group,mode,[parent,...previous.children.map(row=>row.id)],'local',campaign.searchSeeds,entries);
          await freezeFile(stageFile('local'),jobs);
          continue;
        }
        currentBuilder??=await builderInputs();
        assert.deepEqual(currentBuilder.release,campaign.release);
        const menu=currentBuilder.builder.enumerateArmyBuildingChoices({factionRecordKey:group.faction,scaleId:'Standard',
          mineralBudget:2000,maximumCandidatesPerFamily:128});
        const variants=localRosterCandidates(entries[parent],menu,currentBuilder.builder);
        for(const id of group.ids)if(id!==parent && rosterSimilarity(entries[parent].input,entries[id].input)>=FAMILY_SEARCH.minimumWithin)
          variants.push(entries[id]);
        const children=[...new Map(variants.map(row=>[row.id,row])).values()];
        if(!children.length){status.push({faction:group.faction,mode,stage,standings,parent,noLegalNeighbour:true});break;}
        for(const row of children)entries[row.id]=row;
        await freezeFile(stageFile('local-candidates'),{parent,children,standings});
        jobs=await jobsFor(campaign,group,mode,[parent,...children.map(row=>row.id)],'local',campaign.searchSeeds,entries);
        await freezeFile(stageFile('local'),jobs);
      } else {
        const alternatives=standings.filter(row=>row.id!==parent).map(row=>({...row,...comparePaired(jobs,scores,parent,row.id)}));
        const best=alternatives.find(row=>row.winRateGain>0&&row.pointReward>0);
        if(!best){status.push({faction:group.faction,mode,stage,parent,standings,alternatives,selected:parent});break;}
        finalist=best.id;
        await freezeFile(stageFile('finalist'),{parent,finalist,standings,alternatives});
        jobs=await jobsFor(campaign,group,mode,[parent,finalist],'holdout',campaign.holdoutSeeds,entries);
        await freezeFile(stageFile('holdout'),jobs);
      }
    }
  }
  await write(path.join(out,'status.public.json'),{status,pending:pending.length,trainingTruth:false});
  return {status,pending};
}

function runNode(script,args){
  return new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,[path.join(root,'scripts',script),...args],{cwd:root,stdio:'inherit'});
    child.on('error',reject);child.on('exit',(code,signal)=>code===0?resolve():reject(Error(script+' exited '+(signal??code))));
  });
}
async function playNext(job){
  const directory=jobDir(job);await fs.mkdir(directory,{recursive:true});
  if(job.alreadyCollecting) {
    console.log(JSON.stringify({job:job.id,mode:job.mode,joiningCollector:true}));
    await withRosterCollectorLease(directory,()=>{});
  }
  const collection=path.join(directory,'collection.public.json');
  if(!await optional(collection)){
    const resume=await currentRosterJobRoom(directory);
    if(resume)assert.equal(await optional(path.join(resume,'failure.public.json')),null,'failed Room requires diagnosis');
    await runNode('run-starcraft-ppo-v31.mjs',['--mode=collect','--maxSteps=4096','--seed='+job.seed,'--out='+directory,
      '--expectedSpatialVersion='+spatialVersion,
      '--candidateVersion='+MOVEMENT_CANDIDATES,'--rosterPair='+path.join(jobsDir,job.pairHash+'.json'),
      ...(options.mirrorState?['--mirrorState='+path.resolve(options.mirrorState),'--mirrorDestination='+path.resolve(options.mirrorDestination)]:[]),
      ...(options.compressRoomSnapshots?['--compressRoomSnapshots=true']:[]),
      ...(resume?['--resume='+resume]:[])]);
  }
  const previous=await optional(path.join(directory,'verification.public.json'));
  if(!hasCompletePpoSeatVisibility(previous?.results?.[0],job.mode==='locked'?'open':'closed')) {
    const verify=()=>runNode('verify-starcraft-ppo-collection-v1.mjs',[collection]);
    if(options.mirrorState) {
      const lease=path.resolve(options.mirrorState,'campaign-verification');
      await fs.mkdir(lease,{recursive:true});
      await withRosterCollectorLease(lease,verify);
    } else await verify();
  }
  const campaign=await read(manifestFile);
  assert.notEqual(await gameScore(campaign,job),null,'incomplete or ineligible game; see original Room and verification');
}
if(options.mode==='prepare')await prepare();
else if(options.mode==='advance'){
  spatialVersion=await checkSpatialRuntime();
  console.log(JSON.stringify((await advance()).status));
}
else if(options.mode==='run'){
  // One campaign driver owns the sequence; no simultaneous duplicate rooms.
  const legacyLock=path.join(out,'run.lock');
  const oldOwner=await fs.readFile(legacyLock,'utf8').catch(error=>{
    if(error.code==='ENOENT')return null;
    throw error;
  });
  if(oldOwner!==null){
    assert.match(oldOwner,/^[1-9][0-9]*$/);
    try{process.kill(Number(oldOwner),0);throw Error('campaign already running: '+oldOwner);}
    catch(error){if(error.code!=='ESRCH')throw error;}
  }
  const lock=new DatabaseSync(path.join(out,'campaign-driver.sqlite'));
  try{
    lock.exec('BEGIN IMMEDIATE');
    spatialVersion=await checkSpatialRuntime();
    if(options.mirrorState){
      await startCompletedCollectionMirror({games:path.join(out,'games'),state:path.resolve(options.mirrorState),
        archives:path.resolve(options.mirrorDestination)}).catch(error=>console.error('Completed collection backup pending:',error.message));
    }
    // A diagnosed Room has its own immutable failure record. Other frozen
    // matches can keep playing while its repair is verified.
    const quarantined=new Map();
    const resumeFirst=new Set();
    const keepRooms=new Set(options.keepRoom);
    let firstRefresh=true;
    async function refreshRunnable(){
      const state=await advance(),pending=[];
      for(const job of state.pending){
        const failed=quarantined.get(job.id);
        if(failed && await currentRosterJobRoom(jobDir(job))===failed){
          if(await optional(path.join(failed,'failure.public.json')))continue;
          resumeFirst.add(job.id);
        }
        quarantined.delete(job.id);
        if(firstRefresh){
          const directory=jobDir(job);
          if(await rosterCollectorIsRunning(directory)) {
            pending.push({...job,alreadyCollecting:true});continue;
          }
          const room=await currentRosterJobRoom(directory).catch(e=>{if(e.code==='ENOENT' && e.path===directory)return null;throw e;});
          if(room){
            const failure=await optional(path.join(room,'failure.public.json'));
            if(failure?.infrastructureFailure===true && !keepRooms.has(path.basename(room))){
              quarantined.set(job.id,room);continue;
            }
            resumeFirst.add(job.id);
          }
        }
        pending.push(resumeFirst.has(job.id)?{...job,resumeFirst:true}:job);
      }
      if(firstRefresh)assert.ok(pending.filter(job=>job.alreadyCollecting).length<=Number(options.workers),
        'existing collectors exceed the configured worker count');
      firstRefresh=false;
      return {...state,pending};
    }
    async function playOrQuarantine(job){
      resumeFirst.delete(job.id);
      for(;;){
        try{return await playNext(job);}catch(error){
          const directory=jobDir(job),room=await currentRosterJobRoom(directory);
          const failureFile=room && path.join(room,'failure.public.json');
          const failure=failureFile && await optional(failureFile);
          if(failure?.infrastructureFailure!==true)throw error;
          const retained=keepRooms.has(path.basename(room));
          console.error(JSON.stringify({job:job.id,room:path.basename(room),quarantinedAt:failure.sampledDecisions,
            reason:failure.message,reservedForRepair:retained,scored:false}));
          if(!retained){quarantined.set(job.id,room);return;}
          // Hold just this worker. The original failure stays in place until a
          // verified recovery releases the room or supersedes it with evidence.
          while(await optional(failureFile) && await currentRosterJobRoom(directory)===room)await delay(5000);
          job={...job,alreadyCollecting:false};
        }
      }
    }
    await runRosterJobs(Number(options.workers),refreshRunnable,playOrQuarantine);
  }finally{lock.close();}
}else throw Error('unknown mode '+options.mode);
