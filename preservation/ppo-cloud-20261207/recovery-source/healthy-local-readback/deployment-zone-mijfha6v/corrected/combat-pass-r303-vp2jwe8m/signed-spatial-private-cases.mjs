import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {createReadStream} from 'node:fs';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createInterface} from 'node:readline';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
const [root,d]=process.argv.slice(2);
const load=f=>import(pathToFileURL(join(root,f)));
const {OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_ID,OFFICIAL_SELECTED_ROSTER_SPATIAL_PLAN_SCHEMA}=await load('packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs');
const {openWave3EngineeringStoreV1:open}=await load('scripts/support/wave3-room-boundary-fixture-v1.mjs');
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
// These are the value-preserving normalizations performed by spatial v1.6.1.
// The receipt and its membership in the checkpoint have already been authenticated.
function matchesCheckpointSpatialProposal(step, receipt) {
  const proposal = step.proposal;
  const {actionType, pieceId} = step.semantic ?? {};
  if (proposal?.kind !== 'parameterized' || !['deploy', 'move', 'run'].includes(actionType)
      || step.stateRevision !== receipt.preStateRevision || step.legalSpaceHash !== receipt.legalSpaceHash) return false;

  let action = receipt.action;
  while (action?.sourceAction) {
    if (action.actionType !== actionType || action.sideKey !== step.toPlay || action.pieceId !== pieceId) return false;
    action = action.sourceAction;
  }
  const plan = action?.spatialPlan;
  if (action?.executorId !== OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_ID || action.executorVersion !== '1.6.1'
      || action.actionType !== actionType || action.sideKey !== step.toPlay || action.pieceId !== pieceId
      || plan?.schemaVersion !== OFFICIAL_SELECTED_ROSTER_SPATIAL_PLAN_SCHEMA
      || plan.actionType !== actionType || plan.sideKey !== step.toPlay || plan.pieceId !== pieceId) return false;

  const signed = plan.canonicalParameters;
  if (!signed || !proposal.parameters) return false;
  const parameters = {...proposal.parameters};
  for (const key of ['elevationTransitions', 'gapMouths', 'coherencyGapMouths']) {
    if (!Object.hasOwn(parameters, key) && Array.isArray(signed[key]) && signed[key].length === 0) parameters[key] = [];
  }
  // The executor sorts followers by model ID after checking each placement.
  // Keeping every row intact binds coordinates, facing and supporting terrain.
  if (Array.isArray(parameters.placements) && parameters.placements.every(row => typeof row?.modelId === 'string')) {
    parameters.placements = parameters.placements.slice().sort((a, b) => a.modelId.localeCompare(b.modelId));
  }
  return isDeepStrictEqual(parameters, signed) && isDeepStrictEqual({...proposal, parameters}, receipt.proposal);
}

const x=JSON.parse(await readFile(join(d,'restored.public.json'),'utf8'));
const store=open({directory:x.restoredRoom,filename:'room.sqlite',readOnly:true});
const db=new DatabaseSync(join(x.restoredRoom,'room.sqlite'),{readOnly:true});
try {
  const room=x.room,query=db.prepare('select payload_json from sc_public_journal where room_id=? and sequence=?');
  const identical=[],normalized=[],unhandled=[],sorted=[],spans={}; let n=0,negative=0,head=null,state=null;
  for await(const line of createInterface({input:createReadStream(join(x.restoredRoom,'samples.ndjson')),crlfDelay:Infinity})) {
    const s=JSON.parse(line),i=n++;
    const pub=JSON.parse(query.get(room,i+2).payload_json).payload;
    const row=await store.loadPrivateJournalEntryAt(room,5+4*i);
    assert.equal(row.payload.type,'accepted_transition');
    const rec=row.payload.payload.receipt;
    assert.equal(rec.preStateRevision,i);assert.equal(rec.postStateRevision,i+1);
    assert.equal(rec.preStateHash,s.stateHash);assert.equal(rec.legalSpaceHash,s.legalSpaceHash);
    assert.equal(rec.journalHash,pub.journalHash);assert.equal(rec.proposalHash,pub.proposalHash);
    assert.equal(rec.proposalHash,hash(rec.proposal));assert.equal(rec.applyingSeatKey,s.toPlay);
    assert.deepEqual(rec.action,pub.action);assert.deepEqual(s.proposal,s.candidateProposals[s.actionIndex]);
    if(head!==null){assert.equal(rec.previousJournalHash,head);assert.equal(rec.preStateHash,state);}
    head=rec.journalHash;state=rec.postStateHash;
    if(isDeepStrictEqual(s.proposal,rec.proposal)){identical.push(i);continue;}
    if(!matchesCheckpointSpatialProposal(s,rec)){unhandled.push(i);continue;}
    normalized.push(i);
    let a=rec.action;while(a.sourceAction)a=a.sourceAction;
    if(!isDeepStrictEqual(s.proposal.parameters.placements,a.spatialPlan.canonicalParameters.placements)) sorted.push(i+1);
    for(const mutate of [
      p=>p.domainId+='-wrong', p=>p.parameters.leadingModelId+='-wrong',
      p=>p.parameters.path[0].xMilliInches++, p=>p.parameters.path[0].rotationDegrees=(p.parameters.path[0].rotationDegrees??0)+1,
      p=>p.parameters.extra=true,p=>p.parameters.gapMouths=[{}],p=>p.parameters.elevationTransitions=null,p=>p.parameters.coherencyGapMouths=[{}],
      ...(s.proposal.parameters.placements.length?[p=>p.parameters.placements[0].xMilliInches++,p=>p.parameters.placements[0].modelId+='-wrong',p=>p.parameters.placements[0].supportTerrainIds=['-wrong'],p=>p.parameters.placements[0].rotationDegrees=(p.parameters.placements[0].rotationDegrees??0)+1]:[])
    ]){
      const proposal=structuredClone(s.proposal);mutate(proposal);
      const menu=s.candidateProposals.slice();menu[s.actionIndex]=proposal;
      assert.equal(matchesCheckpointSpatialProposal({...s,proposal,candidateProposals:menu},rec),false);negative++;
    }
    for(const altered of [{...s,toPlay:s.toPlay==='player1'?'player2':'player1'},{...s,stateRevision:i+1},{...s,legalSpaceHash:'f'.repeat(64)}]){
      assert.equal(matchesCheckpointSpatialProposal(altered,rec),false);negative++;
    }
  }
  assert.equal(n,x.revision);assert.equal(head,x.receiptHash);assert.equal(state,x.stateHash);assert.deepEqual(sorted,[38,64,76,91]);
  assert.equal(normalized.length,59);assert.equal(unhandled.length,10);
  const checkpoints=await store.listCheckpointRevisions(room,n);
  function reexec(needs){let total=0,last=0;for(const end of checkpoints){const inRange=needs.filter(i=>i>=last&&i<end);if(inRange.length)total+=Math.max(...inRange)-last;last=end;}return total+n-last;}
  const proof={room,archive:x.archiveSha256,originalReceipts:n,lastReceipt:head,identical:identical.length,normalized:normalized.length,followersReordered:sorted,requireInstantiation:unhandled.map(i=>i+1),invalidVariantsRejected:negative,previousReexecutions:reexec([...normalized,...unhandled]),projectedReexecutions:reexec(unhandled),fullNativeResumeVerified:false,trainingTruth:false};
  await writeFile(join(d,'signed-spatial-private-cases.public.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(proof));
} finally {db.close();store.close();}
