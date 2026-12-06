// Thin HTTP client for the Web/App P0–P6 product journey. No custom Teach,
// evidence injection, historical Plan import or alternate generation engine.
import fs from 'node:fs/promises';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1,projectRosterProviderInstructionsV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createKimiCodeShadowDeliberationV1} from '../packages/roster-planning-workspace/kimi-code-shadow-deliberation-v1.mjs';
import {ROSTER_PLANNING_WORKSPACE_API_PREFIX as prefix} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';
import {createRosterGenerationObserverV1} from './lib/roster-generation-observation-v1.mjs';
import {rosterPlanExperimentGroupV274} from '../content/roster-plan-experiment-matrix-v274.mjs';

const root=process.cwd();
const resumeIndex=process.argv.indexOf('--resume');
const registerIndex=process.argv.indexOf('--register-existing');
const attachIndex=process.argv.indexOf('--attach-existing-product');
if([resumeIndex,registerIndex,attachIndex].filter(index=>index>=0).length>1)throw Error('PRODUCT_GENERATION_ONE_RESUME_MODE_REQUIRED');
const modeIndex=process.argv.indexOf('--mode');
const mode=modeIndex<0?'editable':process.argv[modeIndex+1];
if(!['fixed','editable'].includes(mode))throw Error('PRODUCT_GENERATION_MODE_REQUIRED');
const matrixIndex=process.argv.indexOf('--matrix-arm');
const matrixArm=matrixIndex<0?null:process.argv[matrixIndex+1];
const prepareOnly=process.argv.includes('--prepare-only');
const boundaryIndex=process.argv.indexOf('--opponent-information');
const opponentInformationBoundary=boundaryIndex<0?'open_roster':process.argv[boundaryIndex+1];
if(!['open_roster','unknown_roster'].includes(opponentInformationBoundary))throw Error('PRODUCT_OPPONENT_INFORMATION_INVALID');
const providerIndex=process.argv.indexOf('--provider');
const provider=providerIndex<0?'deepseek':process.argv[providerIndex+1];
if(!['deepseek','kimi'].includes(provider))throw Error('PRODUCT_GENERATION_PROVIDER_REQUIRED');
if(matrixArm&&(!['C','D','E','F'].includes(matrixArm)||mode!=='editable'))
  throw Error('PRODUCT_GENERATION_EDITABLE_MATRIX_ARM_REQUIRED');
const existingIndex=attachIndex>=0?attachIndex:registerIndex>=0?registerIndex:resumeIndex;
const dir=existingIndex<0?await fs.mkdtemp(path.join(root,'build/slice272-product-generation-v645-'))
  :path.resolve(process.argv[existingIndex+1]);
const isRevisionDirectory=dir.startsWith(path.join(root,'build/slice272-resource-author-c28-'));
const isProviderComparisonDirectory=path.dirname(dir).startsWith(path.join(root,'build/slice272-provider-convergence-e158-'))
  &&['deepseek','kimi'].includes(path.basename(dir));
if(attachIndex>=0&&!isProviderComparisonDirectory)throw Error('PRODUCT_GENERATION_EXISTING_PRODUCT_DIRECTORY_REQUIRED');
if(!dir.startsWith(path.join(root,'build/slice272-product-generation-v645-'))&&!isRevisionDirectory&&!isProviderComparisonDirectory)
  throw Error('PRODUCT_GENERATION_LOCAL_DIRECTORY_REQUIRED');
