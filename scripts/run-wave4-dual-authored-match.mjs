import {assertPersistedWave4RoomReleaseV1} from './support/wave4-frozen-match-release-guard-v1.mjs';
import {createPhaseScreenshotGateV1} from './support/phase-screenshot-gate-v1.mjs';
import path from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {setTimeout as wait} from 'node:timers/promises';
import {publishWave4DualAuthoredSimulation} from './support/wave4-dual-authored-simulation-release.mjs';
import {createRosterWorkspaceServerV1} from './serve-ticket-27-slice-271-roster-workspace-v1.mjs';
import {ROSTER_PLANNING_WORKSPACE_API_PREFIX as prefix} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';
import {createDualAuthoredRoomHost} from './support/dual-authored-room-host-v1.mjs';
import {STARCRAFT_TMG_LIVE_REQUEST_OUTPUT_LIMIT} from '../packages/online-agent-session/live-output-capacity-policy-v1.mjs';
import {createStarcraftTmgLiveOpponentProviderStackV1} from '../packages/online-agent-session/live-opponent-provider-stack-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {wave4RosterSimulationProfile,wave4OriginalBattleProfile} from './support/wave4-original-openai-worker.mjs';
import {readWave4DevelopmentCredential} from './support/wave4-development-keychain.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(import.meta.dirname,'..');
const originalBase=path.join(root,'build/wave4-hosted-agent/stukov-taldarim-dual-authored');
const trial=process.argv.find(arg=>arg.startsWith('--roster-trial='))?.slice('--roster-trial='.length);
const launchTrial=process.argv.includes('--launch-trial-room');
if(launchTrial&&(!trial||!process.argv.includes('--live')||process.argv.some(a=>a.startsWith('--continue-seat='))))throw Error('SIMULATION_TRIAL_ROOM_REQUIRES_LIVE_PAIR');
if(trial!==undefined&&(!/^[a-z0-9][a-z0-9-]{0,63}$/.test(trial)||process.argv.includes('--wait-for-seat-writers')&&!launchTrial))
  throw Error('SIMULATION_ROSTER_TRIAL_ID_INVALID');
const base=trial?path.join(originalBase,'roster-trials',trial):originalBase;
const matchInstanceId=process.argv.find(arg=>arg.startsWith('--rematch='))?.slice('--rematch='.length);
if(matchInstanceId!==undefined&&(!launchTrial||!/^[a-z0-9][a-z0-9-]{0,63}$/.test(matchInstanceId)))
  throw Error('SIMULATION_REMATCH_ID_INVALID');
const matchBase=matchInstanceId?path.join(base,'rematches',matchInstanceId):base;
const workspace=path.join(base,'workspace'),evidence=path.join(base,'requests');
await mkdir(evidence,{recursive:true});
const release=await publishWave4DualAuthoredSimulation({root,directory:path.join(base,'release')});
const live=process.argv.includes('--live');
// Check the saved room before credentials, workflows or any Provider stack.
if(live){
  try{await assertPersistedWave4RoomReleaseV1(matchBase,release.manifest.manifestHash);}
  catch(error){release.close();throw error;}
}
const requestedSeat=process.argv.find(a=>a.startsWith('--continue-seat='))?.slice('--continue-seat='.length);
if(requestedSeat&&!['player1','player2'].includes(requestedSeat))throw Error('SIMULATION_UNKNOWN_SEAT');
const openingResult=process.argv.find(a=>a.startsWith('--supply-opening-evidence='))?.slice('--supply-opening-evidence='.length);
if(openingResult!==undefined&&(!live||!requestedSeat||!/^[a-f0-9]{64}$/.test(openingResult)))
  throw Error('SIMULATION_OPENING_EVIDENCE_REQUIRES_LOCAL_AUTHOR_RETURN');
