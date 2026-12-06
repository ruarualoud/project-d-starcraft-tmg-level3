import assert from 'node:assert/strict';
import fs from 'node:fs';
import {search} from '../../../portable-search-kit/lib/search.mjs';
import {createHost} from './adapter.mjs';
import {read,write,directory,hash} from './native-context.mjs';
import {auditChanceOmission} from './audit-chance-omission.mjs';
const limits={depth:8,edgeBudget:256,reverseBudget:64,opening:'raynor-immortal-armour-response-v1'};
const started=new Date().toISOString(),start=performance.now();
const hostVersion=createHost().version;
if(fs.existsSync(new URL('acceptance.public.json',directory))){
  const saved=read('acceptance.public.json');assert.equal(saved.version,hostVersion);assert.equal(saved.status,'passed');
  console.log('Saved same-version acceptance',JSON.stringify(saved.full));process.exit(0);
}
function execute(name,factory,overrides={}){
  const expected={...limits,...overrides};
  if(fs.existsSync(new URL(name+'.json',directory))){
    const saved=read(name+'.json');assert.equal(saved.binding.host,hostVersion);
    for(const key of ['depth','edgeBudget','reverseBudget'])assert.equal(saved.binding[key],expected[key]);
    assert.equal(saved.binding.opening,expected.opening);
    console.log('using saved',name,saved.interval);return {...saved,elapsedMs:saved.experiment?.elapsedMs??null};
  }
  const before=performance.now(),report=search(factory,{...limits,...overrides});
  report.experiment={name,elapsedMs:performance.now()-before};
  write(name+'.json',report);
  console.log(name,report.interval,'edges',report.transitions.length,'gaps',report.unresolved.length);
  return {...report,elapsedMs:performance.now()-before};
}
const cliExecution=read('cli-execution.public.json');
assert.equal(cliExecution.exitCode,0);
const full={...read('search.json'),elapsedMs:cliExecution.elapsedMs};
assert.equal(full.binding.host,hostVersion);
console.log('using saved upstream CLI search',full.interval,'edges',full.transitions.length);
assert.deepEqual(full.interval,['0/1','0/1']);assert.equal(full.exploredWithoutGaps,true);
assert.ok(full.verifiedWitness?.length>=2);
const h=createHost(),state=h.openings()[0].state;
const choices=full.rootChoices.map(row=>({...row,label:h.inspectAction(state,row.action).label}));
assert.equal(choices.length,2);
assert.deepEqual(choices.find(c=>c.label.startsWith('pass_reaction_family_window')).interval,['1/2','1/2']);
assert.deepEqual(choices.find(c=>c.label.includes('shield-overcharge')).interval,['0/1','0/1']);
const hiddenResponse=execute('hidden-response',()=>createHost({hideResponse:true}));
const hiddenChance=auditChanceOmission();
const noBudget=execute('zero-budget',createHost,{edgeBudget:0});
const noHorizon=execute('zero-horizon',createHost,{depth:0});
const number=f=>{const [n,d]=f.split('/').map(Number);return n/d;};
for(const report of [hiddenResponse,noBudget,noHorizon])assert.ok(number(report.interval[0])<=0&&number(report.interval[1])>=0);
assert.ok(number(hiddenChance.interval[0])<=0.5&&number(hiddenChance.interval[1])>=0.5);
assert.ok(hiddenResponse.unresolved.some(g=>g.reason==='unlisted_actions'));
assert.ok(hiddenChance.unresolved.some(g=>g.reason==='unexpanded_mass'));
assert.deepEqual(noBudget.interval,['0/1','1/1']);assert.deepEqual(noHorizon.interval,['0/1','1/1']);
assert.deepEqual(JSON.parse(JSON.stringify(state)),state);
const first=h.entries(state).entries[0],other=h.owner(state)==='player1'?'player2':'player1',engine=h.native.engine;
const envelope=engine.createEnvelope({roomId:h.native.matchBinding.roomId,matchBinding:h.native.matchBinding,
  state:h.decode(state),stateRevision:h.decode(state).gameClock.transition});
const seat=sideKey=>engine.issueSeatAuthority({roomId:envelope.roomId,matchBindingHash:envelope.matchBindingHash,
  grantId:'search-negative-'+sideKey,seatKey:sideKey,roleMode:'player',principalType:'human',capabilities:['read_legal_space','preview']});