const read=file=>fs.readFile(file,'utf8').then(JSON.parse);
const save=(file,value)=>fs.writeFile(path.join(dir,file),JSON.stringify(value,null,2),{flag:'wx'});
let adapter,product,stopRequested=false,workflowId,stopTask;
const stop=()=>{
  stopRequested=true;
  console.log(JSON.stringify({stage:'stop_requested',afterCurrentOperation:true}));
  // Set the product scheduler's stop flag now, not after an expensive status
  // read returns. close drains the current operation; it does not discard it.
  if(product&&!stopTask)stopTask=product.closeDecisionWorkflows().catch(error=>{
    console.error(JSON.stringify({stage:'stop_failed',code:error.code||error.message}));
  });
};
process.on('SIGTERM',stop);process.on('SIGINT',stop);
console.log(JSON.stringify({stage:'initializing',dir,mode,oldRunResumed:false,roomReinitialized:false}));
try{
  let saved=existingIndex>=0?await read(path.join(dir,'product-run.json')).catch(error=>{
    if((registerIndex>=0||attachIndex>=0)&&error.code==='ENOENT')return null;throw error;
  }):null;
  let attachMetadata=null;
  if(attachIndex>=0&&!saved){
    if(matrixArm||provider!==path.basename(dir))throw Error('PRODUCT_GENERATION_ATTACH_PROVIDER_MISMATCH');
    const manifest=await read(path.join(dir,'..','manifest.json'));
    const ids=await fs.readdir(path.join(dir,'workspace/decision-workflows'));
    if(ids.length!==1||ids[0]!==manifest.runId)throw Error('PRODUCT_GENERATION_ATTACH_IDENTITY_MISMATCH');
    const job=await read(path.join(dir,'workspace/decision-product-journeys',ids[0],'journey.json'));
    if(job.workflowId!==ids[0]||job.seed.mode!==mode)throw Error('PRODUCT_GENERATION_ATTACH_EXISTING_JOB_REQUIRED');
    // Attach the existing server-owned job without draft import or replay.
    attachMetadata={workflowId:ids[0],mode,provider,entry:'existing_product_controller_handoff',
      environmentFile:'product-environment.json',sameWebAppWorkflow:true,freshGeneration:false,
      existingDraftPreserved:true,createdAt:new Date().toISOString()};
    saved=attachMetadata;
  }
  let registration;
  if(registerIndex>=0&&!saved){
    if(!isRevisionDirectory||matrixArm)throw Error('PRODUCT_GENERATION_EXISTING_REVISION_REQUIRED');
    const source=await read(path.join(dir,'source.json'));
    if(!path.resolve(source.source).startsWith(path.join(root,'build/'))
      ||source.freshGeneration!==false)throw Error('PRODUCT_GENERATION_EXISTING_SOURCE_REQUIRED');
    const parentDirectory=path.resolve(source.source,'../..'),parentId=path.basename(source.source);
    const parent=await read(path.join(parentDirectory,'decision-product-journeys',parentId,'journey.json'));
    const ids=await fs.readdir(path.join(dir,'workspace/decision-workflows'));
    if(ids.length!==1)throw Error('PRODUCT_GENERATION_UNAMBIGUOUS_EXISTING_RUN_REQUIRED');
    const state=await read(path.join(dir,'workspace/decision-workflows',ids[0],'workflow.json'));
    registration={runId:ids[0],setup:parent.seed.setup,expectedRevision:state.draftRevision,expectedDraftRef:state.draftRef};
  }
  if(saved&&saved.mode!==mode)throw Error('PRODUCT_GENERATION_RESUME_MODE_MISMATCH');
  if(saved&&(saved.provider??'deepseek')!==provider)throw Error('PRODUCT_GENERATION_RESUME_PROVIDER_MISMATCH');
  if(saved&&matrixArm!==null&&saved.matrixArm!==matrixArm)throw Error('PRODUCT_GENERATION_RESUME_MATRIX_MISMATCH');
  let environment;
  const registrationEnvironment=registration?await read(path.join(dir,'product-environment.json')).catch(error=>{
    if(error.code==='ENOENT')return null;throw error;
  }):null;
  if(registrationEnvironment){environment=registrationEnvironment;}
  else if(saved?.environmentFile){
    if(saved.environmentFile!=='product-environment.json')throw Error('PRODUCT_GENERATION_ENVIRONMENT_FILE_INVALID');
    environment=await read(path.join(dir,saved.environmentFile));
  }else{
    const config=await read(path.join(root,'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json'));
    const group=matrixArm?rosterPlanExperimentGroupV274(matrixArm):null;
    const mapConfigurationFile=matrixArm==='E'
      ?path.join(root,'build/ticket-23-three-arm-performance-baseline-20261010-v1/roster-plan-matrix-v274/E-map-configuration.json')
      :config.mapConfigurationFile;
    if(!path.resolve(mapConfigurationFile).startsWith(path.resolve(root,'../..')))
      throw Error('FROZEN_INPUT_OUTSIDE_PROJECT');
    environment={schema:'roster_product_generation_environment_v1',fixtureRoot:config.fixtureRoot,
      mapConfigurationFile,mapConfiguration:await read(mapConfigurationFile),
      matrixId:group?.matrixId??null,matrixArm:group?.arm??null,
      ...(group?{referenceArmyRecipes:group.referenceArmyRecipes,
        setup:{sideKey:group.sideKey,factionRecordKey:group.factionRecordKey,
          opponentFactionRecordKey:group.opponentFactionRecordKey,engagementScale:group.engagementScale,
          mineralBudget:group.mineralBudget,opponentInformationBoundary}}:{})};
    // Snapshot only public/frozen product inputs, never the private provider
    // config. A fresh matrix run resumes its exact map and reference armies.
    if(!saved)await save('product-environment.json',environment);
  }
  if(!path.resolve(environment.fixtureRoot).startsWith(path.resolve(root,'../..')))
    throw Error('FROZEN_INPUT_OUTSIDE_PROJECT');
  // Both providers consume the identical product-produced request and return
  // through the same host contract. K3 is called by its Code CLI harness; no
  // parallel prompt assembly, direct K3 API, or workflow implementation here.
  if(!prepareOnly&&provider==='deepseek')adapter=await createRosterPlanningSecureDeliberationFactoryV1();
  if(!prepareOnly&&provider==='kimi')adapter={close:async()=>{},factory:{
    availability:()=>({available:true,kind:'kimi_code_cli_acp_shadow',modelVersion:'k3',paidProvider:true,supportsExplicitProviderHandoff:true}),
    async createForRun(binding){return {async deliberate(request){
      const callDirectory=path.join(await fs.mkdtemp(path.join(dir,'kimi-call-')),'session');
      const current=await createKimiCodeShadowDeliberationV1({directory:callDirectory,maxCalls:1,timeoutMs:600000,
        instructions:projectRosterProviderInstructionsV1({request,runKind:binding.runKind}),
        onProgress:event=>{if(event.type!=='public_output_checkpoint')console.log(JSON.stringify({stage:'provider_progress',provider,type:event.type,callDirectory}));}});
      try{return await(await current.factory.createForRun(binding)).deliberate(request);}
      finally{await current.close();}
    }};}
  }};
  product=await createRosterPlanningProductModuleV1({root,fixtureRoot:environment.fixtureRoot,
    dataDirectory:path.join(dir,'workspace'),mapConfiguration:environment.mapConfiguration,
    ...(environment.referenceArmyRecipes?{referenceArmyRecipes:environment.referenceArmyRecipes}:{}),
    ...(adapter?{deliberationFactory:adapter.factory}:{})});
  async function http(method,suffix,body){
    const response=await product.handle({method,pathname:prefix+suffix,...(body?{body}:{})});
    if(!response.response?.ok)throw Object.assign(Error(response.response?.reason||'PRODUCT_HTTP_REJECTED'),
      {code:response.response?.reason,httpStatus:response.status,detail:response.response?.detail});
    return response.response;
  }
  if(registration){
    const registered=await product.registerExistingDecisionWorkflow(registration);
    workflowId=registered.workflowId;
    await save('product-run.json',{workflowId,mode:registered.mode,provider,entry:'existing_revision_registration',
      environmentFile:'product-environment.json',sameWebAppWorkflow:true,freshGeneration:false,
      existingDraftPreserved:true,sourceDraftRef:registration.expectedDraftRef,sourceRevision:registration.expectedRevision,
      createdAt:new Date().toISOString()});
    console.log(JSON.stringify({stage:'existing_revision_registered',workflowId,revision:registered.draftRevision,
      freshGeneration:false,draftInitialized:false,formalPlanAccepted:registered.formalPlanAccepted}));
  }else if(resumeIndex>=0||saved){
    workflowId=saved.workflowId;
  }else{
    const body={mode,setup:environment.setup??{sideKey:'player1',factionRecordKey:'tactical_cards:terran_armed_forces',
      opponentFactionRecordKey:'tactical_cards:kerrigan_s_swarm',engagementScale:'Standard',
      mineralBudget:2000,opponentInformationBoundary}};
    if(mode==='fixed'){
      // Only the existing legal army is an input; its Plan is NOT copied.
      const base=path.join(root,'build/slice272-projection-owner-v565-inlKbk/workspace/decision-workflows/projection-owner');
      const old=await read(path.join(base,'workflow.json'));
      body.candidateInput=(await read(path.join(base,'artifacts',old.draftRef+'.json'))).candidateInput;
    }
    await save('generation-input.json',body);
    const created=await http('POST','/workflows',body);
    workflowId=created.workflow.workflowId;
    await save('product-run.json',{workflowId,mode,provider,entry:prefix+'/workflows',opponentInformationBoundary:body.setup.opponentInformationBoundary,
      environmentFile:'product-environment.json',matrixId:environment.matrixId,matrixArm:environment.matrixArm,
      sameWebAppWorkflow:true,oldPlanCopied:false,createdAt:new Date().toISOString()});
    console.log(JSON.stringify({stage:'created',workflowId,mode,httpStatus:201,
      initialUnits:created.workflow.draft.candidateInput.units.length,initialPlanCopied:false}));
  }
  if(attachMetadata){
    const current=await http('GET','/workflows/'+workflowId);
    if(current.workflow.mode!==mode)throw Error('PRODUCT_GENERATION_ATTACH_MODE_MISMATCH');
    await save('product-run.json',attachMetadata);
    console.log(JSON.stringify({stage:'existing_product_attached',workflowId,draftRevision:current.workflow.draftRevision,
      freshGeneration:false,draftInitialized:false,modelCalls:0}));
  }
  if(!stopRequested&&process.argv.includes('--recover-provider-once')){
    const recovered=await http('POST',`/workflows/${workflowId}/recover-provider`,{
      allowUnknownCharge:true,authorizationId:'standing-user-controlled-recovery-'+workflowId});
    console.log(JSON.stringify({stage:'exact_provider_recovery',workflowId,...recovered.recovery}));
  }
  const comparisonIndex=process.argv.indexOf('--recover-comparison-once');
  if(!stopRequested&&comparisonIndex>=0){
    const sourceReviewResultRef=process.argv[comparisonIndex+1];
    if(!/^[a-f0-9]{64}$/u.test(sourceReviewResultRef??''))throw Error('EXACT_REJECTED_COMPARISON_REF_REQUIRED');
    const recovered=await http('POST',`/workflows/${workflowId}/recover-comparison`,{
      authorizationId:'user-authorized-comparison-once-'+sourceReviewResultRef,sourceReviewResultRef});
    console.log(JSON.stringify({stage:'exact_comparison_continuation',workflowId,...recovered.recovery}));
  }
  const capabilityIndex=process.argv.indexOf('--reconsider-capabilities');
  if(!stopRequested&&capabilityIndex>=0){
    const goalId=process.argv[capabilityIndex+1],expectedSourceReplyRef=process.argv[capabilityIndex+2],
      expectedDraftRevision=Number(process.argv[capabilityIndex+3]);
    const deliveryIndex=process.argv.indexOf('--capability-delivery-version'),
      requiredDeliveryVersion=deliveryIndex<0?1:Number(process.argv[deliveryIndex+1]);
    if(!goalId||!/^[a-f0-9]{64}$/u.test(expectedSourceReplyRef??'')||!Number.isSafeInteger(expectedDraftRevision)
      ||![1,2].includes(requiredDeliveryVersion))
      throw Error('EXACT_CAPABILITY_RECONSIDERATION_SOURCE_REQUIRED');
    const recovered=await http('POST',`/workflows/${workflowId}/reconsider-capabilities`,{
      goalId,expectedSourceReplyRef,expectedDraftRevision,requiredDeliveryVersion,
      authorizationId:'user-authorized-post-fix-capability-reconsideration',
      reason:requiredDeliveryVersion===1
        ?'Confirmed strategy capability-delivery repair: the producing request lacked current executable capabilities. Hold its unstarted investigation and return the saved decision/Plan to the author with the current descriptor; preserve evidence, fees and unresolved questions.'
        :'Confirmed current-contract navigation repair: the producing request had a capability summary but lacked the exact current descriptor address and selected an old contract as current. Hold its unstarted investigation and return the saved decision to the author with current navigation; preserve evidence, fees and unresolved questions.'});
    console.log(JSON.stringify({stage:'capability_delivery_reconsideration',workflowId,...recovered.reconsideration}));
  }
  const handoffIndex=process.argv.indexOf('--handoff-no-progress');
  if(!stopRequested&&handoffIndex>=0){
    const workId=process.argv[handoffIndex+1],expectedOwnerResultRef=process.argv[handoffIndex+2];
    const changeIndex=process.argv.indexOf('--handoff-engineering-change-id'),reasonIndex=process.argv.indexOf('--handoff-reason');
    if(resumeIndex<0||!workId||!/^[a-f0-9]{64}$/u.test(expectedOwnerResultRef??''))
      throw Error('EXACT_NO_PROGRESS_HANDOFF_SOURCE_REQUIRED');
    const returned=await http('POST',`/workflows/${workflowId}/handoff-no-progress`,{
      workId,expectedOwnerResultRef,authorizationId:'standing-user-stop-fix-then-continue',
      engineeringChangeId:changeIndex>=0?process.argv[changeIndex+1]:process.argv.includes('--owner-delivery-repair')?'v995-no-progress-owner-delivery':'v991-explicit-no-progress-owner-return',
      reason:reasonIndex>=0?process.argv[reasonIndex+1]:process.argv.includes('--owner-delivery-repair')
        ?'Actual saved author requests omitted the unified current-owner/history separation. Explicitly repair only the unissued successor input; preserve prior paid replies, unanswered predicates, stop evidence and draft. No reset or Native replay.'
        :'Verified stop-to-owner handoff repair: retain identical original inspection and all unresolved questions, hold the repeated method, and return to the strategic owner without a paid summary or Native replay.'});
    console.log(JSON.stringify({stage:'no_progress_owner_handoff',workflowId,...returned.handoff}));
  }
  if(prepareOnly){
    const {workflow}=await http('GET',`/workflows/${workflowId}`);
    const preparation={workflowId,provider,matrixArm:environment.matrixArm,setup:workflow.setup,status:workflow.status,
      draftRevision:workflow.draftRevision,initialUnits:workflow.draft.candidateInput.units.length,
      initialPlanCopied:false,hasPlan:Boolean(workflow.draft.plan),product:product.descriptor(),
      providerAttached:false,modelCalls:0,roomStarted:workflow.roomStarted};
    await save(`preparation-${Date.now()}.json`,preparation);
    console.log(JSON.stringify({stage:'prepared',dir,...preparation}));
  }
  if(!stopRequested&&!prepareOnly)await http('POST',`/workflows/${workflowId}/run`);
  const observe=createRosterGenerationObserverV1();
  while(!stopRequested&&!prepareOnly){
    const {workflow}=await http('GET',`/workflows/${workflowId}`);
    const observed=observe({...workflow,workflowId});
    if(observed){
      await fs.appendFile(path.join(dir,'observations.jsonl'),JSON.stringify({at:new Date().toISOString(),...observed})+'\n');
      console.log(JSON.stringify(observed));
    }
    if(!workflow.running){
      await save(`boundary-${Date.now()}.json`,{workflowId,status:workflow.status,
        readyForRelease:workflow.readyForRelease,failure:workflow.failure,
        formalPlanAccepted:workflow.formalPlanAccepted,roomStarted:workflow.roomStarted});
      break;
    }
    await delay(5000);
  }
}catch(error){
  await save(`client-failure-${Date.now()}.json`,{code:error.code||error.message,
    detail:error.detail??null,workflowId:workflowId??null,originalPaidRecordsKept:true});
  console.error(JSON.stringify({stage:'client_failure',code:error.code||error.message,detail:error.detail??null}));
  process.exitCode=1;
}finally{
  await stopTask;await product?.closeDecisionWorkflows?.();await adapter?.close?.();
  console.log(JSON.stringify({stage:'finished',workflowId:workflowId??null,stopRequested}));
}
