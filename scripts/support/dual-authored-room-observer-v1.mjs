import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {createStarcraftTmgLevel3HttpAdapter} from '../../packages/http-adapter/handler-v1.mjs';

// Serve an existing human-table export against the original RoomRuntime. The observer
// has no Apply, confirmation, control-lease, room-creation or Provider endpoints.
export function createDualAuthoredRoomObserverV1({root,webRoot=null,getRuntime,getPresentation=null,serveMedia=null}) {
  const adapters=new WeakMap();
  return async function observe(req,res) {
    const url=new URL(req.url,'http://127.0.0.1');
    if (serveMedia && (req.method === 'GET' || req.method === 'HEAD')
      && await serveMedia({pathname:url.pathname,method:req.method,query:url.searchParams},res)) return true;
    const presentation=/^\/starcraft-tmg-level3\/observer\/v1\/rooms\/(authored-[a-f0-9]{40})\/presentation$/.exec(url.pathname);
    if(presentation){
      const result=req.method==='GET'&&getPresentation?await getPresentation(presentation[1]):null;
      res.writeHead(req.method!=='GET'?403:result?200:404,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});
      res.end(JSON.stringify(result||{ok:false,error:req.method!=='GET'?'OBSERVER_READ_ONLY':'ROOM_NOT_FOUND'}));return true;
    }
    const revision=/^\/starcraft-tmg-level3\/product\/v1\/rooms\/(authored-[a-f0-9]{40})\/revision$/.exec(url.pathname);
    if (revision && req.method === 'GET' && getPresentation) {
      const result = await getPresentation(revision[1]);
      res.writeHead(result ? 200 : 404, {'content-type':'application/json; charset=utf-8','cache-control':'no-store'});
      res.end(JSON.stringify(result
        ? {ok:true,roomId:result.roomId,stateRevision:result.stateRevision,stateHash:result.stateHash}
        : {ok:false,error:'ROOM_NOT_FOUND'}));
      return true;
    }
    const match=/^\/starcraft-tmg-level3\/api\/v1\/rooms\/(authored-[a-f0-9]{40})(?:\/([^/]+))?$/.exec(url.pathname);
    if(match){
      const allowed=req.method==='GET'&&(!match[2]||['workbench','historical-rules','character-presentation'].includes(match[2]))
        ||req.method==='POST'&&['legal-space','model-los','combat-timeline'].includes(match[2]);
      const runtime=getRuntime(match[1]);
      if(!allowed||!runtime){res.writeHead(allowed?404:403,{'content-type':'application/json'});res.end(JSON.stringify({ok:false,error:allowed?'ROOM_NOT_FOUND':'OBSERVER_READ_ONLY'}));return true;}
      if(!adapters.has(runtime))adapters.set(runtime,createStarcraftTmgLevel3HttpAdapter({roomRuntime:runtime}));
      let body={};
      if(req.method==='POST'){
        let text='';for await(const chunk of req){text+=chunk;if(text.length>262144)throw Error('OBSERVER_BODY_TOO_LARGE');}
        if(text)body=JSON.parse(text);
      }
      const result=await adapters.get(runtime).handle({method:req.method,pathname:url.pathname,headers:{},query:url.searchParams,body});
      res.writeHead(result.status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});
      res.end(JSON.stringify(result.response));return true;
    }
    if(url.pathname.startsWith('/starcraft-tmg-level3/api/') || url.pathname.startsWith('/starcraft-tmg-level3/product/')){
      res.writeHead(403,{'content-type':'application/json'});res.end('{"ok":false,"error":"OBSERVER_READ_ONLY"}');return true;
    }
    const staticPath=decodeURIComponent(url.pathname).replace(/^\/+/, '');
    if(staticPath.split('/').includes('..') || staticPath.includes('\\'))return false;
    if(webRoot && req.method==='GET' && !staticPath.startsWith('assets/client/')){
      let relative=staticPath;
      if(!relative)relative='index.html';
      if(/^room\/authored-[a-f0-9]{40}\/?$/.test(relative))relative='room/[roomId].html';
      else if(!path.extname(relative))relative+='.html';
      const filename=path.resolve(webRoot,relative);
      if(filename.startsWith(webRoot+path.sep)){
        const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon','.ttf':'font/ttf','.woff':'font/woff','.woff2':'font/woff2','.mp3':'audio/mpeg','.ogg':'audio/ogg','.mp4':'video/mp4'};
        if(types[path.extname(filename)]){
          try{const bytes=await readFile(filename);res.writeHead(200,{'content-type':types[path.extname(filename)],'cache-control':'no-store'});res.end(bytes);return true;}
          catch(error){
            if(error.code!=='ENOENT')throw error;
            if(relative==='room/[roomId].html'||relative==='match.html'){
              const bytes=await readFile(path.join(webRoot,'index.html'));
              res.writeHead(200,{'content-type':types['.html'],'cache-control':'no-store'});res.end(bytes);return true;
            }
          }
        }
      }
    }
    const relative=staticPath, filename=path.resolve(root,relative);
    const staticAllowed=req.method==='GET'&&filename.startsWith(root+path.sep)
      &&(/^(apps\/starcraft-tmg-battle-lab|packages|content)\/.+\.(html|css|mjs|json)$/.test(relative)||relative.startsWith('assets/client/'));
    if(!staticAllowed)return false;
    const types={'.json':'application/json; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.ogg':'audio/ogg','.mp3':'audio/mpeg','.mp4':'video/mp4'};
    try{const bytes=await readFile(filename);res.writeHead(200,{'content-type':types[path.extname(filename)]||'application/octet-stream','cache-control':'no-store'});res.end(bytes);}
    catch(error){if(error.code!=='ENOENT')throw error;res.writeHead(404);res.end();}
    return true;
  };
}
