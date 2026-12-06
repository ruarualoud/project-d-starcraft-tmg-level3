import fs from 'node:fs/promises';import path from 'node:path';import http from 'node:http';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {chromium} from 'playwright';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createProductRoomCredentialsV1} from '../packages/secure-provider-runtime/product-room-credentials-v1.mjs';
import {createSlice249LearningRoomRouterV1} from './support/slice249-learning-room-router-v1.mjs';
import {createSlice249LearningProductHostV1} from './support/slice249-learning-product-host-v1.mjs';
import {createSandboxInjectedProviderV1} from './support/slice249-injected-provider-v1.mjs';
const out=path.resolve(process.argv[2]);const report={status:'running',checks:[],realModelCalls:0,providerInjections:0,nativeActions:0};
const existing='http://127.0.0.1:4174';let browser,server,host,release;const keys=createProductRoomCredentialsV1();
try{
 const roomId='product-73433b35-a4d7-4473-a5ac-7d8021e28ff1';
 const dir='build/starcraft-product-integration-20261109/offline/rooms/'+roomId;
 const secret=JSON.parse(await fs.readFile(dir+'/room.private.json'));const db=new DatabaseSync(dir+'/room.sqlite',{readOnly:true});
 const row=db.prepare('select aggregate_cipher from sc_rooms').get();db.close();
 const codec=createStarcraftTmgPrivatePayloadCodec({key:secret.storeKey,keyId:roomId+'-store',trustLevel:'development_persistent'});
 const aggregate=codec.decode(row.aggregate_cipher,'room:'+roomId+':aggregate');
 const definition=JSON.parse(await fs.readFile('build/ticket-23-slice-249-f6-four-routes-v1/RW/definition.json'));definition.id='browser-f6';definition.label='冻结历史 · 工程验收';definition.access={roomId,ownerSeat:'player1'};
 for(const seat of ['player1','player2'])definition.training[seat].wiki.episodeSources=Object.fromEntries(definition.training[seat].wiki.episodes.map(e=>[e.episodeId,{episodeHash:e.hash,ref:e.episodeId,ancestryGroup:'r1ds-20261109'}]));
 let entered;const started=new Promise(r=>entered=r),blocked=new Promise(r=>release=r);
 const spawnProcess=createSandboxInjectedProviderV1({answer:async req=>{report.providerInjections++;if(report.providerInjections===1){entered();await blocked;}
 const role=req.promptNodes.find(n=>n.nodeType==='learning-role-boundary').content.role;
 return {channels:{learning:role==='wiki'?{wikiEdits:[],retentionReason:'网页工程验收，无新增策略事实。'}:{operation:'retain',reason:'保留原有策略，未进行效果评估。'}}};}});
 const readRoom=async({seatToken})=>{const r=await fetch(existing+'/starcraft-tmg-level3/api/v1/rooms/'+roomId,{headers:{authorization:'Bearer '+seatToken}}).then(r=>r.json());return r.result;};
 const room={fixture:{createdRoom:{matchBinding:aggregate.envelope.matchBinding},roomRuntime:{readRoom}},providerStatus:s=>keys.status(s),withLearningService:(s,f,op)=>keys.use(s,'learning',f,op)};
 const router=createSlice249LearningRoomRouterV1({roomHost:{get:async id=>id===roomId?room:null},directory:out+'/host',fixtureRoot:process.cwd(),definitions:[definition],spawnProcess,
 hostFactory:async options=>host=await createSlice249LearningProductHostV1(options)});
 await keys.replace('player1','injected-not-live-key');
 server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://127.0.0.1'),parts=[];for await(const c of req)parts.push(c);const bytes=Buffer.concat(parts);
 if(url.pathname.startsWith('/starcraft-tmg-level3/product/v1/learning')){
 const r=await router.handle({method:req.method,pathname:url.pathname,query:url.searchParams,headers:req.headers,body:bytes.length?JSON.parse(bytes):{}});
 res.writeHead(r.status,{'content-type':'application/json'});res.end(JSON.stringify(r.response));return;}
 if(url.pathname.startsWith('/starcraft-tmg-level3/')){const r=await fetch(existing+req.url,{method:req.method,headers:Object.fromEntries(Object.entries(req.headers).filter(([k])=>!['host','connection','content-length','accept-encoding'].includes(k))),...(bytes.length?{body:bytes}:{})});res.writeHead(r.status,{'content-type':r.headers.get('content-type')||'application/json'});res.end(Buffer.from(await r.arrayBuffer()));return;}
 let file=path.join(out,'web',decodeURIComponent(url.pathname));if(!path.resolve(file).startsWith(path.join(out,'web')+path.sep)&&url.pathname!=='/')throw Error('PATH');
 if(url.pathname==='/')file=path.join(out,'web/index.html');else if(!path.extname(file))file+='.html';
 let body=await fs.readFile(file).catch(()=>fs.readFile(path.join(out,'web/index.html')));
 const ext=path.extname(file);res.writeHead(200,{'content-type':({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.gif':'image/gif','.json':'application/json'})[ext]||'application/octet-stream'});res.end(body);
 }catch(e){res.writeHead(500);res.end(JSON.stringify({error:e.message}));}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const opened=await fetch(existing+'/starcraft-tmg-level3/product/v1/rooms/'+roomId+'/open',{method:'POST',headers:{'content-type':'application/json'},body:'{}'}).then(r=>r.json());assert(opened.ok);
 browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 const page=await browser.newPage({viewport:{width:1440,height:1040},locale:'zh-CN'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(opened.match.joinUrl.replace(existing,origin),{waitUntil:'domcontentloaded'});
 await page.getByText('复盘与 Skill',{exact:true}).click({timeout:60000});
 const panel=page.getByTestId('learning-product-console');await panel.waitFor({timeout:30000});
 await panel.getByRole('button',{name:'建立复盘'}).click();await panel.getByRole('button',{name:'继续复盘'}).waitFor();
 await page.screenshot({path:out+'/01-study-ready.png',fullPage:true});
 await panel.getByRole('button',{name:'继续复盘'}).click();await started;
 await panel.getByRole('button',{name:'本步完成后暂停'}).click();release();await host.http.close();
 await panel.getByRole('button',{name:'继续复盘'}).waitFor({timeout:15000});
 const state=await host.product.read('learning:browser-f6:RW');assert.equal(state.stages.length,1);assert.equal(report.providerInjections,2);
 await page.screenshot({path:out+'/02-wiki-complete-paused.png',fullPage:true});report.checks.push('actual exported app -> authenticated room -> registered learning -> start/run/boundary pause -> real Wiki child successor');
 await page.setViewportSize({width:390,height:844});await panel.scrollIntoViewIfNeeded();await panel.screenshot({path:out+'/03-mobile-panel.png'});
 const box=await panel.boundingBox();assert(box.width<=390);report.checks.push('390px learning panel fits viewport');
 assert.deepEqual(errors,[]);report.status='passed';report.state={stageIndex:state.stageIndex,phase:state.phase,stages:state.stages.length};
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{release?.();await browser?.close();await keys.close();await new Promise(r=>server?server.close(r):r());await fs.writeFile(out+'/browser-result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
