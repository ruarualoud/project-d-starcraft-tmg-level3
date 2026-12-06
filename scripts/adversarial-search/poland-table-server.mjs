import http from 'node:http';
import fs from 'node:fs/promises';
import {Worker} from 'node:worker_threads';
import {randomUUID} from 'node:crypto';

const port=Number(process.argv[2]??18944),host='127.0.0.1',origin='http://'+host+':'+port;
const app=new URL('../../apps/starcraft-tmg-battle-lab/',import.meta.url);
const files=/^\/(?:search-(?:replay(?:-data|-media)?|budget(?:-data)?)\.(?:html|js|css)|live-table\.(?:js|css)|search-replay-media\/[a-f0-9]{64}\.webp)$/;
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',webp:'image/webp'};
let worker;const pending=new Map();
function dispatch(input){
  if(!worker){
    const w=new Worker(new URL('./poland-table-worker.mjs',import.meta.url));worker=w;
    const fail=err=>{if(worker!==w)return;worker=null;for(const p of pending.values())p.reject(err);pending.clear();};
    w.on('message',({id,result,error})=>{const p=pending.get(id);if(!p)return;pending.delete(id);error?p.reject(Error(error)):p.resolve(result);});
    w.on('error',fail);w.on('exit',()=>fail(Error('本地裁判已退出，请重试')));
  }
  if(pending.size>=12)throw Error('本地裁判忙，请稍后重试');
  const id=randomUUID();return new Promise((resolve,reject)=>{pending.set(id,{resolve,reject});worker.postMessage({id,input});});
}
const server=http.createServer(async(req,res)=>{
  const end=(s,body,type='application/json; charset=utf-8')=>{res.writeHead(s,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(body);};
  try{
    if(req.headers.host!==host+':'+port)return end(403,'{}');
    const url=new URL(req.url,origin);
    if(req.method==='POST'&&url.pathname==='/table-api'){
      if(req.headers.origin!==origin||!req.headers['content-type']?.startsWith('application/json'))return end(403,'{}');
      let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>96000)return end(413,'{}');}
      const input=JSON.parse(body);if(!input||typeof input!=='object')return end(400,'{}');
      return end(200,JSON.stringify(await dispatch(input)));
    }
    if(req.method!=='GET')return end(405,'{}');
    if(url.pathname==='/'){res.writeHead(302,{Location:'/search-replay.html?play=1'});return res.end();}
    if(!files.test(url.pathname))return end(404,'{}');
    return end(200,await fs.readFile(new URL(url.pathname.slice(1),app)),types[url.pathname.split('.').at(-1)]);
  }catch(e){return end(422,JSON.stringify({error:e.message}));}
});
server.listen(port,host,()=>console.log('可操作战桌 '+origin+'/search-replay.html?play=1'));
