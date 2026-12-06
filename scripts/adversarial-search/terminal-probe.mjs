import fs from 'node:fs';
import {createNativeContext,read,write,directory,hash} from './native-context.mjs';
const c=createNativeContext();
const prefix=read('tactical-prefix-progress.json');
const saved=fs.existsSync(new URL('terminal-progress.json',directory))?read('terminal-progress.json'):
  {state:prefix.state,steps:[],sourcePrefixSteps:prefix.steps.length};
let {state,steps}=saved;
for(let i=0;i<150;i++){
  if(state.gameOver||state.terminal){
    write('native-terminal.public.json',{state,sourcePrefixSteps:saved.sourcePrefixSteps,steps,stateHash:hash(state),
      terminal:c.enumerate(state,state.firstPlayerSideKey).terminal,modelCalls:0});
    console.log('REAL MATCH TERMINAL',state.round,state.winner,state.terminalReason);break;
  }
  const side=c.owner(state),menu=c.enumerate(state,side);
  const selected=menu.candidates.find(a=>a.isEnabled&&a.actionType==='choose_first_actor'&&a.chosenFirstActorSideKey==='player1')
    ||menu.candidates.find(a=>a.isEnabled&&a.actionType==='pass')||menu.candidates.find(a=>a.isEnabled);
  const finish=menu.parameterDomains.find(d=>d.actionType==='pass_reaction_family_window')
    ||menu.parameterDomains.find(d=>d.actionType==='finish_activation');
  if(!selected&&!finish)throw Error('NONTERMINAL_WITHOUT_FINITE_CONTINUATION');
  const action=selected?c.finite(selected):c.runtime.instantiate(state,finish,{}, {matchBinding:c.matchBinding}).action;
  const rolls=action.chance?Array(action.chance.count).fill(1):[];
  if(action.chance?.layout?.initiativePlayer1)rolls.fill(6,0,action.chance.layout.initiativePlayer1);
  const result=c.step(state,action,rolls);
  steps.push({side,action,rolls,beforeHash:hash(state),afterHash:hash(result.state),event:result.event});state=result.state;
  write('terminal-progress.json',{state,steps,sourcePrefixSteps:saved.sourcePrefixSteps});
  console.log('terminal probe',steps.length,state.round,action.actionType);
}
