// Real joint author received only participantConfigurationCheck for evidence
// 583. Shared read context must resolve that exact source for its navigation,
// just as it does for an explicit partial read, without granting whole-body read.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {projectRosterWorkflowReadContextV1} from '../packages/roster-strategist/roster-workflow-read-context-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f');
const get=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const request=await get('1bc513593a180874057b5382d1621245e20070bb689399fedcfa4e1bdcf0515a');
const input=request.promptNodes[0].inputs.measurementConfiguration1;
const state=JSON.parse(await fs.readFile(dir+'/workflow.json','utf8'));
const source=state.evidence.find(e=>e.id===input.evidenceId);
const directory=[{...source,number:input.evidenceNumber}];
const original=JSON.stringify(await get(source.artifactRef));
const out=await fs.mkdtemp(path.join(root,'build/slice272-partial-native-navigation-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const result=await projectRosterWorkflowReadContextV1({collected:[],operation:{calls:[],deliveredReads:[]},
    directory,store:{get},assignmentInputs:{measurementConfiguration1:input}});
  const native=result.nativeMeasurements.find(x=>x.sourceEvidenceId===input.evidenceId);
  assert.ok(native,'partial assignment dropped its registered original; new loss navigation never reaches author');
  assert.equal(native.sourceArtifactRef,source.artifactRef);
  assert.equal(native.sourceEvidenceNumber,583);
  assert.ok(native.projection.exchange.estimates[1].lossStateNavigation.exampleFieldDirectory
    .some(x=>x.key==='missionMarkerControlConsequences'));
  assert.deepEqual(result.deliveredReads,[],'supplement must not grant a source body read');
  assert.equal(native.acceptanceGranted,false);
  const unread=await projectRosterWorkflowReadContextV1({collected:[],operation:{calls:[],deliveredReads:[]},
    directory,store:{get},assignmentInputs:{measurementConfiguration1:{...input,status:'available_unread'}}});
  assert.deepEqual(unread.nativeMeasurements,[]);
  const absent=await projectRosterWorkflowReadContextV1({collected:[],operation:{calls:[],deliveredReads:[]},
    directory:[],store:{get},assignmentInputs:{measurementConfiguration1:input}});
  assert.deepEqual(absent.nativeMeasurements,[],'missing registered source is not fabricated');
  const row={...input,kind:source.kind,validity:'current'};
  const explicit=await projectRosterWorkflowReadContextV1({collected:[row],operation:{calls:[],deliveredReads:[]},
    directory,store:{get},assignmentInputs:{}});
  assert.deepEqual(explicit.nativeMeasurements[0].projection,native.projection);
  assert.equal(JSON.stringify(await get(source.artifactRef)),original);
  report.checks=['real B partial assignment resolves same registered native original',
    'implicit and explicit partial reads get identical navigation, not complete-body access',
    'unread/missing source not supplemented; no source mutation'];report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
