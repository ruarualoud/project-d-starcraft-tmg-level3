import assert from 'node:assert/strict';
import path from 'node:path';
import {readFile,readdir} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {publishWave4DualAuthoredSimulation} from './support/wave4-dual-authored-simulation-release.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {bindOfficialReleaseRulesRuntimeV2} from '../packages/source-data/official-release-context-v2.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {createRosterPlanningBoardLaboratoryV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(import.meta.dirname,'..'),originalBase=path.join(root,'build/wave4-hosted-agent/stukov-taldarim-dual-authored');
const trial=process.argv.slice(2).find(arg=>arg.startsWith('--roster-trial='))?.slice('--roster-trial='.length);
if(trial!==undefined&&!/^[a-z0-9][a-z0-9-]{0,63}$/.test(trial))throw Error('SIMULATION_ROSTER_TRIAL_ID_INVALID');
const base=trial?path.join(originalBase,'roster-trials',trial):originalBase;
const read=async file=>JSON.parse(await readFile(file,'utf8'));
const args=process.argv.slice(2),positionals=args.filter(arg=>!arg.startsWith('--'));
const [entryId,limit]=positionals;
const seat=args.find(arg=>arg.startsWith('--seat='))?.slice(7)??'player2';
const printedMarker=args.find(arg=>arg.startsWith('--marker='))?.slice(9);
const requestedUnit=args.find(arg=>arg.startsWith('--unit='))?.slice(7);
if(!['player1','player2'].includes(seat)||printedMarker!==undefined&&!/^[1-9][0-9]*$/.test(printedMarker)
  ||requestedUnit!==undefined&&!/^[a-z0-9][a-z0-9_-]{0,99}$/.test(requestedUnit)||args.filter(arg=>arg.startsWith('--unit=')).length>1
  ||args.filter(arg=>arg.startsWith('--')).some(arg=>!/^--(?:seat|marker|unit|roster-trial)=/.test(arg))
  ||args.filter(arg=>arg.startsWith('--seat=')).length>1||args.filter(arg=>arg.startsWith('--marker=')).length>1)
  throw Error('Expected one valid seat and one printed marker number.');
const maximumStates=limit===undefined?48:Number(limit);
if((entryId!==undefined&&!/^[a-z]+-entry-[1-9][0-9]*$/.test(entryId))||!Number.isSafeInteger(maximumStates)||maximumStates<1||maximumStates>1024||positionals.length>2)
  throw Error('Specify one map entry and a state budget between 1 and 1024.');
const index=await read(path.join(base,'workflows.public.json'));
const dir=path.join(base,'workspace/decision-workflows',index.seats[seat]),state=await read(path.join(dir,'workflow.json'));
// Workflow payloads are stored as exact serialized bytes, not canonical JSON.
const get=async ref=>{const bytes=await readFile(path.join(dir,'artifacts',ref+'.json'));assert.equal(createHash('sha256').update(bytes).digest('hex'),ref);return JSON.parse(bytes)};
const draft=await get(state.draftRef);
const order=draft.plan.deploymentConcept.activationOrder;
const actor=requestedUnit??order[0].unitInstanceId;
assert.ok(order.some(item=>item.unitInstanceId===actor),'selected unit must appear in the saved opening order');
assert.ok(draft.candidateInput.units.some(u=>u.unitInstanceId===actor));
let map;
for(const e of [...state.evidence].reverse().filter(e=>e.title?.startsWith('map_deployment:'))){
  const candidate=await get(e.artifactRef);
  if(candidate.status==='completed'&&candidate.receipt?.mapBinding?.sourceStateHash===state.scope.source){map=candidate;break;}
}

let descriptor;
for(const e of [...state.evidence].reverse().filter(e=>e.id.startsWith('tool-contract:'))){
  const d=(await get(e.artifactRef)).laboratory;
  if(d?.sourceStateHash===state.scope.source&&d.rulesRuntimeHash===state.scope.rules){descriptor=d;break;}
}
assert.ok(descriptor,'matching tool descriptor required');
const sources=path.join(base,'workspace/laboratory-sources');let initial;
for(const name of (await readdir(sources)).filter(n=>!n.startsWith('.')&&(n.endsWith('.json.gz.published')||n.endsWith('.json.gz')))){
  const file=name.endsWith('.published')?path.join(sources,name,'snapshot.gz'):path.join(sources,name);
  const envelope=JSON.parse(gunzipSync(await readFile(file)));
  if(envelope.scope.releaseManifestHash!==state.scope.releaseManifest)continue;
  if(hash(envelope.authority.state)===state.scope.source){initial=envelope.authority;break;}
}
assert.ok(initial,'exact draft source state required');
const geom=map?.receipt?.deploymentGeometry??initial.state.officialDeploymentGeometryBinding,entry=geom.entryEdgesByPlayer[seat];
const marker=printedMarker?geom.markerTargets.find(t=>String(t.number)===printedMarker)
  :geom.markerTargets.filter(t=>t.affinityPlayerId===seat).sort((a,b)=>a.number-b.number)[0];
assert.ok(marker,'marker absent from frozen map');
const release=await publishWave4DualAuthoredSimulation({root,directory:path.join(base,'release')});
try{
  const context=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_planning'});
  assert.equal(context.manifest.manifestHash,state.scope.releaseManifest);
  context.resources.roomFactory.verifyAuthority(initial);
  const rulesRuntime=bindOfficialReleaseRulesRuntimeV2({context,runtime:context.resources.rulesRuntime.create({
    dataset:context.dataset,state:structuredClone(initial.state),releaseManifest:context.manifest,releaseContext:context})});
  const armyBuilderPort=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:context.resources.armyBuilder,releaseContext:context});
  const lab=createRosterPlanningBoardLaboratoryV1({laboratoryId:descriptor.laboratoryId,
    sourceRoomRef:descriptor.sourceRoomRef,sourceState:initial.state,
    rulesRuntime,armyBuilderPort,matchBinding:initial.matchBinding});
  assert.equal(lab.labDescriptor().sourceStateHash,state.scope.source);assert.equal(lab.labDescriptor().rulesRuntimeHash,state.scope.rules);
  const segments=entryId?entry.segments.filter(s=>s.segmentId===entryId):entry.segments;
  assert.ok(segments.length,'entry absent from frozen map');
  const suffix=entryId?'-'+entryId+'-states-'+maximumStates:'';
  const side=seat==='player1'?'stukov':'taldarim',markerId=String(marker.number);
  const out=path.join(base,side+'-r'+state.draftRevision+'-opening-route-probe'+(requestedUnit?'-unit-'+actor:'')+(printedMarker?'-marker-'+markerId:'')+suffix+'.public.json');
  const report={purpose:'engineering_conditional_route_probe',draftRevision:state.draftRevision,draftRef:state.draftRef,scope:state.scope,
    authorSelectedLine:false,planApproved:false,selection:requestedUnit?'Specified unit from the saved activation order; independently tested under the recorded marker and entry conditions.'
      :printedMarker?'First unit in the saved activation order; specified printed marker; assigned entry edges listed below.'
      :'First unit in the saved activation order; lowest printed friendly-affinity marker; assigned entry edges listed below.',
    unitId:actor,markerId,entries:segments.map(s=>s.segmentId),receipts:[],complete:false};
  for(const segment of segments){
    const query={queryId:'engineering-opening-'+seat+'-'+segment.segmentId,base:{kind:'source'},
      seatKey:seat,unitId:actor,markerId,start:{kind:'reserve_entry',entrySegmentId:segment.segmentId},
      throughRound:2,maximumStates,maximumUnitActionsPerPath:3,phaseFirstActorSideKey:seat,
      opponentAssumption:'no_actions_except_legal_pass_and_phase_choices',formationIntent:{
        preferredAnchorTarget:{kind:'mission_marker',markerId},maximumOptions:1,formationObjectives:[{kind:'advance',weight:1,targetIds:[markerId]}],
        tacticalPurpose:'Engineering probe of one conditional route for the first declared activation.'}};
    const receipt=await lab.querySingleUnitTemporal(query);assert.equal(receipt.sourceStateHash,state.scope.source);
    assert.equal(receipt.mutatesSourceState,false);assert.equal(receipt.providerCalls,0);
    report.receipts.push({query,receipt});console.log(segment.segmentId,receipt.outcome,receipt.search?.exploredStates);
    await atomicWrite(out,JSON.stringify(report,null,2)+'\n');
  }
  report.complete=true;report.mutationProof=lab.proveMutationZero();await atomicWrite(out,JSON.stringify(report,null,2)+'\n');
}finally{release.close();}