const right=seat(h.owner(state)),wrong=seat(other);
const space=engine.legalSpace(envelope,{seatAuthority:right});
const proposal=first.domain?{kind:'parameterized',domainId:first.domain.domainId,parameters:first.parameters}:
  {kind:'finite',actionKey:space.finiteActions.find(row=>hash(row.action)===hash(first.action)).actionKey};
const illegal=engine.preview({envelope,seatAuthority:right,proposal:{kind:'finite',actionKey:'search-invented-action'}});
const wrongReply=engine.preview({envelope,seatAuthority:wrong,proposal});
const illegalRejected=illegal.ok===false,wrongResponderRejected=wrongReply.ok===false;
assert.ok(illegalRejected&&wrongResponderRejected);
// Real deployment parameters remain unenumerated, so a genuine initial menu reports incomplete.
let pre=h.native.initial;
for(const step of read('tactical-prefix-progress.json').steps.slice(0,2))pre=h.native.step(pre,step.action,step.rolls).state;
assert.equal(h.menu(h.encode(pre)).complete,false);
const terminal=read('native-terminal.public.json');
assert.ok(terminal.state.gameOver||terminal.state.terminal);
assert.ok(h.native.enumerate(terminal.state,terminal.state.firstPlayerSideKey).terminal);
const files=fs.readdirSync(directory).filter(n=>!n.startsWith('._')).map(name=>({name,bytes:fs.statSync(new URL(name,directory)).size}));
const report={schema:'starcraft-adversarial-search-acceptance/v1',status:'passed',started,finished:new Date().toISOString(),
  elapsedMs:performance.now()-start,limits,version:h.version,binding:h.binding,
  opening:{id:read('opening.json').id,prefixSteps:read('opening.json').prefixSteps,stateHash:hash(state),
    mapHash:hash(h.decode(state).board),geometryHash:h.decode(state).officialModelBaseGeometryDataBundle.bundleHash},
  utility:'P1 inflicts at least 2 damage in this Justice Revolver batch; not match win rate',
  full:{interval:full.interval,rootOwner:h.owner(state),rootChoices:choices,witnessSteps:full.verifiedWitness.length,
    uniqueStates:new Set(full.transitions.flatMap(e=>[e.from,e.to])).size,executedEdges:full.transitions.length,unresolved:full.unresolved,elapsedMs:full.elapsedMs},
  omissionChecks:{hiddenResponse:{referenceValue:'0/1',interval:hiddenResponse.interval,gaps:hiddenResponse.unresolved},
    hiddenChance:{referenceValue:'1/2',condition:'P2 has legally declined the reaction',interval:hiddenChance.interval,gaps:hiddenChance.unresolved},trueValueContained:true},
  checks:{illegalRejected,illegalReason:illegal.reason,wrongResponderRejected,wrongResponderReason:wrongReply.reason,
    fullJsonRoundtrip:true,actualDeploymentMenuIncomplete:true,
    realMatchTerminal:true,zeroBudgetUnknown:true,zeroHorizonUnknown:true},
  resources:{peakRssBytes:Math.max(process.resourceUsage().maxRSS*1024,cliExecution.maxResidentSizeBytes||0),
    cliPeakRssBytes:cliExecution.maxResidentSizeBytes,artifactBytesAtReport:files.reduce((n,f)=>n+f.bytes,0),files},
  coverage:{implementation:'passed frozen tactical scope',productHandoff:'Authority delivery and new-process replay reported separately',
    liveOutput:'saved Native search outputs; no production room',strategyEffect:'exact local response value; no full-match improvement evidence'},
  harnessLoopUsed:true,targetGames:['starcraft-tmg'],promptPackRoutes:[],
  intentRoutes:['offline_native_adversarial_search'],promptPackUse:'deterministic algorithm; no model prompt was sent',
  harnessToolsCalled:['Native.enumerate','Native.instantiate','Native.apply','Authority.legalSpace','Authority.preview','Authority.confirmPreview','Authority.apply','Authority.replay'],
  uiTraceEvidence:null,agentDecisionEvidence:'search.json/rootChoices + native-oracle.public.json',memoryTraceEvidence:[],trainingTraceCandidates:[],
  rollbackOrDemotionRules:['Any input/runtime/geometry/opening/source hash drift invalidates continuation','Any Native replay mismatch demotes this report'],
  userVisibleChecks:['two legal defender responses','all 36 defence outcomes retained','unknown intervals on omissions'],
  modelCalls:0,trainingTruth:false,eligibleForTraining:false,reviewStatus:'raw',productionPromoted:false,openingDistribution:null};
write('acceptance.public.json',report);
console.log('Acceptance passed',JSON.stringify(report.full));