const openingReports=process.argv.filter(a=>a.startsWith('--supply-opening-report=')).map(a=>a.slice('--supply-opening-report='.length));
if(openingReports.length&&(!openingResult||new Set(openingReports).size!==openingReports.length
  ||openingReports.some(name=>!/^(?:stukov|taldarim)-r[1-9][0-9]*-opening-route-probe(?:-unit-[a-z0-9][a-z0-9_-]{0,99})?(?:-marker-[1-9][0-9]*)?(?:-[a-z]+-entry-[1-9][0-9]*-states-[1-9][0-9]*)?\.public\.json$/.test(name))))
  throw Error('SIMULATION_OPENING_REPORT_BINDING_INVALID');
const waitForSeatWriters=process.argv.includes('--wait-for-seat-writers');
const recoveryArg=process.argv.find(arg=>arg.startsWith('--retry-room-attempt='));
const roomRetry=recoveryArg&&/^--retry-room-attempt=(player[12]):(provider-attempt-[a-f0-9]{64})$/.exec(recoveryArg);
if(recoveryArg&&(!roomRetry||!waitForSeatWriters||trial&&!launchTrial||requestedSeat))throw Error('SIMULATION_ROOM_RETRY_BINDING_INVALID');
if(waitForSeatWriters&&(!live||requestedSeat))throw Error('SIMULATION_ROOM_WAITER_REQUIRES_BOTH_SEATS');
const approvedRequestId=process.argv.find(a=>a.startsWith('--retry-approved-request='))?.slice('--retry-approved-request='.length);
if(approvedRequestId&&(!live||!requestedSeat))throw Error('SIMULATION_RETRY_REQUIRES_LIVE_SINGLE_SEAT');
const unsentId=process.argv.find(a=>a.startsWith('--resume-unsent-request='))?.slice('--resume-unsent-request='.length);
if(unsentId!==undefined&&(!unsentId||!live||!requestedSeat||approvedRequestId))
  throw Error('SIMULATION_UNSENT_RECOVERY_REQUIRES_ONE_SEAT_AND_REQUEST');
const reviewRef=process.argv.find(a=>a.startsWith('--continue-review='))?.slice('--continue-review='.length);
if(reviewRef!==undefined&&(!live||!requestedSeat||approvedRequestId||unsentId||!/^[a-f0-9]{64}$/u.test(reviewRef)))
  throw Error('SIMULATION_REVIEW_CONTINUATION_REQUIRES_ONE_SEAT_AND_REVIEW');
