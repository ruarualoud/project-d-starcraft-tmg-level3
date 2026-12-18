// With no --deepseek flag the walkthrough never configures or calls a model.
// The browser student does not get the server or any authority beyond its UI.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {createStarcraftProductServerV1} from './serve-starcraft-product-v1.mjs';
import {createProductCompanionLiveProviderV1} from '../packages/secure-provider-runtime/companion-live-provider-v1.mjs';
import {readStarcraftTmgDeepSeekCredentialFromKeychainV1} from '../packages/secure-provider-runtime/keychain-credential-ingress-v1.mjs';
import {STARCRAFT_TMG_TICKET_23_LIVE_ADJUTANT_FLASH_PROVIDER_PROFILE_V1 as profile}
  from '../content/provider/ticket-23-live-provider-profiles-v1.mjs';
import {selectLesson,askTeacher,walkFirstRound} from './support/novice-teaching-walkthrough-v1.mjs';

const root=fileURLToPath(new URL('..',import.meta.url));
const webRoot=path.resolve(process.argv[2]||'build/teacher/web');
const live=process.argv.includes('--deepseek');
const {chromium}=createRequire(import.meta.url)('playwright');
const fixture=JSON.parse(await fs.readFile(path.join(root,'content/fixtures/wave3-companion-context-v1.json'),'utf8'));
const dataDirectory=path.join(root,'build','teaching-'+randomUUID());
let srv,browser;

async function post(route,seatToken,body) {
  const r=await fetch(srv.origin+route,{method:'POST',redirect:'error',
    headers:{authorization:'Bearer '+seatToken,'content-type':'application/json'},body:JSON.stringify(body)});
  const reply=await r.json();
  const result=reply.result??reply;
  if(!r.ok||result.ok===false) throw Error('setup failed');
  return result;
}
async function setupRaynor(roomId,token) {
  const secret=await readStarcraftTmgDeepSeekCredentialFromKeychainV1();
  try {
    const {provider}=await post('/starcraft-tmg-level3/product/v1/rooms/'+roomId+'/provider-key',
      token,{providerType:'deepseek',apiKey:secret.credentialBytes.toString('utf8').trim(),remember:false});
    assert.ok(provider.configured&&!provider.persisted&&provider.model===profile.model);
  } finally { secret.credentialBytes.fill(0); }
  const id='starcraft-tmg.companion.jim_raynor';
  const chat=await post('/starcraft-tmg-level3/companion/api/v1/conversations',token,
    {roomId,packageIds:[id],eraIds:{[id]:'wol.raiders_moebius_artifact'},forceNew:true});
  assert.equal(chat.standardCards[0].packageId,id);
}
async function seat(roomId,token,canAsk) {
  const p=await browser.newPage({locale:'zh-CN',viewport:{width:1720,height:1180},serviceWorkers:'block'});
  p.setDefaultTimeout(180000);
  await p.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(['data:','blob:'].includes(url.protocol))return route.continue();
    if(url.origin!==srv.origin || (!canAsk && /\/(turns|continue)$/.test(url.pathname)))return route.abort();
    return route.continue();
  });
  const result=await post('/starcraft-tmg-level3/api/v1/rooms/'+roomId+'/recovery-tickets',token,{});
  const ticket=result.recovery.recoveryToken;
  assert.ok(ticket);
  await p.goto(srv.origin+'/room/'+roomId+'#recovery='+encodeURIComponent(ticket),{waitUntil:'domcontentloaded'});
  await p.getByTestId('first-round-teacher').waitFor({timeout:300000});
  await selectLesson(p,'教操作');
  return p;
}
const record=async row=>{
  const line=JSON.stringify({...row,trainingTruth:false});
  if(/Bearer |seatToken|product-[0-9a-f]{8}-|sk-[\w-]{12,}/i.test(line))throw Error('private data');
  await fs.appendFile(path.join(dataDirectory,'student.jsonl'),line+'\n',{mode:0o600});
  console.log(line);
};
async function replay(rt,roomId,seatToken) {
  const request={roomId,seatToken};
  const {room,state,viewer}=(await rt.readRoom(request)).projection;
  const check=await rt.replayRoom(request);
  assert.ok(check.ok&&check.matchesCurrent&&check.receiptCount===room.stateRevision);
  assert.ok(state.round>1);
  const own=state.pieces.filter(x=>x.sideKey===viewer.seatKey && x.isOnField);
  assert.ok(own.length>0);
  await record({seat:viewer.seatKey,revision:room.stateRevision,round:state.round,phase:state.phase,
    deployed:own.length,scores:state.scores,replayed:check.receiptCount});
  return {hash:room.stateHash,scores:state.scores};
}

