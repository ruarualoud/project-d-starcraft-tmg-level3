import http from 'node:http';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const root=path.resolve('.worktrees/wave3-playtest/starcraft-tmg-level3');
const {createDualAuthoredRoomObserverV1}=await import(pathToFileURL(path.join(root,'scripts/support/dual-authored-room-observer-v1.mjs')));
const handler=createDualAuthoredRoomObserverV1({root,webRoot:process.argv[2],getRuntime:()=>null});
const server=http.createServer(async(req,res)=>{
  if(!await handler(req,res)){res.writeHead(404);res.end();}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
console.log('http://127.0.0.1:'+server.address().port);