let secure,product,web,roomHost;
async function readOptional(file){try{return JSON.parse(await readFile(file,'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}}
const save=(file,body)=>atomicWrite(file,JSON.stringify(body,null,2)+'\n');
// A journey reports "interrupted" when its writer belongs to another process.
// Wait for the seat writers' durable status before opening a reader and checking
// both signed acceptances through the normal product gate.
async function waitForExternalSeatWriters(selected){
  const statusOf=async ([seat,id])=>{
    const folder=path.join(workspace,'decision-product-journeys',id);
    const job=await readOptional(path.join(folder,'journey.json'));
    if(job?.workflowId!==id)throw Error('SIMULATION_SEAT_JOB_MISSING:'+seat);
    if(job.status==='accepted'||job.status==='ready_for_release')return job.status;
    if(job.status==='running'){
      const lease=await readOptional(path.join(folder,'writer.lock'));
      if(Number.isSafeInteger(lease?.pid)&&lease.pid>0){
        try{process.kill(lease.pid,0);return 'running';}catch(error){if(error.code!=='ESRCH')throw error;}
      }
    }
    // A published snapshot can precede its metadata acknowledgment after a restart.
    const published=await readOptional(path.join(folder,'acceptance.json'))
      ??await readOptional(path.join(folder,'acceptance.json.published','snapshot.json'));
    if(published)return 'accepted';
    throw Error('SIMULATION_SEAT_WRITER_STOPPED:'+seat+':'+job.status);
  };
  for(;;){
    const status=await Promise.all(selected.map(statusOf));
    if(status.every(s=>s==='accepted'))return;
    await wait(10000);
  }
}

try{
  if(live)secure=await createRosterPlanningSecureDeliberationFactoryV1({
    profile:wave4RosterSimulationProfile,readCredential:async()=>({credentialBytes:await readWave4DevelopmentCredential()}),
    async recordRequestEvidence({dispatch,body}){
      const proj=body.instructions.split('Seat strategy guidance (subject to Rules):\n').at(-1);
      const {seatKey,projections}=JSON.parse(proj);
      if(seatKey!==dispatch.seatKey||!['general','faction','matchup'].every(k=>projections[k]?.guidance.some(g=>g.steps?.length)))
        throw Error('SIMULATION_PROVIDER_SKILL_CONTEXT_MISSING');
      const file=path.join(evidence,dispatch.skillContextHash+'.json');
      try{await writeFile(file,proj,{flag:'wx',mode:0o600});}catch(e){if(e.code!=='EEXIST'||await readFile(file,'utf8')!==proj)throw e;}
    }});
  if(live)roomHost=await createDualAuthoredRoomHost({directory:path.join(matchBase,'rooms'),release,
    automationConsent:{approved:true,approvedBy:'human',scope:'current_match_bot_seats'},
    async createDecisionPort({scope,matchBinding,recipes,spatialQueryPort,memoryQueryPort,directory}){
      const other=scope.seatKey==='player1'?'player2':'player1';
      const dir=path.join(directory,scope.seatKey);
      return createStarcraftTmgLiveOpponentProviderStackV1({roomId:scope.roomId,seatKey:scope.seatKey,matchBinding,spatialQueryPort,memoryQueryPort,
        ownFaction:recipes[scope.seatKey].factionRecordKey,opponentFaction:recipes[other].factionRecordKey,
        strategyEntries:release.pack.foundational.entries,dataDirectory:dir,providerProfiles:[wave4OriginalBattleProfile],
        matchMode:'agent_vs_agent',providerInteractionMode:'native_tools',requestOutputLimit:wave4OriginalBattleProfile.outputBudget,
        maxRecoveryOutputUnits:STARCRAFT_TMG_LIVE_REQUEST_OUTPUT_LIMIT,
        credentialIngress:async()=>({credentialBytes:await readWave4DevelopmentCredential()}),
        async readRetainedPromptArtifact(hash){
          if(!/^[a-f0-9]{64}$/.test(hash))return null;
          return readOptional(path.join(dir,hash+'.prompt.json'));
        },
        async onPromptArtifact(artifact){await save(path.join(dir,artifact.promptArtifactHash+'.prompt.json'),artifact);}
      });
    }});
  web=await createRosterWorkspaceServerV1({root,dataDirectory:workspace,simulation:true,roomLaunchPort:roomHost,
    releaseId:release.manifest.releaseId,releaseResolver:release.resolver,mapConfiguration:release.map,
    referenceArmyRecipes:release.referenceArmyRecipes,deliberationFactory:secure?.factory});
  product=web.module;
  const journey=product.decisionJourney;
  const file=path.join(base,'workflows.'+release.manifest.manifestHash+'.public.json');
  const index=await readOptional(file)??{releaseId:release.manifest.releaseId,manifestHash:release.manifest.manifestHash,seats:{}};
  if(index.manifestHash!==release.manifest.manifestHash)throw Error('SIMULATION_SAVED_RELEASE_MISMATCH');
  for(const sideKey of ['player1','player2']){
    if(index.seats[sideKey])continue;
    const opponent=sideKey==='player1'?'player2':'player1';
    const created=await journey.create({mode:'editable',setup:{sideKey,engagementScale:'Standard',mineralBudget:2000,
      factionRecordKey:release.referenceArmyRecipes[sideKey].factionRecordKey,
      opponentFactionRecordKey:release.referenceArmyRecipes[opponent].factionRecordKey,opponentInformationBoundary:'open_roster'}});
    if(created.draft.candidateInput.units.length||created.draft.candidateInput.tacticalCardRecordKeys.length)throw Error('SIMULATION_EXPECTED_EMPTY_DRAFT');
    index.seats[sideKey]=created.workflowId;await save(file,index);
  }
  await save(path.join(base,'workflows.public.json'),index);
  console.log(JSON.stringify(index));
  if(live){
    const selected=requestedSeat ? [[requestedSeat,index.seats[requestedSeat]]] : Object.entries(index.seats);
    for(const [,id] of selected){
      if(waitForSeatWriters)continue;
      const state=await journey.read(id);
      if(openingResult){
        const sideName=requestedSeat==='player1'?'stukov':'taldarim';
        const prefix=sideName+'-r'+state.draftRevision+'-opening-route-probe';
        const reports=openingReports.length?openingReports:[prefix+'.public.json'];
        for(const name of reports){
          if(!name.startsWith(prefix+'.')&&!name.startsWith(prefix+'-'))throw Error('SIMULATION_OPENING_REPORT_BINDING_INVALID');
          const report=await readOptional(path.join(base,name));
          if(!report||!report.complete)throw Error('SIMULATION_OPENING_EVIDENCE_MISSING');
          await journey.supplyExternalRouteObservation(id,{report,sourceResultRef:openingResult});
        }
      }
      if(unsentId){
        const matches=state.work.filter(work=>{
          const dispatch=work.failure?.providerDispatch;
          return work.status==='needs_repair'&&dispatch?.requestId===unsentId&&dispatch.status==='definitely_not_sent'
            &&dispatch.costStatus==='not_sent'&&dispatch.transportFailure?.requestDefinitelyNotSent===true;
        });
        if(matches.length!==1)throw Error('SIMULATION_UNSENT_REQUEST_NOT_PENDING');
        const work=matches[0],dispatch=work.failure.providerDispatch;
        await journey.recoverProvider(id,{authorizationId:'continue-unsent-'+dispatch.requestId,allowUnknownCharge:false,
          workIds:[work.id],expectedRequestIds:{[work.id]:dispatch.retryOfNotSentRequestId??dispatch.requestId}});
      }
      if(reviewRef)await journey.recoverComparison(id,{authorizationId:'continue-review-'+reviewRef,sourceReviewResultRef:reviewRef});
      if(approvedRequestId){
        const matches=state.work.filter(w=>w.status==='needs_repair'&&w.failure?.providerDispatch?.status==='ambiguous'
          &&w.failure.providerDispatch.requestId===approvedRequestId);
        if(matches.length!==1)throw Error('SIMULATION_APPROVED_REQUEST_NOT_PENDING');
        const workId=matches[0].id;
        await journey.recoverProvider(id,{authorizationId:'user-approved-single-retry-'+approvedRequestId,
          workIds:[workId],expectedRequestIds:{[workId]:approvedRequestId},allowUnknownCharge:true});
      }
      for(const work of state.work){
        const failed=work.failure,prior=failed?.providerDispatch?.outputContractRef;
        if(failed?.code==='ROSTER_WORKSPACE_PROVIDER_OUTPUT_INCOMPLETE' && /^product:initial-army-and-plan(?::(?:empty-builder-v1|builder-ledger-v1|repair))*$/.test(work.id)
          &&prior?.id==='roster.purchase_choice' && prior.version==='1.1.0' && failed.providerDispatch?.usage?.outputUnits===8192){
          await journey.reprepareIncompleteOutput(id,{workId:work.id,engineeringChangeId:'typed-slot-accounted-opening-v1',
            targetContract:{id:prior.id,version:'1.3.0'},reason:'The opening author can now submit a concise actual purchase and scoring/deployment Plan in one typed command. Preserve the completed metered truncation.'});
          continue;
        }
        if(failed?.code==='ROSTER_WORKSPACE_PROVIDER_OUTPUT_INCOMPLETE' && prior?.id==='roster.purchase_choice'
          &&prior.version==='1.0.0' && failed.providerDispatch?.maxOutputUnits===4096
          &&failed.providerDispatch?.usage?.outputUnits===4096){
          await journey.reprepareIncompleteOutput(id,{workId:work.id,engineeringChangeId:'purchase-choice-capacity-8192-v1',
            targetContract:{id:prior.id,version:'1.1.0'},reason:'Preserve the fully accounted 4096-unit truncated author response. The revised purchase form separates concise read and decision instructions and allows 8192 output units.'});
          continue;
        }
        if(failed?.code==='ROSTER_WORKSPACE_HIDDEN_OUTPUT_REJECTED'&&prior?.id&&prior.version
          &&failed.providerDispatch.publicOutputEnvelopeVersion===2){
          await journey.reprepareIncompleteOutput(id,{workId:work.id,engineeringChangeId:'correct-public-decoder-v3',
            targetContract:{id:prior.id,version:prior.version},reason:'Decoder v2 always rejected decoded objects before checking their fields. Retain the unusable receipt and require a fresh model decision with normal public-field validation.'});
          continue;
        }
        if(failed?.code==='ROSTER_WORKSPACE_OUTPUT_MISSING'&&prior?.id==='roster.experiment_operation_command'
          &&prior.version==='1.18.0'&&!failed.providerDispatch.publicOutputEnvelopeVersion){
          await journey.reprepareIncompleteOutput(id,{workId:work.id,engineeringChangeId:'bound-builder-public-output-envelope-v2',
            targetContract:{id:prior.id,version:'1.18.1'},reason:'The completed, metered request has no retained public decision. Preserve its receipt. Request a fresh decision once using the phase-aware decoder. No prior output or Native execution is inferred.'});
          continue;
        }
        if(failed?.code==='ROSTER_WORKSPACE_PROVIDER_OUTPUT_INCOMPLETE'
          &&work.id.startsWith('product:resource-additions:v2:')&&prior?.id==='roster.owner_criterion_command'
          &&prior.version==='1.1.1'&&failed.providerDispatch.status==='response_received'
          &&failed.providerDispatch.costStatus==='known'&&failed.providerDispatch.usage?.outputUnits===4096){
          await journey.reprepareIncompleteOutput(id,{workId:work.id,engineeringChangeId:'full-gas-author-choice-8192-v1',
            targetContract:{id:prior.id,version:'1.3.0'},
            reason:'The current full-gas selection exceeded the 4096-unit public output cap. Preserve the paid incomplete receipt. Prepare one bounded confirmation with the audited full-gas choices and space for the matching Plan edit. No prior text is accepted or replayed.'});
          continue;
        }
        if(failed?.code==='ROSTER_WORKSPACE_PROVIDER_OUTPUT_INCOMPLETE'&&prior?.id==='roster.work_order_edit_command'&&prior.version==='3.13.0'){
          await journey.reprepareIncompleteOutput(id,{workId:work.id,engineeringChangeId:'single-deployment-step-guard-v1',
            targetContract:{id:prior.id,version:'3.15.0'},reason:'The prior generic method editor reached the output limit. The saved proposal has one unexecuted map_deployment step with ambiguous guard sources. Prepare one smaller edit preserving explicit model choice, read/conclude alternatives, Native validation and the unusable receipt.'});
          continue;
        }
        if(failed?.code!=='ROSTER_WORKSPACE_PROVIDER_OUTPUT_INCOMPLETE'||prior?.id!=='roster.experiment_operation_command'
          ||!['1.16.0','1.17.0','1.16.1','1.17.1'].includes(prior.version))continue;
        const sourceRule=await journey.reprepareIncompleteOutput(id,{workId:work.id,engineeringChangeId:'frozen-source-rule-form-v1',
          targetContract:{id:prior.id,version:'1.22.0'},reason:'The author authorized a single printed-rule inquiry. Use the frozen evidence reader and candidate identification operations, preserving both the incomplete receipt and the evidence requirement.'});
        if(sourceRule)continue;
        const scoped=await journey.reprepareIncompleteOutput(id,{workId:work.id,engineeringChangeId:'author-bound-builder-form-v1',
          targetContract:{id:prior.id,version:'1.18.1'},reason:'The original request offered all experiment steps for a single author-bound Builder operation. Prepare the scoped form, retaining the previous incomplete receipt and authored candidate.'});
        if(scoped)continue;
        const route=await journey.reprepareIncompleteOutput(id,{workId:work.id,engineeringChangeId:'author-bound-marker-route-form-v1',
          targetContract:{id:prior.id,version:'1.19.0'},reason:'The previous probe used the unrestricted experiment command. Retain its receipt and prepare a scoped single-unit marker method with Native initialization, geometry, observation and measurement.'});
        if(route)continue;
        const mapFacts=await journey.reprepareIncompleteOutput(id,{workId:work.id,engineeringChangeId:'source-bound-static-map-facts-v1',
          targetContract:{id:prior.id,version:'1.20.0'},reason:'The author requested the assigned map geometry only. Preserve the incomplete reply and request its exact static map/deployment inquiry in the dedicated form.'});
        if(mapFacts)continue;
        const scene=await journey.reprepareIncompleteOutput(id,{workId:work.id,engineeringChangeId:'map-and-current-deployment-legality-v1',
          targetContract:{id:prior.id,version:'1.21.0'},reason:'The general experiment form exhausted its output budget. Offer the saved two-obligation authorization as a bounded map and current deployment operation, retaining unknowns, charges, original requests and independent Native verification.'});
        if(scene||prior.version.endsWith('.1'))continue;
        // The journey verifies the exact stored max_output_tokens receipt before
        // queuing one changed contract. A second truncation stays stopped.
        await journey.reprepareIncompleteOutput(id,{workId:work.id,engineeringChangeId:'experiment-operation-capacity-8192-v1',
          targetContract:{id:prior.id,version:prior.version==='1.16.0'?'1.16.1':'1.17.1'},
          reason:'Original operation exceeded the provider output ceiling. Use the revised concise command and an 8192-token capacity. Preserve original fees and reads; no partial output can execute.'});
      }
      if(!state.formalPlanAccepted&&!state.readyForRelease)await journey.start(id);
    }
    if(waitForSeatWriters)await waitForExternalSeatWriters(selected);
    let last='';
    while(true){
      const jobs=await Promise.all(selected.map(async([seatKey,id])=>{
        let state=await journey.read(id);
        // The local worker can publish readiness and drain while this read is assessing the old metadata.
        if(state.interrupted&&!waitForSeatWriters)state=await journey.read(id);
        return {seatKey,id,status:state.status,revision:state.draftRevision,units:state.draft.candidateInput.units.length,
          work:state.work.map(w=>({id:w.id,status:w.status})),failure:state.failure??null,accepted:state.formalPlanAccepted,
          ready:state.readyForRelease};
      }));
      const text=JSON.stringify(jobs);
      if(last!==text){await save(path.join(base,requestedSeat?requestedSeat+'-progress.public.json':'progress.public.json'),jobs);last=text;}
      if(!waitForSeatWriters){
        for(const job of jobs)if(job.ready&&!job.accepted)await journey.accept(job.id,{expectedRevision:job.revision});
      }
      if(jobs.every(j=>j.accepted))break;
      if(jobs.every(j=>!['running','ready_for_release'].includes(j.status)))throw Error('SIMULATION_WORKFLOW_STOPPED');
      await wait(10000);
    }
    if(!requestedSeat&&(!trial||launchTrial)){
    const [first,second]=await Promise.all(Object.values(index.seats).map(id=>journey.read(id)));
    const response=await fetch(web.origin+prefix+'/workflows/'+first.workflowId+'/launch-room',{method:'POST',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({matchMode:'agent_vs_agent',expectedRevision:first.draftRevision,
        opponentWorkflowId:second.workflowId,opponentExpectedRevision:second.draftRevision,matchInstanceId})});
    const body=await response.json();
    if(!response.ok)throw Error('SIMULATION_ROOM_ADMISSION:'+JSON.stringify(body));
    const launched=body.match;
    const host=roomHost.getRoom(launched.roomId);
    if(!host)throw Error('SIMULATION_ADMITTED_ROOM_NOT_FOUND');
    const admission=await fetch(launched.joinUrl);
    if(!admission.ok||(await admission.json()).roomId!==launched.roomId)throw Error('SIMULATION_JOIN_URL_UNAVAILABLE');
    await save(path.join(matchBase,'launch.public.json'),launched);
    const entryFile=path.join(matchBase,'first-action.public.json');
    let entryVerified=!trial||(await readOptional(entryFile))?.roomId===launched.roomId;
    const screenshotGate=process.argv.includes('--phase-screenshot-gate')&&!trial
      ?createPhaseScreenshotGateV1({directory:path.join(matchBase,'watch'),roomId:launched.roomId}):null;
    let nextSide=roomRetry?.[1]??'player1',retryOnlyAttemptKey=roomRetry?.[2],idle=0;
    while(true){
      await screenshotGate?.waitForCapture();
      const head=await host.current();
      if(head.envelope.state.terminal||head.envelope.state.gameOver)break;
      const outcome=await host.drive(nextSide,retryOnlyAttemptKey);
      retryOnlyAttemptKey=undefined;
      nextSide=nextSide==='player1'?'player2':'player1';
      if(!outcome.ok)throw Error('SIMULATION_TURN_STOP:'+outcome.reason);
      if(outcome.outcome==='bot_action_applied')await screenshotGate?.afterAction(head,await host.current());
      if(!entryVerified&&outcome.outcome==='bot_action_applied'){
        const current=await host.current(),replay=await roomHost.coldReplay(launched.roomId);
        if(!replay.bothSeats||replay.revision!==current.stateRevision||replay.stateHash!==current.envelope.stateHash)
          throw Error('SIMULATION_TRIAL_ENTRY_REPLAY_MISMATCH');
        await save(entryFile,{roomId:launched.roomId,seatKey:nextSide==='player1'?'player2':'player1',
          fromRevision:head.stateRevision,...replay});
        entryVerified=true;
      }
      idle=outcome.outcome==='bot_action_applied'?0:idle+1;
      if(idle>=4)throw Error('SIMULATION_NO_LEGAL_SUCCESSOR');
    }
    const final=await host.current();
    const result={roomId:launched.roomId,revision:final.stateRevision,stateHash:final.envelope.stateHash,winner:final.envelope.state.winner,
      scores:final.envelope.state.scores,reason:final.envelope.state.terminalReason,seats:{},trainingTruth:false};
    for(const seat of ['player1','player2']){
      const replay=await host.replay(seat),state=await host.readSeat(seat);
      if(!replay.ok||!replay.matchesCurrent||!state.hosted.projection.actionCount)throw Error('SIMULATION_REPLAY_OR_SEAT_MISMATCH');
      result.seats[seat]={actions:state.hosted.projection.actionCount,lastReceiptHash:state.hosted.projection.lastReceiptHash,replayMatchesCurrent:true};
    }
    result.coldReplay=await roomHost.coldReplay(launched.roomId);
    if(result.coldReplay.stateHash!==result.stateHash||result.coldReplay.revision!==result.revision)throw Error('SIMULATION_TERMINAL_COLD_REPLAY_MISMATCH');
    await save(path.join(matchBase,'result.public.json'),result);
    }
  }
}finally{await web?.close();await roomHost?.close();await secure?.close();release.close();}
