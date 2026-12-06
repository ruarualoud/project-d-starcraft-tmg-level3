import fs from 'node:fs';
import {read} from '../../fixture.mjs';
import {assemble} from './split.mjs';
import {judge} from './validate.mjs';
const slot=process.argv[2],dir=import.meta.dirname+'/';
const p=read(dir+slot+'.prompt.json'),r=read(dir+slot+'.response.json'),call=r.output.providerTurn.toolCalls[0];
let raw;
if(call.name==='submit_planning')raw=call.arguments;
if(call.name==='complete_current_plan'){
 const choiceCall=p.agentLoop.continuationMessages.flatMap(m=>m.tool_calls??[]).findLast(t=>t.function.name==='choose_current_action');
 raw=assemble(JSON.parse(choiceCall.function.arguments),call.arguments);
}
if(raw){
 fs.writeFileSync(dir+slot+'.plan.json',JSON.stringify(raw));
 const result=judge(raw,p);fs.writeFileSync(dir+slot+'.grade.json',JSON.stringify(result,null,2));const {actual,...summary}=result;console.log(JSON.stringify(summary));
}else console.log(call.name,call.name==='query_spatial_rules'?call.arguments.queryKind:'');
