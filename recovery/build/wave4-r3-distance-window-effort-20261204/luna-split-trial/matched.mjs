import {read} from '../../fixture.mjs';
import {base,afterRead,matchedSelect,finishPrompt} from './split.mjs';
import {invoice} from './wire.mjs';
const r=(name)=>read(new URL('./'+name+'.json',import.meta.url));
let stage=process.argv[2], prompt;
if(['split-matched-finish','split-projected-finish'].includes(stage)){
 const first=stage.replace('finish','first');const c=r(first+'.response').output.providerTurn.toolCalls[0];prompt=finishPrompt(r(first+'.prompt'),c);
}else{
 const call=r('full-first.response').output.providerTurn.toolCalls[0];
 const after=afterRead(base,call,r('full-first.query'),stage.includes('projected')?r('full-first.projected'):r('full-first.query'));
 prompt=stage.startsWith('full-')?after:matchedSelect(after);
}
const res=await invoice(prompt,stage);
console.log(res.output.providerTurn.toolCalls.map(t=>t.name));
