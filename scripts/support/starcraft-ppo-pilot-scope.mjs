import assert from 'node:assert/strict';
import {hasCompletePpoSeatVisibility} from './starcraft-ppo-seat-visibility-audit.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const read=async file=>JSON.parse(await fs.readFile(file,'utf8'));
const scopeName='starcraft_tmg_prospective_full_match_pilot_scope_v1';

// Requests keep the campaign's logical path across storage cutovers. Resolve
// a relocated job only through the cutover published in its own campaign.
export async function resolvePilotCollectionDirectory(sourceCollection) {
  const tree=path.join(root,'build/ppo-v31');
  assert.ok(typeof sourceCollection==='string' && !path.isAbsolute(sourceCollection));
  const logicalFile=path.resolve(root,sourceCollection);
  assert.ok(logicalFile.startsWith(tree+path.sep) && path.basename(logicalFile)==='collection.public.json',
    'scope proof outside PPO collections');
  const parent=await fs.realpath(path.dirname(logicalFile)),realTree=await fs.realpath(tree);
  if(parent.startsWith(realTree+path.sep))return {logicalFile,parent};
  const [campaign,games,job,file,...rest]=path.relative(tree,logicalFile).split(path.sep);
  assert.ok(campaign && games==='games' && /^[a-f0-9]{64}$/.test(job) && file==='collection.public.json' && !rest.length,
    'scope proof outside a registered campaign job');
  const directory=path.join(tree,campaign),source=path.join(directory,'games');
  assert.equal(await fs.realpath(directory),path.join(realTree,campaign));
  const realGames=await fs.realpath(source);
  assert.equal(parent,path.join(realGames,job),'relocated job directory changed');
  for(const entry of await fs.readdir(directory,{withFileTypes:true})){
    if(!entry.isDirectory() || !/^(apfs|local)-storage-/.test(entry.name))continue;
    const registration=path.join(directory,entry.name,'campaign-cutover.public.json');
    const stat=await fs.lstat(registration).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
    if(!stat?.isFile())continue;
    const cutover=await read(registration);
    if(cutover.source!==source || cutover.sha256Verified!==true
        || typeof cutover.destination!=='string' || !path.isAbsolute(cutover.destination))continue;
    const destination=await fs.realpath(cutover.destination).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
    if(destination===realGames)return {logicalFile,parent};
  }
  throw Error('scope proof outside registered PPO storage');
}

export function scopeRequests(collectionPath,collection,verification){
  const collectionHash=hash(collection);
  assert.equal(verification.sourceCollectionHash,collectionHash);
  assert.equal(verification.policyId,collection.policyId);
  const requests=[];
  for(const cold of verification.results){
    const item=collection.results.find(r=>r.episodeId===cold.episodeId);
    if(!item?.terminated || item.truncated!==false || !cold.terminal || !cold.coldProcessReplay || !cold.actorReencodingMatches
      || !cold.admission?.technicalEligibilityChecksPassed || !cold.rosterEvaluation?.pairHash
      || cold.fullMatch?.reasons?.length!==1 || cold.fullMatch.reasons[0]!=='full_match_not_admitted')continue;
    if(cold.fullMatch.minerals.player1!==2000 || cold.fullMatch.minerals.player2!==2000 || cold.checks.actions<2
      || !hasCompletePpoSeatVisibility(cold)
      || cold.checks.hiddenNoninterference!==cold.checks.actions || cold.checks.futureNoninterference!==cold.checks.actions
      || item.acceptedJournal!==cold.checks.actions || cold.finalStateHash!==item.finalStateHash || item.rolloutHash!==cold.rolloutHash)continue;
    requests.push({schema:scopeName,decision:'pending',approvedBy:null,sourceCollection:path.relative(root,path.resolve(collectionPath)),
      sourceCollectionHash:collectionHash,verificationHash:hash(verification),episodeId:item.episodeId,trajectoryHash:cold.trajectoryHash,
      rolloutHash:item.rolloutHash,initialStateHash:cold.fullMatch.initialStateHash,finalStateHash:cold.finalStateHash,
      rosterPairHash:cold.rosterEvaluation.pairHash,eligibleDecisions:cold.checks.actions});
  }
  return requests;
}
export async function verifyProspectiveScope(approval){
  assert.equal(approval?.schema,scopeName);assert.equal(approval.decision,'approved','pending scope cannot open a pilot');
  assert.ok(typeof approval.approvedBy==='string' && approval.approvedBy.trim(),'independent scope reviewer missing');
  const {logicalFile,parent}=await resolvePilotCollectionDirectory(approval.sourceCollection);
  const file=await fs.realpath(logicalFile);
  assert.equal(file,path.join(parent,'collection.public.json'),'scope collection file changed location');
  const collection=await read(file),verification=await read(path.join(parent,'verification.public.json'));
  const request=scopeRequests(logicalFile,collection,verification).find(r=>r.episodeId===approval.episodeId);
  assert.ok(request,'original cold full match does not qualify this scope');
  const {reviewNotes,...approvedFields}=approval;
  if(reviewNotes!==undefined)assert.ok(typeof reviewNotes==='string' && reviewNotes.trim(),'invalid scope review notes');
  assert.deepEqual({...approvedFields,decision:'pending',approvedBy:null},request,'scope request changed');
  const item=collection.results.find(r=>r.episodeId===approval.episodeId);
  const dir=await fs.realpath(item.directory);assert.equal(path.dirname(dir),parent);assert.equal(path.basename(dir),item.episodeId);
  const failed=await fs.access(path.join(dir,'failure.public.json')).then(()=>true,e=>{if(e.code==='ENOENT')return false;throw e;});
  assert.equal(failed,false);
  const authority=await read(path.join(dir,'authority.json')),policy=await read(path.join(parent,'behavior-checkpoint.json'));
  const {receiptHash,...body}=authority;
  assert.equal(hash(body),receiptHash);assert.equal(policy.policyId,collection.policyId);
  assert.equal(policy.freeze.rosterPairHash,approval.rosterPairHash);
  assert.equal(authority.conditionalEngineeringScenario.fullMatchAdmission,false);
  assert.equal(authority.conditionalEngineeringScenario.rosterPairHash,approval.rosterPairHash);
  assert.equal(authority.conditionalEngineeringScenario.continuousMovementExcluded,false);
  const rollout=await read(path.join(dir,'rollout.json'));
  const {rolloutHash,...rolloutBody}=rollout;
  assert.equal(hash(rolloutBody),rolloutHash);assert.equal(rolloutHash,approval.rolloutHash);
  assert.equal(rollout.steps[0].stateHash,approval.initialStateHash);
  // The source policy may itself be transferred across equivalent Room identities.
  return {authority,freeze:rollout.roomFreeze??rollout.freeze,approvalHash:hash(approval)};
}
