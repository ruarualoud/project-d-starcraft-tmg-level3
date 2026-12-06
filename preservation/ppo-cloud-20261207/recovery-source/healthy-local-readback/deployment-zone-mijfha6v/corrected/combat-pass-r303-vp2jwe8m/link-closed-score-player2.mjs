import assert from 'node:assert/strict';import {readFile,writeFile} from 'node:fs/promises';import {createReadStream} from 'node:fs';import {createInterface} from 'node:readline';import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {DatabaseSync} from 'node:sqlite';
const [root,room,d]=process.argv.slice(2),load=f=>import(pathToFileURL(join(root,f))),read=p=>readFile(p,'utf8').then(JSON.parse);
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const {seatSamplingStreams,replaySampledDecision}=await load('packages/ppo/actor-critic-v1.mjs');
const ref=await read(join(d,'closed-player2-score-frame.public.json')),policy=await read(join(room,'behavior-checkpoint.json'));
const rng=seatSamplingStreams(ref.openingSeed);let result;
for await(const line of createInterface({input:createReadStream(join(room,'samples.ndjson')),crlfDelay:Infinity})){
 const s=JSON.parse(line);if(s.stateRevision<ref.revision){rng[s.toPlay].next();assert.equal(rng[s.toPlay].state,s.rngAfter);continue;}
 assert.equal(s.stateRevision,ref.revision);assert.equal(s.stateHash,ref.state);assert.equal(s.observationHash,hash(s.observation));
 assert.equal(hash(s.observation.global),ref.expectedGlobalHashes[s.toPlay]);const choice=replaySampledDecision(policy,s.observation,rng[s.toPlay],s);
 assert.equal(choice.index,s.actionIndex);assert.deepEqual(choice.probabilities,s.probabilities);
 const db=new DatabaseSync(join(room,'room.sqlite'),{readOnly:true});
 try{
  const row=db.prepare('select payload_json from sc_public_journal where room_id=? and sequence=?').get(ref.room,s.stateRevision+2);if(!row){console.log('sample already stored; native action still pending');break;}
  const r=JSON.parse(row.payload_json).payload;assert.equal(r.preStateHash,ref.state);assert.equal(r.legalSpaceHash,s.legalSpaceHash);assert.equal(r.action.actionType,s.semantic.actionType);
  result={room:ref.room,seed:ref.openingSeed,scoreRevision:ref.scoreAtRevision,decisionPreRevision:s.stateRevision,decisionPostRevision:r.postStateRevision,seat:s.toPlay,action:s.semantic.actionType,signedReceipt:r.journalHash,observedScores:[ref.bySeat[s.toPlay].ownScore,ref.bySeat[s.toPlay].opponentScore],recordedGlobalHash:hash(s.observation.global),signedInputObservationHash:s.observationHash,originalRngAndProbabilitiesMatched:true,originalMenuIndex:choice.index,menuSize:s.candidateOrder.length,bothSeatsPublicScoreChecked:true,doesNotIncludeOtherSeatPolicyAction:true,countsAsCampaignMatch:false,trainingTruth:false};
 }finally{db.close();}break;
}
if(result){await writeFile(join(d,'closed-player2-score-link.public.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));}else console.log('waiting on revision '+(ref.revision+1));