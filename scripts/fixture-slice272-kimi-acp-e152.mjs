import fs from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline';
const dir=process.cwd(),indexFile=path.join(dir,'fake-index.json');
let sessions=[];try{sessions=JSON.parse(await fs.readFile(indexFile,'utf8'));}catch{}
if(process.argv[2]==='session'){console.log(JSON.stringify(sessions));process.exit(0);}
const send=v=>process.stdout.write(JSON.stringify(v)+'\n');
for await(const line of readline.createInterface({input:process.stdin})){
 const m=JSON.parse(line);
 if(m.method==='initialize')send({jsonrpc:'2.0',id:m.id,result:{protocolVersion:1,agentInfo:{name:'offline-acp-fixture',version:'1'}}});
 else if(m.method==='session/new'){
  const id='offline-'+(sessions.length+1),sessionDir=path.join(dir,id);
  await fs.mkdir(sessionDir+'/agents/main',{recursive:true});
  const profile=await fs.readFile(dir+'/.kimi-code/agents/agent.md','utf8');
  await fs.writeFile(sessionDir+'/agents/main/wire.jsonl',JSON.stringify({type:'profile.bind',modelAlias:'kimi-code/k3',profileName:'agent',systemPrompt:profile,activeToolNames:[],subagents:[]})+'\n');
  sessions.push({id,sessionDir,workDir:dir});await fs.writeFile(indexFile,JSON.stringify(sessions));
  send({jsonrpc:'2.0',id:m.id,result:{sessionId:id}});
 }else if(m.method==='session/prompt'){
  await fs.appendFile(dir+'/fake-prompts.jsonl',JSON.stringify(m.params)+'\n');
  if(await fs.access(path.join(dir,'../fake-timeout')).then(()=>true,()=>false))continue;
   // E210 reproduces a completed public reply that is not JSON. Other saved
   // cases keep their original JSON fixture; no Provider or Native is invoked.
   let text;
   try{text=await fs.readFile(path.join(dir,'../fake-output.txt'),'utf8');}
   catch(error){if(error.code!=='ENOENT')throw error;
    text=JSON.stringify(JSON.parse(await fs.readFile(path.join(dir,'../fake-output.json'),'utf8')));}
  send({jsonrpc:'2.0',method:'session/update',params:{sessionId:m.params.sessionId,
    update:{sessionUpdate:'agent_message_chunk',content:{type:'text',text}}}});
  const row=sessions.find(s=>s.id===m.params.sessionId);
  await fs.appendFile(row.sessionDir+'/agents/main/wire.jsonl',[{type:'llm.request'},{type:'usage.record',usage:{inputOther:3,output:1}},{type:'turn.ended',reason:'completed'},{type:'agent.turn.ended',outcome:'completed'},{type:'prompt.completed',reason:'completed'}].map(JSON.stringify).join('\n')+'\n');
  send({jsonrpc:'2.0',id:m.id,result:{stopReason:'end_turn'}});
 }else if(m.id!==undefined)send({jsonrpc:'2.0',id:m.id,result:{}});
}
