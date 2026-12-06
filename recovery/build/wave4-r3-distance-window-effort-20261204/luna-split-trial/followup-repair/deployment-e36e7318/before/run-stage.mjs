import {loadedPlanner} from 'file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-r3-r23-cross-check-20261204/apply-snapshot.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const [root, frozen, original, instance, retrySeat, retryAttempt]=process.argv.slice(2);
const base=import.meta.dirname, seats=['player1','player2'];
assert.ok(/^[a-z0-9-]+$/.test(instance)&&path.basename(base)===instance);
if(retrySeat||retryAttempt)assert.ok(seats.includes(retrySeat)&&/^provider-attempt-[a-f0-9]{64}$/.test(retryAttempt));
const mod=f=>import(pathToFileURL(path.join(root,f)).href);
const {publishWave4DualAuthoredSimulation}=await mod('scripts/support/wave4-dual-authored-simulation-release.mjs');
const {createDualAuthoredRoomHost}=await mod('scripts/support/dual-authored-room-host-v1.mjs');
const {createRosterWorkspaceServerV1}=await mod('scripts/serve-ticket-27-slice-271-roster-workspace-v1.mjs');
const {ROSTER_PLANNING_WORKSPACE_API_PREFIX:prefix}=await mod('packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs');
const {createStarcraftTmgLiveOpponentProviderStackV1:provider}=await mod('packages/online-agent-session/live-opponent-provider-stack-v1.mjs');
const {wave4OriginalBattleProfile:profile}=await mod('scripts/support/wave4-original-openai-worker.mjs');
const {readWave4DevelopmentCredential:credential}=await mod('scripts/support/wave4-development-keychain.mjs');
const {STARCRAFT_TMG_LIVE_REQUEST_OUTPUT_LIMIT:recoveryOutput}=await mod('packages/online-agent-session/live-output-capacity-policy-v1.mjs');
const {atomicWrite}=await mod('scripts/lib/development-context.mjs');
const {resolveStarcraftTmgEffectiveActingSideV1:turnOwner}=await mod('packages/online-agent-session/effective-acting-side-v1.mjs');
const json=async file=>JSON.parse(await fs.readFile(file,'utf8'));
const save=(file,data)=>atomicWrite(path.join(base,file),JSON.stringify(data,null,2)+'\n');
const pin=await json(path.join(base,'openai-build.public.json'));
const {snapshot,baseCommit,manifest,roomId:expectedRoom}=pin;
const loadedRuntime=()=>{const {commit,...rest}=loadedPlanner(snapshot);assert.equal(commit,snapshot);return {...rest,snapshot,baseCommit};};
const expected=await json(manifest);
assert.equal(expected.snapshot,snapshot);assert.equal(expected.baseCommit,baseCommit);
const loaded=loadedRuntime();
assert.equal(loaded.lab,false);assert.deepEqual(loaded.files,expected.files);
await save('openai-loaded-runtime.public.json',{...loaded,rules:'v31 frozen release'});
const before=await json(path.join(original,'opening.public.json')),identity=before.identity;
const account={player1:identity.seats.player1,player2:identity.seats.player2};
const trial=path.resolve(original,'../../../..');
const phaseLog=path.join(base,'phase-actions.public.jsonl');
console.log('Validating frozen release',identity.release.manifestHash);
const release=await publishWave4DualAuthoredSimulation({root:frozen,directory:path.join(base,'release')});
let rooms,web;
try {
  assert.equal(release.manifest.manifestHash,identity.release.manifestHash);
  rooms=await createDualAuthoredRoomHost({directory:path.join(base,'rooms'),release,automationConsent:{approved:true,approvedBy:'human',scope:'current_match_bot_seats'},
    async createDecisionPort({scope,matchBinding,recipes,spatialQueryPort,memoryQueryPort,directory}){
      const seat=scope.seatKey,other=seats.find(s=>s!==seat),folder=path.join(directory,seat);
      const runtime=loadedRuntime();assert.deepEqual(runtime.files,expected.files);
      assert.equal(scope.roomId,expectedRoom);
      const attach=()=>provider({roomId:scope.roomId,seatKey:seat,matchBinding,spatialQueryPort,memoryQueryPort,
        ownFaction:recipes[seat].factionRecordKey,opponentFaction:recipes[other].factionRecordKey,
        strategyEntries:release.pack.foundational.entries,dataDirectory:folder,providerProfiles:[profile],
        matchMode:'agent_vs_agent',providerInteractionMode:'native_tools',requestOutputLimit:profile.outputBudget,maxRecoveryOutputUnits:recoveryOutput,
        transportTimeoutMs:120000,credentialIngress:async()=>({credentialBytes:await credential()}),
        async readRetainedPromptArtifact(h){if(!/^[a-f0-9]{64}$/.test(h))return null;
          try{return await json(path.join(folder,h+'.prompt.json'));}catch(e){if(e.code!=='ENOENT')throw e;return null;}},
        async onPromptArtifact(a){if(a.receipt.stage==='planning'){const skill=a.nodes.find(n=>n.nodeId==='strategy-skill-snapshot');assert.deepEqual(skill.content.snapshot.skillRefs.map(s=>s.role),['general','faction','matchup']);} await atomicWrite(path.join(folder,a.promptArtifactHash+'.prompt.json'),JSON.stringify(a));console.log('seat decision',seat,a.receipt?.stage,a.promptArtifactHash.slice(0,8));}
      });
      let bound;
      for(let attempt=1;attempt<=3;attempt++){
        try {bound=await attach();break;} catch(error){
          if(error.message!=='NO_FLASH_PROFILE_AVAILABLE'||attempt===3)throw error;
          console.log('Retrying model-list preflight',seat,attempt);
          await new Promise(resolve=>setTimeout(resolve,1500*attempt));
        }
      }
      const selection=bound.selectedProfile;
      assert.equal(selection.model,'gpt-5.4-mini');
      assert.equal(selection.providerId,'openai-api-direct');
      assert.equal(selection.profileRef.hash,profile.integrity.hash);
      assert.ok(bound.preflight.ok && bound.opened.ok);
      const roles=bound.strategySkillSnapshot.skillRefs.map(ref=>ref.role);
      assert.deepEqual(roles,['general','faction','matchup']);
      await save('openai-attached-'+seat+'.public.json',{...runtime,roomId:scope.roomId,seat,profile:selection,roles,preflight:true,matchOpened:true});
      console.log('attached',seat,selection.model);
      return bound;
    }});
  web=await createRosterWorkspaceServerV1({root:frozen,dataDirectory:path.join(base,'workspace'),fixtureRoot:frozen,simulation:true,roomLaunchPort:rooms,
    releaseId:release.manifest.releaseId,releaseResolver:release.resolver,mapConfiguration:identity.mapConfiguration,referenceArmyRecipes:release.referenceArmyRecipes});
  const a=account.player1,b=account.player2;
  const response=await fetch(web.origin+prefix+'/workflows/'+a.workflowId+'/launch-room',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({matchMode:'agent_vs_agent',expectedRevision:a.draftRevision,opponentWorkflowId:b.workflowId,opponentExpectedRevision:b.draftRevision,matchInstanceId:instance})});
  const returned=await response.json();if(!response.ok)throw Error('Admission '+JSON.stringify(returned).slice(0,800));
  const launch=returned.match;assert.notEqual(launch.roomId,before.roomId);assert.equal(launch.roomId,expectedRoom);
  const opening=await json(path.join(base,'rooms',launch.roomId,'opening.public.json'));
  assert.deepEqual(opening.identity,{...identity,matchInstanceId:instance});
  await save('launch.public.json',launch);
  const host=rooms.getRoom(launch.roomId),view=h=>({roomId:launch.roomId,revision:h.stateRevision,stateHash:h.envelope.stateHash,
    round:h.envelope.state.round,phase:h.envelope.state.phase,scores:h.envelope.state.scores});
  let head=await host.current(),side=retrySeat||'player1',retry=retryAttempt,idle=0;
  if(head.stateRevision===0){assert.equal(head.envelope.state.round,1);assert.equal(head.envelope.state.phase,"start_of_round");assert.deepEqual(head.envelope.state.scores,{player1:0,player2:0});await save('opening-r0.public.json',view(head));}
  else assert.equal((await json(path.join(base,'opening-r0.public.json'))).roomId,launch.roomId);
  const replay=await rooms.coldReplay(launch.roomId);assert.equal(replay.stateHash,head.envelope.stateHash);assert.equal(replay.revision,head.stateRevision);assert.ok(replay.bothSeats);
  console.log('signed head',JSON.stringify(view(head)));
  let returnOnStop=false;
  let enteredMovement=head.envelope.state.phase==='movement';
  for(;;){
    const s=head.envelope.state;
    if(s.terminal||s.gameOver||s.round>1||s.round===1&&['assault','combat','cleanup','end_of_round'].includes(s.phase))break;
    if(enteredMovement&&s.phase!=='movement')break;
    assert.ok(['start_of_round','movement','setup','pre_game','deployment'].includes(s.phase),'unexpected phase '+s.phase);
    const free=await fs.statfs(base);assert.ok(free.bavail*free.bsize>600*1024**2,'room disk headroom'); if(!retry)side=turnOwner(s).sideKey||side;
    const action=await host.drive(side,retry);retry=undefined;
    if(!action.ok){await save('stage-stop.public.json',{...view(head),side,outcome:action.outcome,reason:action.reason});throw Error('seat stopped '+side+' '+action.reason);}
    const next=await host.current();
    if(action.outcome==='bot_action_applied'){
      assert.equal(next.stateRevision,head.stateRevision+1);
      const verified=await rooms.coldReplay(launch.roomId); assert.ok(verified.bothSeats && verified.revision===next.stateRevision && verified.stateHash===next.envelope.stateHash);
      const row={...view(next),actedSeat:side,beforePhase:s.phase,bothSeatsReplayed:true,supply:next.envelope.state.officialRoundSupplyState?.availableSupplyBySide};
      await fs.appendFile(phaseLog,JSON.stringify(row)+'\n');console.log('signed',row.revision,side,row.beforePhase,'->',row.phase);
      await save('latest.public.json',row);
      // Wait for read-only inspection of this signed successor before the next seat can act.
      for (;;) {
        try {const review=await json(path.join(base,'watch','review-'+row.revision+'.json'));
          assert.equal(review.stateHash,row.stateHash);
          if(review.stop){await save('pause.public.json',{...row,reason:review.reason});returnOnStop=true;}
          break;
        } catch(e) {if(e.code!=='ENOENT')throw e;}
        await new Promise(resolve=>setTimeout(resolve,500));
      }
      if(returnOnStop)break;
      idle=0;
    }else if(++idle>=4)throw Error('No signed successor');
    if(next.envelope.state.phase==='movement')enteredMovement=true;
    head=next;side=side==='player1'?'player2':'player1';
  }
  if(returnOnStop){console.log('Stopped for signed decision review.');}else{
  const final=await rooms.coldReplay(launch.roomId);
  assert.ok(final.bothSeats);assert.equal(final.revision,head.stateRevision);assert.equal(final.stateHash,head.envelope.stateHash);
  const summary={...view(head),boundary:'end_of_first_movement',replay:final};
  await save('movement-end.public.json',summary);console.log('first movement complete',JSON.stringify(summary));}
}finally{await web?.close();await rooms?.close();release.close();}