async function main() {
  assert.ok((await fs.realpath(webRoot)).startsWith(path.join(root,'build')+path.sep));
  await fs.access(path.join(webRoot,'room/[roomId].html'));
  assert.equal(profile.model,'deepseek-flash');
  assert.equal(profile.baseUrl,'https://api.deepseek.com');
  srv=await createStarcraftProductServerV1({fixtureRoot:root,dataDirectory,webRoot,port:0,
    offlineWave3MatchVersion:fixture.setupVersion,mapConfiguration:fixture.mapConfiguration,liveEnabled:false,
    ...(live?{companionProfile:profile,companionProviderChoices:[{type:'deepseek',label:'DeepSeek',profile}],
      defaultCompanionProviderType:'deepseek',companionMaxDispatches:5,
      companionProviderFactory:options=>{
        assert.equal(options.providerProfile.model,profile.model);
        return createProductCompanionLiveProviderV1({...options,providerProfile:profile,maxDispatches:5});
      }}:{})});
  assert.equal(new URL(srv.origin).hostname,'127.0.0.1');
  const {roomId}=await srv.host.create({...fixture,matchMode:'human_vs_human',lineupId:'tutorial-'+randomUUID()});
  const item=await srv.host.get(roomId);
  const {human,guest}=item.record.credentials;
  if(live)await setupRaynor(roomId,human.seatToken);
  browser=await chromium.launch({headless:true,timeout:120000,args:['--disable-background-networking']});
  const one=await seat(roomId,human.seatToken,live);
  const two=await seat(roomId,guest.seatToken,false);
  const asked=new Set();
  if(live){
    await selectLesson(one,'教游戏');
    await record(await askTeacher(one,'雷诺长官，第一轮怎么得分？我能把我的兵全动完再换对面吗？'));
    await selectLesson(one,'教操作');
    const first=await askTeacher(one,'我第一次进这张战桌。要从当前画面开始部署，第一步点哪里？');
    await record(first);
    if(first.step==='actions')assert.match(first.reply,/「行动」/);
  }
  await walkFirstRound([one,two],record,!live?null:async(p,s)=>{
    for (const [pattern,q] of [[/设置进场/,'吉姆，我已经选好这队了。接下来怎么部署，什么时候才算落子？'],
      [/坚守|射击/,'如果以后有机会开火，怎么测距、查视线、选目标？']]) {
      if(!pattern.test(s.hint)||asked.has(q))continue;
      asked.add(q);
      await record(await askTeacher(p,q));
      break;
    }
  });
  if(live)await record(await askTeacher(one,'雷诺长官，怎么确认第一轮已经计完分？为什么会是这个比分？'));
  for(const page of [one,two]) {
    await page.getByTestId('teacher-instruction').filter({hasText:'第一轮已结算'}).waitFor();
    await page.getByRole('button',{name:'战局',exact:true}).click();
    await page.getByText('战局状态',{exact:true}).waitFor();
  }
  const read=token=>replay(item.fixture.roomRuntime,roomId,token);
  assert.ok(JSON.stringify(await read(human.seatToken))===JSON.stringify(await read(guest.seatToken)));
}
try {await main();}
catch(error) {
  // Playwright errors can contain private room URLs. Do not log stacks or bodies.
  console.error('Walkthrough stopped',error.name,error.code||'check last public step');
  process.exitCode=1;
} finally {await browser?.close();await srv?.close();}
