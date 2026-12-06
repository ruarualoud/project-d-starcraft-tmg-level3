import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {setTimeout as wait} from 'node:timers/promises';
const watch=import.meta.dirname,out=path.join(watch,'phase-export');
const read=async n=>JSON.parse(await fs.readFile(path.join(watch,n)));
const records=await read('screenshots.public.json').catch(e=>{if(e.code!=='ENOENT')throw e;return [];});
async function add(row){records.push(row);const p=path.join(watch,'screenshots.public.json');await fs.writeFile(p+'.tmp',JSON.stringify(records,null,2));await fs.rename(p+'.tmp',p);}
const phase={start_of_round:'轮初',movement:'移动',assault:'突击',combat:'战斗',cleanup:'清理'};
async function render(c){
  const stamp=c.ended?'第 '+c.ended.round+' 轮 · '+phase[c.ended.phase]+'结束':'第 '+c.round+' 轮 · '+phase[c.phase];
  const name='verified-r'+String(c.revision).padStart(4,'0')+'.png',file=path.join(out,name);
  const renderStarted=Date.now();
  let latch,seen=null;
  const page='<!DOCTYPE html><html lang=zh-CN><meta charset=utf-8><style>*{box-sizing:border-box}html,body{margin:0;background:#080f1a;color:white;font:16px system-ui}html,body{overflow:hidden;width:100%;height:100%}header{position:fixed;z-index:2;inset:0 0 auto 0;height:58px;padding:5px 15px;background:#132539}small{display:block;font:12px monospace}iframe{position:fixed;top:58px;left:0;width:1450px;height:1450px;border:0;transform:scale(.74);transform-origin:top left}#gate{position:absolute;width:1px;height:1px;opacity:0}</style><header>'+stamp+'　r'+c.revision+'　斯图科夫 '+c.scores.player1+' : '+c.scores.player2+' 塔达林<small>'+c.roomId+' · '+c.stateHash+'</small></header><iframe id="board" src="/room/'+c.roomId+'"></iframe><img id="gate" src="/capture-wait"><script>let lastProgress="";function trace(state){if(state!==lastProgress){lastProgress=state;fetch("/capture-state?state="+encodeURIComponent(state)).catch(()=>{});}}const check=setInterval(async()=>{try{const doc=document.getElementById("board").contentDocument;const txt=doc.body.innerText;const h='+JSON.stringify(c.stateHash)+';const id='+JSON.stringify(c.roomId)+';const boardElement=doc.querySelector(\'[aria-label^="战场"]\');const ok=txt.includes(h)&&txt.includes(id)&&txt.includes("ONE BRIDGE TOO CLOSE")&&txt.includes("red-entry-1")&&txt.includes("blue-entry-1");if(!ok||!boardElement){trace([doc.location.pathname,ok,!!boardElement].join(","));return;}const win=doc.defaultView;const urls=new Set();for(const el of [boardElement,...boardElement.querySelectorAll("*")]){const src=el.currentSrc||el.getAttribute("href")||el.getAttribute("xlink:href");if(src&&(el.tagName.toLowerCase()==="img"||el.tagName.toLowerCase()==="image"))urls.add(new URL(src,doc.baseURI).href);const bg=win.getComputedStyle(el).backgroundImage;if(bg.startsWith("url("))urls.add(new URL(bg.slice(4,-1).replace(/^["\']|["\']$/g,""),doc.baseURI).href);}if(!urls.size){trace("board-found-no-raster");return;}if(!win.captureImageChecks)win.captureImageChecks=new Map();for(const url of urls){if(!win.captureImageChecks.has(url)){const img=new win.Image();img.src=url;win.captureImageChecks.set(url,img);}}const images=Array.from(urls,url=>win.captureImageChecks.get(url));const loaded=images.filter(i=>i.complete&&i.naturalWidth>0);trace("board-assets-"+loaded.length+"-of-"+images.length);if(images.length!==loaded.length)return;boardElement.scrollIntoView({block:"center",inline:"nearest"});await doc.fonts.ready;clearInterval(check);setTimeout(()=>fetch("/capture-ready?hash="+h+"&images="+images.length),600);}catch(error){trace(String(error.name));}},200)</script></html>';
  const server=http.createServer(async(req,res)=>{try{
    let u=new URL(req.url,'http://localhost');
    if(u.pathname==='/capture'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(page);return;}
    if(u.pathname==='/capture-state'){console.log(JSON.stringify({revision:c.revision,renderState:u.searchParams.get('state')}));res.end('ok');return;}
    if(u.pathname==='/capture-wait'){latch=res;if(seen)res.end();return;}
    if(u.pathname==='/capture-ready'){if(u.searchParams.get('hash')===c.stateHash){seen={images:Number(u.searchParams.get('images'))};console.log(JSON.stringify({revision:c.revision,boardReady:true,images:seen.images}));latch?.end();}res.end('ok');return;}
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(403);res.end();return;}
    const resp=await fetch(new URL(req.url,c.url));const headers={'content-type':resp.headers.get('content-type')||'application/octet-stream','cache-control':'no-store'};res.writeHead(resp.status,headers);res.end(Buffer.from(await resp.arrayBuffer()));
  }catch{if(!res.headersSent)res.writeHead(502);res.end();}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const log=await fs.open(path.join(out,'verified-render.log'),'a');
  const child=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless','--disable-background-networking','--disable-extensions','--disable-breakpad','--no-first-run','--disable-gpu','--hide-scrollbars','--window-size=1100,1150','--user-data-dir='+path.join(out,'verified-profile'),'--disk-cache-dir='+path.join(out,'verified-cache'),'--screenshot='+file,'http://127.0.0.1:'+server.address().port+'/capture'],{env:{...process.env,TMPDIR:path.join(out,'tmp')},stdio:['ignore',log.fd,log.fd]});
  let timer=setTimeout(()=>{latch?.end();child.kill('SIGTERM');},150000);
  try{
    const code=await new Promise((ok,fail)=>{child.on('error',fail);child.on('exit',ok);});
    if(!seen)throw Error('PHASE_NOT_READY:r'+c.revision);
    const info=await fs.stat(file);
    const bytes=await fs.readFile(file);
    if(info.mtimeMs<renderStarted || bytes.length<50000
      || bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'
      || bytes.readUInt32BE(16)!==1100 || bytes.readUInt32BE(20)!==1150
      || bytes.subarray(-12).toString('hex')!=='0000000049454e44ae426082')
      throw Error('INCOMPLETE_FRAME');
    if(code!==0)console.log(JSON.stringify({revision:c.revision,chromeTeardownStatus:code,completeVerifiedImage:true}));
    return {roomId:c.roomId,revision:c.revision,stateHash:c.stateHash,path:file,source:'frozen_native_replay_actual_expo_table',ended:c.ended,scores:c.scores,verifiedImages:seen.images,sha256:createHash('sha256').update(bytes).digest('hex')};
  }finally{clearTimeout(timer);server.closeAllConnections();server.close();await log.close();}
}
await fs.mkdir(path.join(out,'tmp'),{recursive:true});
const rows=(await fs.readFile(path.join(watch,'../phase-actions.public.jsonl'),'utf8')).trim().split('\n').map(JSON.parse);const summary=rows.find(r=>r.beforePhase==='start_of_round'&&r.phase==='movement');const observer=JSON.parse(await fs.readFile(path.join(watch,'observer-r1.public.json')));const frame=await render({...summary,ended:{round:1,phase:'start_of_round'},url:observer.observerUrl});await add(frame);console.log(JSON.stringify({captured:frame.revision,path:frame.path,sha256:frame.sha256}));
