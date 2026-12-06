import assert from 'node:assert/strict';
import {compilePregameNativeChanceOutcomeV1} from '../../packages/roster-strategist/pregame-native-chance-input-v1.mjs';

export function facesFromRecordedRoll(spec,observed,index){
  const {count,faces}=spec,total=faces**count;
  assert(spec.kind==='fixed_roll_sequence'&&Number.isSafeInteger(total)&&faces>1);
  assert(observed.length===count&&observed.every(x=>Number.isSafeInteger(x)&&x>=1&&x<=faces));
  assert(Number.isSafeInteger(index)&&index>=0&&index<total);
  let ordinal=(observed.reduce((n,face)=>n*faces+face-1,0)+index)%total;
  return Array.from({length:count},()=>{const face=ordinal%faces+1;ordinal=Math.floor(ordinal/faces);return face;}).reverse();
}
export function applyConditionalRoll(room,env,action,spec,faces){
  const dice=compilePregameNativeChanceOutcomeV1({chanceReveals:faces},spec);
  const applied=room.runtime.apply(env.state,action,{...dice,matchBinding:env.matchBinding,postRevision:env.stateRevision+1});
  assert(applied.ok,JSON.stringify(applied.error??applied.reason));return applied;
}
