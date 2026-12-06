import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createInterface} from 'node:readline';
import {DatabaseSync} from 'node:sqlite';
import {join,basename} from 'node:path';
import {pathToFileURL} from 'node:url';
const [root,room,d,expectedRev]=process.argv.slice(2),load=f=>import(pathToFileURL(join(root,f)));
const read=async f=>JSON.parse(await fs.readFile(f,'utf8'));
const {openWave3EngineeringStoreV1}=await load('scripts/support/wave3-room-boundary-fixture-v1.mjs');
const {projectStarcraftTmgStateForViewerV3:project}=await load('packages/room-runtime/in-memory-room-v1.mjs');
const {knowledgeAtEnvelope:knowledgeAt}=await load('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {verifyPpoSeatKnowledge}=await load('scripts/support/starcraft-ppo-seat-visibility-audit.mjs');
const {featureVector}=await load('packages/ppo/knowledge-features-v2.mjs');
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const {seatSamplingStreams,replaySampledDecision}=await load('packages/ppo/actor-critic-v1.mjs');
const dataset=await read(join(root,'content/source-releases/wave4-20261127/dataset.json')), policy=await read(join(room,'behavior-checkpoint.json'));
assert.equal(dataset.datasetHash,policy.freeze.datasetHash);
const id=basename(room),store=openWave3EngineeringStoreV1({directory:room,filename:'room.sqlite',readOnly:true});
let e;try{({envelope:e}=await store.loadOwnedRoom(id));}finally{store.close();}
if(e.stateRevision!==Number(expectedRev)){console.log('head already advanced');process.exit(20);}
const db=new DatabaseSync(join(room,'room.sqlite'),{readOnly:true});
const getPub=n=>JSON.parse(db.prepare('select payload_json from sc_public_journal where room_id=? and sequence=?').get(id,n+1).payload_json).payload;
let scoreboard,atHead;
try{const rec=getPub(306);scoreboard=rec.events.find(x=>x.type==='mission_victory_points_scored');atHead=getPub(e.stateRevision);assert.equal(atHead.postStateHash,e.stateHash);assert.equal(atHead.journalHash,e.journalHeadHash);}finally{db.close();}
assert.equal(scoreboard.round,4);assert.deepEqual(scoreboard.resultingScores,{player1:1,player2:0});assert.deepEqual(e.state.scores,scoreboard.resultingScores);
const phase=e.state.phase, bySeat={},globalBySeat={};
for(const [seat,other] of [['player1','player2'],['player2','player1']]){
 const view=project(e.state,seat), projection={state:view,viewer:{seatKey:seat},room:{stateRevision:e.stateRevision,stateHash:e.stateHash}};
 const know=knowledgeAt(e,projection,dataset,policy.freeze.candidateVersion,policy.encoderVersion);
 verifyPpoSeatKnowledge(e,know,dataset,'closed');
 const {board,...facts}=know.observation;facts.board=undefined;
 const self=facts.sides.self,opponent=facts.sides.opponent,settlement=facts.mission.pastSettlements.find(x=>x.round===4);
 assert.equal(self.score,scoreboard.resultingScores[seat]);assert.equal(opponent.score,scoreboard.resultingScores[other]);
 assert.deepEqual(settlement,{round:4,self:self.score,opponent:opponent.score});assert.equal(opponent.ownResourceRows,null);
 const factsVector=featureVector(facts,1024),boardVector=featureVector(board,1024),global=[...factsVector,...boardVector];globalBySeat[seat]=global;
 const alternative=structuredClone(facts);alternative.sides[self.score?'self':'opponent'].score=0;
 const previous=featureVector(alternative,1024);const changed=previous.filter((v,i)=>v!==factsVector[i]).length;
 assert.ok(changed>0,'visible point did not change the facts features for '+seat);
 bySeat[seat]={ownScore:self.score,opponentScore:opponent.score,round4:settlement,opponentRosterRows:opponent.roster.length,visibleOpponentUnits:opponent.units.length,opponentPrivateResourcesHidden:true,scoreSensitiveFactsCoordinates:changed,publicKnowledgeHash:hash(know.observation),globalHash:hash(global)};
}
const observation={room:id,openingSeed:2102,candidateVersion:policy.freeze.candidateVersion,revision:e.stateRevision,state:e.stateHash,receipt:e.journalHeadHash,round:e.state.round,phase,scoreAtRevision:306,bySeat,expectedGlobalHashes:Object.fromEntries(Object.entries(globalBySeat).map(([k,v])=>[k,hash(v)])),countsAsCampaignMatch:false,trainingTruth:false};
let recorded;
for await(const line of createInterface({input:createReadStream(join(room,'samples.ndjson')),crlfDelay:Infinity})){
 const s=JSON.parse(line);if(s.stateRevision===e.stateRevision){recorded=s;break;}
}
assert.equal(recorded?.toPlay,'player2');assert.equal(recorded.stateHash,e.stateHash);
if(hash(recorded.observation.global)!==bySeat.player2.globalHash){console.log('additional legal-domain features in this position');process.exit(20);}
await fs.writeFile(join(d,'closed-player2-score-frame.public.json'),JSON.stringify(observation,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({revision:e.stateRevision,phase,bySeat}));
