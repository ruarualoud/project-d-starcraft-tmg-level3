import fs from 'node:fs/promises';import path from 'node:path';import zlib from 'node:zlib';import {createHash} from 'node:crypto';import {DatabaseSync} from 'node:sqlite';import assert from 'node:assert/strict';
import {seal} from '../packages/skill-production/common.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {compilePostgameEnvironmentFactsV1} from '../packages/strategy-skills/postgame-environment-facts-v1.mjs';
import {assertPostgameWholeGameEvidenceV1,projectWholeGameLearningOverviewV1} from '../packages/strategy-skills/postgame-whole-game-evidence-v1.mjs';
import {normalizePostgameLearningContextV1} from '../packages/strategy-skills/postgame-development-feedback-v1.mjs';
const root=path.resolve(process.argv[2]),out=root+'/registered';await fs.mkdir(out,{recursive:true});
const read=async f=>JSON.parse(await fs.readFile(f,'utf8')),copy=structuredClone;
const originals=Object.fromEntries(await Promise.all(['RW','RS','RMV'].map(async r=>[r,await read('build/ticket-23-slice-249-whole-game-20261111/registered/definition-'+r+'.json')])));
const registry=originals.RS.training.player1.skillopt.caseRegistry;
const scenes={daelaam:registry['daelaam-r4-transfer-validation'].source,daybreak:registry['daybreak-r3-development'].source};
const battles=(await read('output/pdf/2026-11-11-battle-reports/战报核对数据.json')).battles;
const games={},histories={},summary=[];
for(const name of ['daelaam','daybreak']){
 const game=JSON.parse(zlib.gunzipSync(await fs.readFile(root+'/paged-materials-v2/'+name+'.json.gz')));
 const b=Object.entries(battles).find(([id])=>id.toLowerCase()===name)[1];
 const privateOwner=await read(b.prefixDirectory+'/runner-private.json');const db=new DatabaseSync(b.prefixDirectory+'/room.sqlite',{readOnly:true});
 const row=db.prepare('select * from sc_checkpoints order by state_revision limit 1').get();db.close();
 const codec=createStarcraftTmgPrivatePayloadCodec({key:privateOwner.storeEncryptionKeyBase64,keyId:JSON.parse(row.checkpoint_cipher).keyId,cacheAggregatePayloads:false});
 const initial=codec.decode(row.checkpoint_cipher,'room:'+row.room_id+':checkpoint:'+row.state_revision).state;
 const facts=compilePostgameEnvironmentFactsV1(initial);assert.equal(facts.terrainCount,initial.board.terrain.length);
 assert.equal(facts.terrainGroups.reduce((n,g)=>n+g.cells.length,0),facts.terrainCount);
 assert(facts.unitProfiles.every(p=>p.unitName||p.name));
 const {hash:oldHash,...body}=game;games[name]=seal({...body,environmentFacts:facts,timeline:game.timeline.map(t=>({...t,...(t.publicDecisionTrace?{publicDecisionTrace:{...t.publicDecisionTrace,queryResultAvailability:'selected_recorded_queries_available_as_separate_research_pages'}}:{})}))});
 assertPostgameWholeGameEvidenceV1(games[name]);
 await fs.writeFile(out+'/'+name+'-evidence.json.gz',zlib.gzipSync(JSON.stringify(games[name])));
 histories[name]={};
 for(const round of games[name].rounds){
  const overview=projectWholeGameLearningOverviewV1(games[name]);const handles=new Set(round.actionHandles);
  const history={...overview,timeline:overview.timeline.filter(t=>handles.has(t.handle)),readingBatch:{round:round.round,partOfSameGame:true}};
  const file=out+'/'+name+'-round-'+round.round+'.json',bytes=JSON.stringify(history);await fs.writeFile(file,bytes);
  const picture=b.rounds.find(r=>r.round===round.round)?.endScreenshot;assert(picture,'Actual round screenshot required');
  const pixels=await fs.readFile(picture);const imageRef={file:picture,sha256:createHash('sha256').update(pixels).digest('hex'),mimeType:'image/png'};
  histories[name][round.round]={file,sha256:createHash('sha256').update(bytes).digest('hex'),...(imageRef?{image:imageRef}:{})};
 }
}
for(const name of ['daelaam','daybreak'])for(const route of ['RW','RS','RMV']){
 const other=name==='daelaam'?'daybreak':'daelaam',d=copy(originals[route]),group=scenes[name].ancestryGroup;
 d.id='autonomous-'+name+'-'+route+'-20261112-v1';d.label='开放复盘 '+name+' '+route;d.learningRounds=1;delete d.developmentCycles;
 d.learningContext=normalizePostgameLearningContextV1({schemaVersion:'postgame_learning_context_v1',discoveryMode:'autonomous_patterns_v1',wholeGames:[games[name]],developmentFeedback:[]});
 d.mapTaskDomain={purpose:'One complete game for discovery, the other for transfer selection, known-enemy for unread final evaluation. Different matchups are a transfer test, not same-matchup proof.',sources:[scenes[name],scenes[other],d.evaluation.player1.cases[0].source].map(s=>({ref:s.ref,stateHash:s.stateHash,ancestryGroup:s.ancestryGroup}))};
 for(const seat of ['player1','player2']){
  d.evaluation[seat].discoveryGroups=[group,scenes[other].ancestryGroup,name];
  d.evaluation[seat].seeds=['autonomous-final-20261112-1','autonomous-final-20261112-2'];
  d.evaluation[seat].purpose='Frozen final round window; require relevant decision coverage and strict Native score improvement. Report both-side losses and score changes; this is not a population win-rate claim.';
  const c=d.training[seat];
  if(c.wiki){c.wiki.episodes=[];c.wiki.episodeSources={};}
  if(c.skillopt){const s=c.skillopt;s.strategyDocumentMode='full_strategy_v2';s.config={...s.config,num_epochs:2,gate_metric:'soft'};
   s.cases=[{id:name+'-development',split:'train',ancestorGroup:group,sourceRef:scenes[name].ref},{id:other+'-transfer',split:'val',ancestorGroup:scenes[other].ancestryGroup,sourceRef:scenes[other].ref}];
   s.caseRegistry=Object.fromEntries(s.cases.map(c=>[c.id,{split:c.split,source:scenes[c.split==='train'?name:other],horizon:{kind:'round_end',maxActions:220},metric:{kind:'window_target',field:'score',relativeToInitial:true,direction:'increase',threshold:1,softLower:0,softUpper:100},taskDescription:'Execute the remaining round under the frozen Rules. Discover useful decisions from observed outcomes yourself. Score is a measured signal; explain both sides and limits. Different-game validation is transfer evidence only. No required tactic or research topic.'}]));
  }
  if(c.memento2)c.memento2.cases=[{id:name+'-continuous-memory',source:scenes[name]}];
  if(c.vista){const v=c.vista,playable=name==='daelaam'?4:3;
   const template=Object.values(v.sources)[0].experiment;
   v.development=games[name].rounds.map(r=>({handle:name+'-round-'+r.round,label:'完整历史第'+r.round+'回合'+(r.round===playable?'；可在已核验回合起点做对照':''),ancestryGroup:group,canExplore:r.round===playable}));
   v.sources=Object.fromEntries(v.development.map(p=>[p.handle,{ancestryGroup:group,history:histories[name][Number(p.handle.split('-').at(-1))],...(p.canExplore?{experiment:{...copy(template),source:scenes[name]}}:{})}]));
   v.evaluation.cases=[{id:other+'-transfer',source:scenes[other]}];v.evaluation.discoveryGroups=[group,name];v.evaluation.purpose='Frozen other-game transfer selection; no claim of same-matchup superiority.';
  }
 }
 await fs.writeFile(out+'/definition-'+name+'-'+route+'.json',JSON.stringify(d));
 summary.push({id:d.id,route,trainingGame:name,actions:games[name].timeline.length,transferGame:other,finalGame:'known-enemy',mode:d.learningContext.discoveryMode,topicQuestions:d.learningContext.objectives.length,queryRoots:games[name].toolEvidence.filter(q=>q.root).length,terrain:games[name].environmentFacts.terrainCount,terrainGroups:games[name].environmentFacts.terrainGroups.length});
}
await fs.writeFile(out+'/manifest.json',JSON.stringify({status:'registered_not_started',studies:summary,limitation:'Only two historical games; this is a small-data game-domain adaptation, not a replication of the paper benchmark or its four-task minimum. Validation feedback cannot prove broad tactical superiority.'},null,2));console.log(JSON.stringify(summary));
