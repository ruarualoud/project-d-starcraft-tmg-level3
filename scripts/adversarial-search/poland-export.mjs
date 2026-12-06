import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {out,read,frame} from './poland-runtime.mjs';
const {source:boundSource,audit}=read('input.json');
const source=JSON.parse(fs.readFileSync(new URL('../../content/adversarial-search/poland-r1.json',import.meta.url)));
for(const side of Object.keys(audit)){
  for(const field of ['name','url','faction','units','cards','assets']){
    assert.deepEqual(source.sides[side][field],boundSource.sides[side][field],'Roster source changed: '+side+' '+field);
  }
}
const initial=read('initial.json'), first=frame(initial), s=initial.state;
const partial=process.argv.includes('--in-progress');
const exists=file=>fs.existsSync(new URL(file,out));
const match=partial&&!exists('match.public.json')?{steps:read('head.json').stateRevision}:read('match.public.json');
const replay=partial&&!exists('replay.public.json')?null:read('replay.public.json');
if(!partial){
  assert.equal(match.finalHash,replay.finalHash);
  assert.equal(match.steps,replay.verified);
}
const keys=['deployment','attack','late'].filter(k=>!partial||exists(k+'-analysis.public.json')).map(k=>read(k+'-analysis.public.json'));
const changes=[];
let previous=first;
for(let i=1;i<=match.steps;i++){
  const {public:row,frame:f,receipt}=read('steps/'+i+'.json');
  const casualty=row.events.find(e=>e.type==='ranged_defender_casualty_selection_resolved');
  const displayType=casualty?'choose_defender_casualties':row.type;
  const path=receipt.proposal?.parameters?.path?.map(p=>[p.xMilliInches/1000,p.yMilliInches/1000]);
  const pieces=f.pieces.filter((p,j)=>JSON.stringify(p)!==JSON.stringify(previous.pieces[j]));
  changes.push({rev:i,side:row.side,type:displayType,menuType:row.type,executedType:receipt.action.actionType,
    actor:casualty?.targetPieceId??row.actor,target:row.target,weapon:row.weapon,
    first:receipt.action.chosenFirstActorSideKey,ability:receipt.action.abilityName??receipt.action.sourceAction?.abilityName,
    path,point:path?.at(-1),
    round:row.round,phase:row.phase,rolls:row.rolls,events:row.events.map(e=>e.type),
    points:row.events.find(e=>e.type==='mission_victory_points_scored')?.breakdowns,
    combat:row.events.filter(e=>e.type==='ranged_attack'||e.type==='melee_attack').map(e=>({
      actor:e.pieceId,target:e.targetId,weapon:e.weaponName,hits:e.stages?.hit?.hits,
      damage:e.stages?.damage?.totalDamage,removed:e.casualtyModelIds?.length,models:e.casualtyModelIds,destroyed:e.targetDestroyed
    })),
    frame:{r:f.r,round:f.round,phase:f.phase,scores:f.scores,terminal:f.terminal,winner:f.winner,reason:f.reason,
      hash:f.hash, markers:f.markers,pieces}});
  previous=f;
}
for(const key of keys){
  assert.equal(key.hash,key.rev?changes[key.rev-1].frame.hash:first.hash);
  for(const option of key.options)option.played=option.hash===changes[key.rev]?.frame.hash;
  const report='kit-'+key.mode+'.public.json';
  if(!partial||exists(report)){
    const kit=read(report), journal=read(key.mode+'-branch-journal.json');
    const digest=createHash('sha256').update(JSON.stringify(journal.map(r=>r.journalHash))).digest('hex');
    if(digest!==kit.journalDigest){assert.ok(partial,'Branch proof out of date');continue;}
    const decode=interval=>interval.map(f=>{const [n,d]=f.split('/').map(Number);return n/d;});
    assert.equal(kit.root,key.hash);
    key.solver={verified:kit.verifiedReceipts,states:kit.states,bounds:decode(kit.interval),missing:kit.missing,
      opposing:kit.opposingInterval?decode(kit.opposingInterval):null,
      reverse:kit.reverse?{predecessors:kit.reverse.operators,verified:kit.reverse.witness?.length??0}:null,
      opposingReverse:kit.opposingReverse?{predecessors:kit.opposingReverse.operators,verified:kit.opposingReverse.witness?.length??0}:null};
    for(const option of key.options){
      const receipt=journal.find(r=>r.preStateHash===key.hash&&r.postStateHash===option.hash);
      assert.ok(receipt);
      const rootChoice=kit.rootChoices.find(c=>c.action===receipt.proposalHash);
      assert.ok(rootChoice);
      const range=decode(rootChoice.interval);
      option.bounds=[Math.max(range[0],option.bounds[0]),Math.min(range[1],option.bounds[1])];
      assert.ok(option.bounds[0]<=option.bounds[1]);
      for(const reply of option.replies.filter(r=>r.sample)){
        let target=reply.sample.hash;
        const subsequent=[];
        while(target!==reply.hash){
          const edge=journal.find(r=>r.postStateHash===target);
          assert.ok(edge&&subsequent.length<journal.length,'Missing sampled continuation');
          subsequent.unshift(edge);
          target=edge.preStateHash;
        }
        reply.sample.rolls=[...(reply.rolls??[]),...subsequent.flatMap(e=>e.chanceReveal?.reveals?.map(r=>r.outcome)??[])];
      }
    }
  }
}
const board={width:s.board.widthInches,height:s.board.heightInches,map:s.board.scenarioMapName,
  mission:s.selectedMission.profile.name,terrain:s.board.terrain.map(t=>({name:t.name,kind:t.terrainKind,tier:t.heightTier,footprint:t.footprint})),
  objectives:Object.fromEntries(s.board.missionMarkers.map(m=>[m.id,{number:m.number,diameter:m.diameterInches}])),
  contours:Object.fromEntries(s.pieces.flatMap(p=>{
    const geometry=s.officialModelBaseGeometryDataBundle.profiles.find(g=>g.recordKey===p.officialUnitRecordKey);
    return geometry?.localVerticesMilliInches?[[p.id,geometry.localVerticesMilliInches.map(v=>[v.xMilliInches/1000,v.yMilliInches/1000])]]:[];
  })),
  edges:s.officialDeploymentGeometryBinding.entryEdgesByPlayer};
const catalog=s.officialActionRouteCatalogue, scene=read('binding/scope.json').scenario;
const coverage={scope:scene.abilityScope,admitted:scene.fullMatchAdmission,counts:catalog.routeStatusCounts,
  units:Object.fromEntries(catalog.units.map(u=>[u.pieceId,u.routes.filter(r=>r.routeStatus==='unsupported_explicit').map(r=>r.featureName)]))};
const regression=exists('match-regression.public.json')?read('match-regression.public.json'):null;
if(!partial){
  assert.equal(regression?.root,match.initialHash);assert.equal(regression?.terminal,match.finalHash);
  assert.equal(regression?.verified,replay.verified);
}
const data={partial,source,audit,match,replay,board,coverage,keys,first,changes,regression};
const file=new URL('../../apps/starcraft-tmg-battle-lab/search-replay-data.js',import.meta.url);
const temporary=new URL('search-replay-data.'+process.pid+'.writing',file);
fs.writeFileSync(temporary,'globalThis.polandReplay = '+JSON.stringify(data).replaceAll('<','\\u003c')+';\n');
fs.renameSync(temporary,file);
console.log('Exported',changes.length,'steps and',keys.length,'decision points');
