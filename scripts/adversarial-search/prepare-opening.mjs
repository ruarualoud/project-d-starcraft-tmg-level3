import fs from 'node:fs';
import {createNativeContext,read,write,directory,hash} from './native-context.mjs';
import {wave3EntryPlacement} from '../support/wave3-two-scale-entries.mjs';
import {loadEntryRecipe,instantiateEntryStep} from './entry-recipe.mjs';
const c=createNativeContext();
const progressFile='tactical-prefix-progress.json';
let progress=fs.existsSync(new URL(progressFile,directory))?read(progressFile):null;
if(!progress){
  // Preserve the preparation exploration. Fork a named accepted prefix and verify every Native edge in this fresh process.
  const recipe=loadEntryRecipe(c);
  const templates=recipe.steps;
  let restored=c.initial;const prefix=[];
  for(const template of templates){
    const {owner,domain,action}=instantiateEntryStep(c,restored,template);
    const result=c.step(restored,action,template.rolls);
    prefix.push({owner,action,parameters:template.parameters,domain,rolls:template.rolls,beforeHash:hash(restored),afterHash:hash(result.state),event:result.event});
    restored=result.state;write(progressFile,{state:restored,steps:prefix});
    console.log('new version prefix',prefix.length,action.actionType);
  }
  progress={state:restored,steps:prefix};
  write('prefix-replay.public.json',{steps:prefix.length,stateHash:hash(restored),newVersionNativeReexecution:true,oldReceiptsReused:false,modelCalls:0});
}
let {state,steps}=progress;
for(let attempt=0;attempt<180;attempt++){
  const owner=c.owner(state),m=c.enumerate(state,owner);
  const enabled=m.candidates.filter(x=>x.isEnabled);
  if(state.phase==='assault'&&owner==='player1')console.log('ASSAULT MENU',JSON.stringify({finite:enabled.map(x=>[x.actionType,x.weaponName]),domains:m.parameterDomains.map(x=>[x.actionType,x.weaponName,x.parameterSchema])}));
  write('current-menu.json',{owner,round:state.round,phase:state.phase,stage:state.stage,window:state.selectedRosterActivationWindow,
    pending:state.pendingOfficialReactionWindow,candidates:enabled,parameterDomains:m.parameterDomains});
  if(state.pendingOfficialReactionWindow?.triggerKind==='before_armour_roll'&&owner==='player2'){
    write('opening.json',{id:'raynor-immortal-armour-response-v1',state,prefixSteps:steps.length,initialHash:hash(c.initial),stateHash:hash(state)});
    console.log('ROOT READY',steps.length,owner);break;
  }
  let action,parameters,domain;
  const passReaction=m.parameterDomains.find(d=>d.actionType==='pass_reaction_family_window');
  if(passReaction){domain=passReaction;parameters={};}
  const finish=m.parameterDomains.find(d=>d.actionType==='finish_activation');
  if(!domain&&finish){domain=finish;parameters={};}
  const deploy=m.parameterDomains.find(d=>d.actionType==='deploy');
  if(!domain&&deploy){domain=deploy;
    parameters=wave3EntryPlacement(deploy,deploy.constraints.entrySegments[0],0.2);
    // Single-model deployment at opposite ends of one unobstructed file.
    parameters.path[0].yMilliInches=owner==='player1'?31100:4900;
  }
  const move=m.parameterDomains.find(d=>d.actionType==='move');
  if(!domain&&move&&state.round<3){
    const piece=state.pieces.find(p=>p.id===move.pieceId),model=piece.models[0];
    domain=move;parameters={leadingModelId:model.id,path:[{xMilliInches:Math.round(model.xInches*1000),
      yMilliInches:Math.round((model.yInches+(owner==='player1'?-6:6))*1000),elevation:'ground',supportTerrainIds:[],rotationDegrees:0}],placements:[]};
  }
  const shoot=m.parameterDomains.find(d=>d.actionType==='ranged_attack'&&d.pieceId==='attacker'&&d.weaponName==='“Justice” Revolver');
  if(!domain&&shoot){domain=shoot;parameters={targetUnitId:'defender'};}
  if(domain){action=c.runtime.instantiate(state,domain,parameters).action;}
  else {
    const selected=enabled.find(x=>x.actionType==='shoot'&&x.pieceId==='attacker'&&x.weaponName==='Left Photon Disruptor')
      ||enabled.find(x=>x.actionType==='choose_first_actor'&&x.chosenFirstActorSideKey==='player1')
      ||enabled.find(x=>x.actionType==='pass_reaction_family_window')
      ||enabled.find(x=>x.actionType==='pass')||enabled[0];
    if(!selected){console.log('UNRESOLVED MENU',owner);break;}
    action=c.finite(selected);
  }
  const rolls=action.chance?Array(action.chance.count).fill(1):[];
  if(action.chance?.layout?.hit)rolls[0]=3;
  if(action.chance?.layout?.initiativePlayer1){rolls.fill(6,0,action.chance.layout.initiativePlayer1);}
  const result=c.step(state,action,rolls);
  steps.push({owner,action,parameters:parameters??null,domain:domain??null,rolls,beforeHash:hash(state),afterHash:hash(result.state),event:result.event});
  state=result.state;write(progressFile,{state,steps});
  console.log(steps.length,state.round,state.phase,action.actionType,owner);
}
