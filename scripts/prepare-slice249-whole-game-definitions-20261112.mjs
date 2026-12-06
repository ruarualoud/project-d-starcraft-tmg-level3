import fs from 'node:fs/promises';import path from 'node:path';import zlib from 'node:zlib';import {createHash} from 'node:crypto';
import {assertPostgameLearningSourcePartitionV1} from '../packages/strategy-skills/postgame-learning-source-partition-v1.mjs';
import {POSTGAME_METHOD_STAGES_V1} from '../packages/strategy-skills/postgame-learning-product-v1.mjs';
import {projectWholeGameLearningOverviewV1} from '../packages/strategy-skills/postgame-whole-game-evidence-v1.mjs';
const json=async p=>JSON.parse(await fs.readFile(p));const out=path.resolve(process.argv[2]),base=path.resolve('build/ticket-23-slice-249-three-goals-20261111');
const game=JSON.parse(zlib.gunzipSync(await fs.readFile(out+'/whole-games-final/daybreak.json.gz')));
const rw=await json(base+'/RW/definition.json'),rmv=await json(base+'/RMV/definition.json'),trainingSource=rw.evaluation.player1.cases[0].source;
const heldout=rmv.training.player1.memento2.cases[0].source;
const roundHistory={};const prefix=game.lineageSources[0].directory,continued=game.source.directory;
const actions=[...(await fs.readFile(prefix+'/actions.ndjson','utf8')).trim().split('\n').map(JSON.parse).filter(a=>a.postStateRevision<=114).map(a=>({...a,directory:prefix})),...(await fs.readFile(continued+'/actions.ndjson','utf8')).trim().split('\n').map(JSON.parse).map(a=>({...a,directory:continued}))];
await fs.mkdir(out+'/registered',{recursive:true});
for(const round of game.rounds){
 const file=out+'/registered/daybreak-round-'+round.round+'.json';const rows=game.timeline.filter(t=>round.actionHandles.includes(t.handle));
 const raw=JSON.stringify({schemaVersion:'whole_game_round_history_v1',gameId:game.id,round:round.round,mission:game.mission,factionBySeat:game.factionBySeat,observations:rows,authority:'saved_native_facts_and_labelled_public_intentions',limits:game.knownEngineeringIssues});await fs.writeFile(file,raw);
 const selected=actions.find(a=>a.receiptHash===rows.at(-1).source.journalHash);const png=selected?.boardScreenshot;
 let image;if(png){const fileName=path.isAbsolute(png)?png:path.resolve(selected.directory,png);const bytes=await fs.readFile(fileName);image={file:fileName,sha256:createHash('sha256').update(bytes).digest('hex'),mimeType:'image/png'};}
 roundHistory[round.round]={file,sha256:createHash('sha256').update(raw).digest('hex'),...(image?{image}:{}),imageMeaning:'End of this observed historical round; not the experiment start.'};
}
const summary=[];
for(const route of (process.argv[3]?process.argv[3].split(','):['RW','RS','RMV'])){
 const d=await json(base+'/'+route+'/definition.json');d.id='whole-game-'+route+'-20261112-v1';d.label='完整Daybreak五回合学习 / '+route;
 d.learningContext={schemaVersion:'postgame_learning_context_v1',objectives:d.learningContext.objectives,developmentFeedback:[],wholeGames:[game]};
 d.mapTaskDomain.purpose='Learn Daybreak complete game; Daelaam may select development candidates; known-enemy scene remains unread independent final evaluation.';
 for(const seat of ['player1','player2']){
  d.evaluation[seat].cases=[{id:'unread-known-r3',source:heldout}];d.evaluation[seat].horizon={kind:'round_end',maxActions:220};d.evaluation[seat].discoveryGroups=['daybreak-v4-20261110','daelaam-v4-20261110','daybreak'];
  if(d.developmentCycles){d.developmentCycles[seat].cases=[{id:'daybreak-r3-corrected-code-development',source:trainingSource}];d.developmentCycles[seat].horizon={kind:'round_end',maxActions:220};}
  const t=d.training[seat];
  if(t.wiki){t.wiki.episodes=[];t.wiki.episodeSources={};}
  if(t.skillopt){const old=t.skillopt.cases.find(c=>c.split==='train'),cfg=t.skillopt.caseRegistry[old.id];delete t.skillopt.caseRegistry[old.id];const id='daybreak-r3-development';t.skillopt.cases=t.skillopt.cases.map(c=>c.split==='train'?{...c,id,ancestorGroup:trainingSource.ancestryGroup,sourceRef:trainingSource.ref}:c);t.skillopt.caseRegistry[id]={...cfg,source:trainingSource,horizon:{kind:'round_end',maxActions:220},taskDescription:'在完整历史背景下执行R3剩余合法行动至计分；有限样本，不预设进攻/防守答案。'};}
  if(t.memento2){t.memento2.cases=[{id:'daybreak-r3-continuous-memory',source:trainingSource}];t.memento2.trajectory={kind:'decision_intervals_v1',maxActions:220,horizon:'round_end'};}
  if(t.vista){const template=Object.values(t.vista.sources)[0];t.vista.development=game.rounds.map(r=>({handle:'daybreak-round-'+r.round,label:'完整历史第'+r.round+'回合；图像为回合末'+(r.round===3?'；可在R3起点进行对照实验':''),ancestryGroup:trainingSource.ancestryGroup,canExplore:r.round===3}));t.vista.sources=Object.fromEntries(t.vista.development.map((row,i)=>[row.handle,{...template,ancestryGroup:row.ancestryGroup,history:roundHistory[i+1],experiment:{...template.experiment,source:trainingSource,horizon:{kind:'round_end',maxActions:220}}}]));}
 }
 const partition=assertPostgameLearningSourcePartitionV1(d,POSTGAME_METHOD_STAGES_V1[route]);await fs.writeFile(out+'/registered/definition-'+route+'.json',JSON.stringify(d));summary.push({route,id:d.id,wholeGameActions:game.timeline.length,discoveryGroups:partition.discoveryGroups,finalEvaluation:heldout.ref,configurationOnly:true});
}
await fs.writeFile(out+'/registered/summary.json',JSON.stringify(summary,null,2));console.log(JSON.stringify(summary));
