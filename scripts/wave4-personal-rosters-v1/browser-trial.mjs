// Private Playwright contexts only. No traces, video, storageState, dialogs or credential logs.
import {chromium} from 'playwright'
import {createInterface} from 'node:readline'
import {createHash,randomBytes} from 'node:crypto'
import {readFileSync,existsSync,mkdtempSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fork} from 'node:child_process'
import {createServer} from 'node:net'
import {once} from 'node:events'
import {setTimeout as sleep} from 'node:timers/promises'
import {temporaryVault} from './fixture.mjs'
import {readForRound} from './round-fixture.mjs'
const isPublic=process.argv[2]==='--test-site'
const offlineTurns=process.argv.includes('--offline-turns')
if(offlineTurns&&isPublic)throw Error('OFFLINE_TURNS_LOCAL_ONLY')
const site='https://192.144.128.100'
const children=[],used=new Set()
let grantTest,origin=site,invitation,identity,page,browser,step='',verified=false,room,latest
const name='试战'+randomBytes(6).toString('hex')
const check=(condition,why)=>{if(!condition)throw Error('CHECK_'+why)}
async function port(){
 const s=createServer().listen(0,'127.0.0.1')
 await once(s,'listening')
 const p=s.address().port;s.close();return String(p)
}
async function start(){
 if(isPublic){
   check(/^\.\.\/\.\.\/build\/personal-web-\w+\/build\/expo-public-\w+$/.test(process.argv[3]||''),'BUILD_PATH')
   invitation=readFileSync(resolve(import.meta.dirname,'../../build/showcase-launch-20261227-Cr9RPs/测试码.txt'),'utf8').trim()
   return
 }
 const cwd=resolve(process.argv[2])
 check(cwd.startsWith(resolve(import.meta.dirname,'../../build/personal-server-'))&&existsSync(join(cwd,'.personal-staging')),'STAGE')
 invitation=randomBytes(21).toString('hex')
 const data=mkdtempSync(join(cwd,'build/wave4-web/browser-'))
 const env={PATH:process.env.PATH,SC_VAULT:temporaryVault(cwd),PD_INVITATION:invitation,NODE_OPTIONS:'--import='+resolve(import.meta.dirname,'offline-reply.mjs'),PD_WORKERS:'2',SC_PORT:await port(),SC_EDGE:await port()}
 origin=env.SC_ORIGIN='http://127.0.0.1:'+env.SC_EDGE
 if(offlineTurns){env.PD_LOCAL_AUTOTURN='1';env.PD_WORKERS='1'}
 grantTest=async uid=>{
   const {grantStore}=await import(join(cwd,'scripts/personal/grant.mjs'))
   grantStore(data).provision(uid,'ephemeral-fixture-only')
 }
 const gate=readFileSync(join(cwd,'gate9.mjs'),'utf8')
   .replaceAll('https://192.144.128.100',origin).replaceAll('192.144.128.100',new URL(origin).host)
   .replace("readFileSync('/etc/pd-sc-access','utf8')","process.env.PD_INVITATION").replace("readFileSync('/var/lib/pd-sc-pass/codes.json','utf8')","'[]'")
   .replace('/var/lib/pd-sc-rosters/library.sqlite',data+'/library.sqlite').replace('/var/lib/pd-sc-test',data).replace('/build/wave4-web/web/','/served/')
 const local=join(cwd,'trial-'+env.SC_EDGE+'.mjs')
 writeFileSync(local,gate,{flag:'wx'})
 for(const [f,args] of [['scripts/pd-room-pool.mjs',[data,'build/wave4-web/bench','--current-release-only']],[local,[]]]){
   const child=fork(f,args,{env,cwd,silent:true})
   children.push(child)
   child.stderr.on('data',b=>{if(/Error/.test(String(b)))console.log('child failed',String(b).match(/\w*Error/)?.[0])})
   if(args.length)await new Promise((res,rej)=>{
     const timer=setTimeout(()=>rej(Error('CHECK_POOL')),85000)
     child.stdout.on('data',b=>{if(String(b).includes('POOL_READY')){clearTimeout(timer);res()}})
   })
 }
 await sleep(350)
}
const zhScenario=s=>({'HOLD POSITION':'坚守阵地','FIRE IN THE SKY':'天火','ARTEFACT HUNT':'争夺神器','GATHER THE RESOURCES':'采集资源','FRONTLINES':'前线','DIVIDE AND CONQUER':'分而治之','SUPPLY DROP':'空投补给',GAUNTLET:'重围','PROVING GROUNDS':'试炼场',ACROPOLIS:'卫城',BREACH:'突破口','ONE BRIDGE TOO CLOSE':'近桥交锋',TYPHOON:'台风','MEETING ENGAGMENT':'遭遇接战','CHAR PLAINS':'查尔平原',FRONTIER:'边境','POWER LINES':'输电线','AGRIA VALLEY':'阿格瑞亚山谷','ABANDONED CAMP':'废弃营地','DIRT SIDE':'荒地'}[s.toUpperCase()]??s)
const plain=label=>page.getByText(label,{exact:true}).filter({visible:true})
const click=label=>plain(label).first().click()
async function fresh(){
 if(page)await page.context().close()
 const ctx=await browser.newContext({locale:'zh-CN',viewport:{width:1480,height:1050}})
 if(!isPublic)await ctx.route('**/opponent',route=>{
   const req=route.request()
   if(req.method()!=='POST')return route.continue()
   if(!offlineTurns||new URL(req.url()).origin!==origin)return route.abort()
   const data=req.postDataJSON()
   if(data.pause)return route.continue()
   if(data.stream!==1||!Number.isSafeInteger(data.limit)||!data.consent)return route.abort()
   return route.continue({postData:JSON.stringify({...data,limit:Math.min(3,data.limit)})})
 })
 page=await ctx.newPage()
 page.setDefaultTimeout(isPublic?47000:12000)
 page.on('pageerror',e=>console.log('pageerror',e.name))
 page.on('dialog',dialog=>dialog.type()==='alert'?dialog.accept():dialog.dismiss())
 page.on('response',async r=>{
  try{
   const p=new URL(r.url()).pathname
   const op=p.split('/').pop()
   if(isPublic&&op.startsWith('entry-')&&op.endsWith('.js')){
     const release=JSON.parse(readFileSync(resolve(process.argv[3],'release.json')))
     verified=release.entry===op&&createHash('sha256').update(await r.body()).digest('hex')===release.files[p.slice(1)].new
     console.log('public JS matches',verified)
   }
   if(op==='usage'&&r.ok()){latest=(await r.json()).usage;return}
   if(op==='opponent'&&r.request().method()==='GET')return
   if(!/^(claim|login|list|save|upsert|catalogue|recommend|start|next|launch|opponent|usage|_join|commit|apply|recovery-exchange|control-lease|preview|status)$/.test(op)){
     if(r.status()>=400)console.log('resource',r.request().resourceType(),r.status(),/^[a-z-]{1,19}$/.test(op)?op:(!isPublic&&p.startsWith('/assets/')?p.slice(0,90):op.split('.').at(-1)?.slice(-4)))
     return
   }
   if(['preview','usage','list','catalogue','control-lease'].includes(op)&&r.ok())return
   const b=await r.json().catch(()=>({}))
   if(op==='launch'&&b.match)room=b.match.roomId
   const why=b.reason??b.job?.problem??''
   const usage=b.job?.usage
   console.log(op,r.status(),/^[A-Z0-9_]{1,65}$/.test(why)?why:'',b.job?.state??'',usage?[usage.provider,usage.total,usage.pending]:'')
  }catch{}
 })
 await page.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:65000})
}
async function at(path){
 await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:40000})
}
async function status(){
 const body=(await page.locator('body').innerText()).split('STARCRAFT TMG // COMMAND NETWORK').at(-1)
 const view=body.replace(/PD-[\w-]+|[a-z0-9_\-+/=]{19,}|https?:\S+/gi,'…').replaceAll(name,'测试员').replaceAll(invitation,'…')
 console.log(view.slice(-1150))
}
async function command(c){
 step=c
 if(c==='enter'){
  await fresh()
  check(new URL(page.url()).origin===origin&&!!await page.locator('summary').count(),'SITE')
  await page.getByPlaceholder('输入测试码').fill(invitation)
  await Promise.all([page.waitForResponse(r=>r.url().endsWith('/_join')&&r.status()===204),page.locator('form button').first().click()])
  await page.getByText('游客 · 本机草稿').first().waitFor({timeout:120000})
 }else if(c==='grant-local'){
  check(!isPublic&&identity&&grantTest,'LOCAL_ONLY')
  const res=page.waitForResponse(r=>r.url().endsWith('/vault/session')&&r.ok())
  await at('/match')
  const uid=(await (await res).json()).user.id
  await grantTest(uid)
  await at('/match')
  await plain(name+' · 个人军表库').first().waitFor()
 }else if(c==='linked-local'){
  check(!isPublic&&!!grantTest,'LOCAL_ONLY')
  await page.getByText(/^已关联账号 DeepSeek/).first().waitFor()
  check(!await page.getByPlaceholder(/^DeepSeek API Key/).count(),'LINKED')
  await click('授权本场 Plan、对战及副官按量计费')
  await page.getByTestId('product-start-match').click()
  await plain('已连接权威房间').first().waitFor({timeout:175000})
  console.log('account-funded mock room entered')
 }else if(c==='check-dual'||c==='play-dual'||c==='check-battle'){
  const battle=c==='check-battle'
  if(battle)check(!isPublic&&!!grantTest&&identity,'LOCAL_ONLY')
  const api='/starcraft-tmg-level3/product/v1/'
  const std=(await page.evaluate(async api=>(await (await fetch(api+'catalogue')).json()).setups,api)).find(s=>s.minerals===2000)
  const {maps,missions,deployments}=std.draftCards
  const m=Object.keys(missions),d=Object.keys(deployments)
  check(Object.keys(maps).length===6&&m.length===7&&d.length===7&&m.every(k=>!!std.aiMissionCards[k])&&d.every(k=>!!std.aiDeployments[k]),'DRAFT_POOL')
  if(isPublic)check(verified,'BUILD_HASH')
  await click('人人对战')
  await page.getByTestId('product-setup-'+std.id).click()
  const create=page.getByTestId('product-create-dual')
  await create.waitFor()
  check((await create.innerText()).includes('7 张任务 · 7 张部署'),'DRAFT_DESCRIPTION')
  console.log('Standard PvP 6 maps, 7 missions, 7 deployments and lobby OK')
  if(c==='check-dual')return true
  check(!isPublic&&identity,'LOCAL_ONLY')
  const presets=JSON.parse(readFileSync(resolve(process.argv[2],'scripts/personal/presets.json'))).filter(a=>a.setupId===std.id)
  const lists=battle?['tal_darim','tal_darim','raynor_s_raiders'].map((id,i)=>({...presets.find(a=>a.id==='luna-2000-'+id).army,name:'试验军表 '+i})):presets.slice(0,2).map(a=>a.army)
  const saved=await page.evaluate(async ({api,lists})=>{
   const post=async (route,b)=> (await fetch(api+'vault/'+route,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)})).json()
   const {user}=await post('session',{})
   for(const [i,army] of lists.entries()){
    const r=await post('save',{owner:user.id,id:'dual'+i,nonce:crypto.randomUUID(),revision:0,army})
    if(!r.ok)return false
   }
   return true
  },{api,lists})
  check(saved,'SAVE')
  if(battle)await grantTest(await page.evaluate(async api=>(await (await fetch(api+'vault/session',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})).json()).user.id,api))
  await page.reload()
  await click('人人对战')
  await page.getByTestId('product-setup-'+std.id).click()
  await page.getByRole('button',{name:battle?/^双泉裂谷/:/^交错防线/}).first().click()
  await create.click()
  const draft=page.getByTestId('dual-draft')
  await draft.waitFor({timeout:60000})
  const tap=async id=>page.getByTestId('draft-'+id).click()
  await tap('dual0')
  check(await draft.locator('[data-testid^="game-card-"]').count()===14,'DRAFT_CARDS')
  if(!battle)for(const [id,name] of Object.entries({...missions,...deployments})){
   const card=draft.getByTestId('game-card-'+name)
   const title=card.getByText(missions[id]?'查看完整任务卡':'在地图上查看部署',{exact:true})
   await title.click()
   if(missions[id]){
    await card.getByTestId('mission-card').waitFor()
    await card.getByText('查看卡面原文').click()
    check((await card.innerText()).includes(std.aiMissionCards[id].rounds+' 回合'),'DRAFT_MISSION')
   }else{
    await card.getByTestId('preview-standard-d6-4').waitFor()
    check(await card.locator('[data-testid^="objective-"]').count()===5,'DRAFT_MARKERS')
    await card.getByTestId('entry-red-0').waitFor()
    await card.getByTestId('entry-blue-0').waitFor()
   }
   await card.getByText('收起',{exact:true}).first().click()
  }
  if(!battle)console.log('Dual list all 14 cards expand, original rules and overlays OK')
  for(const key of [m[battle?0:6],m[4],d[0],d[3]])await tap('dual0'+key)
  await tap('dual1')
  for(const key of [m[3],m[5],d[3],d[5]])await tap('dual1'+key)
  await page.reload()
  await draft.waitFor()
  check(await draft.locator('[data-testid^="game-card-"]').count()===28,'RELOAD_DRAFT')
  await tap('offer')
  await draft.getByText('等待对方提交。').waitFor({timeout:60000})
  console.log('Both saved lists, independent choices, reload and freeze OK')
  const link=await page.getByTestId('lineup-invite-link').first().innerText()
  check(new URL(link).origin===origin,'INVITE_ORIGIN')
  const guest=await browser.newContext({locale:'zh-CN',viewport:{width:390,height:850}})
  const second=await guest.newPage()
  const seats=[page,second]
  try{
   await second.goto(origin+'/',{waitUntil:'domcontentloaded'})
   await second.locator('summary').click()
   await second.getByPlaceholder('用户名',{exact:true}).fill(name)
   await second.getByPlaceholder('身份 Key',{exact:true}).fill(identity)
   second.on('pageerror',e=>console.log('guest page issue',e.name))
   await Promise.all([second.waitForNavigation({waitUntil:'domcontentloaded'}),second.waitForResponse(r=>r.url().endsWith('/vault/login')&&r.ok()),second.locator('#returning button').click()])
   check(await second.evaluate(async api=>!!(await (await fetch(api+'vault/session',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})).json()).user,api),'SECOND_SESSION')
   console.log('Second browser signed in')
   await second.goto(link,{waitUntil:'domcontentloaded'})
   const two=id=>second.getByTestId('draft-'+id).click({timeout:30000})
   const first=battle?'dual2':'dual0'
   await two(first)
   console.log('Invitation accepted')
   await two('copy')
   await second.getByTestId('draft-copy-note').waitFor()
   await two('copy')
   check(await second.getByTestId('draft-copy-note').count()===0,'CANCEL_COPY')
   for(const k of [m[battle?0:6],m[1],d[0],d[4]])await two(first+k)
   await two('copy')
   await second.reload()
   await second.getByTestId('draft-copy-note').waitFor()
   check(await second.getByTestId('draft-offer').isEnabled(),'COPY_RELOAD')
   console.log('Copied first roster and four choices, cancel and reload OK')
   const panel=second.getByTestId('dual-draft')
   check(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+2),'NARROW_DRAFT')
   const submission=second.waitForRequest(r=>r.method()==='POST'&&new URL(r.url()).pathname.endsWith('/draft'))
   await two('offer')
   const {candidates}= (await submission).postDataJSON()
   check(candidates.length===2&&candidates[1].army.name.startsWith('副本 · '),'TWO_CANDIDATES')
   const comparable=({army,...rest})=>JSON.stringify({...rest,army:{...army,name:''}})
   check(comparable(candidates[0])===comparable(candidates[1]),'COPY_MATCH')
   const compare=second.getByTestId('compare-player1')
   await compare.getByTestId(/^command-/).first().waitFor()
   check(await compare.getByTestId(/^include-/).count()===0,'READ_ONLY')
   await compare.getByTestId(/^inspect-/).first().click()
   await second.getByTestId('dismiss-card').click()
   await two('pick-1')
   await tap('pick-0')
   const actor=async id=>{
    const options=seats.map(s=>s.getByTestId('draft-'+id))
    const i=await Promise.any(options.map(async(el,i)=>{await el.waitFor({timeout:24000});return i}))
    await options[i].click()
    return seats[i]
   }
   await actor(battle?'blue':'red')
   await actor('missions')
   for(const pool of ['missions','deployments']){
    const picker=await actor(pool+'player1-1')
    await picker.getByTestId('draft-'+pool+'player2-1').click()
    await picker.getByTestId('draft-ban').click()
    await seats.find(s=>s!==picker).getByTestId('draft-'+pool+'player1-0').click({timeout:35000})
   }
   for(const seat of seats){
    const approve=seat.getByTestId('draft-approve')
    await approve.waitFor({timeout:25000})
    if(!battle){
      check((await approve.innerText()).includes('同意低墙约定'),'AGREEMENT_BUTTON')
      check((await seat.getByTestId('dual-draft').innerText()).includes('wall-3-southeast'),'AGREEMENT_WALL')
    }
    await approve.click()
   }
   console.log('Two browsers locked, revealed, banned duplicates and agreed terrain')
   await Promise.all(seats.map(s=>s.getByTestId('lineup-enter').waitFor({timeout:240000})))
   for(const s of seats){
    await s.getByTestId('lineup-enter').click()
    await s.waitForURL(u=>u.pathname==='/match',{timeout:90000})
   }
   console.log('Desktop and mobile both entered the table')
   if(battle)await (await import('./battle-browser.mjs')).exerciseTable(page,second)
  }finally{await guest.close()}
 }else if(c==='check-units'){
  if(isPublic)check(verified,'BUILD_HASH')
  const test=id=>page.getByTestId(id)
  const search=page.getByPlaceholder('搜索单位...')
  await click('军表')
  await test('roster-mode-wave4-engineering-standard').click()
  await test('army-new-Protoss').click()
  await test('include-daelaam').click()
  await test('open-roster').click()
  await test('add-roster-unit').click()
  for(const [id,label] of [['adept','4 模型 · 160 矿 · 1 人口'],['zealot','3 模型 · 170 矿 · 2 人口']]){
   if(id==='zealot')await page.setViewportSize({width:390,height:844})
   await search.fill(id)
   const preview=test('unit-preview-'+id)
   const decode=async box=>box.evaluate(async el=>{
    const i=el.tagName==='IMG'?el:el.querySelector('img')
    if(!i)return false
    await i.decode()
    return i.naturalWidth>0&&i.naturalHeight>0
   })
   await preview.waitFor()
   check(await decode(preview),'UNIT_PORTRAIT')
   await preview.click()
   const card=test('unit-art-'+id)
   await card.waitFor()
   check(await decode(card),'UNIT_CARD')
   const small=test('add-small-'+id)
   check((await small.innerText()).includes(label),'PROFILE_LABEL')
   check(await small.evaluate(el=>el.getBoundingClientRect().right<=window.innerWidth+1&&el.scrollWidth<=el.clientWidth+1),'PROFILE_FIT')
   console.log(id,'portrait, card and profile OK',label)
  }
  await test('add-small-zealot').click()
  const row=test('roster-unit-toggle-0')
  await row.waitFor()
  check((await row.innerText()).includes('2 人口'),'ROSTER_SUPPLY')
  check(await row.evaluate(async el=>{const img=el.querySelector('img');await img.decode();return img.naturalWidth>0}),'ROSTER_ART')
  console.log('Selected unit shows its portrait and supply')
 }else if(c==='check-images'){
  if(isPublic)check(verified,'BUILD_HASH')
  const build=isPublic?resolve(process.argv[3]):resolve(process.argv[2],'served')
  const keys=Object.keys(JSON.parse(readFileSync(isPublic?join(build,'release.json'):join((await import('node:fs')).realpathSync(build),'../release.json'))).files).filter(k=>k.startsWith('assets/deck-v1/'))
  check(keys.length===76,'ART_COUNT')
  const result=await page.evaluate(async files=>{
   const work=files.slice()
   let count=0
   async function worker(){
    while(work.length){
     const img=new Image()
     img.src='/'+work.pop()
     await img.decode()
     if(img.naturalWidth>240&&img.naturalHeight>240)count++
    }
   }
   await Promise.all(Array.from({length:4},worker))
   return count
  },keys)
  check(result===76,'CARD_IMAGES')
  console.log('76 deck panels decoded')
 }else if(c==='check-command'){
  if(isPublic)check(verified,'BUILD_HASH')
  await click('军表')
  await page.getByTestId('roster-mode-wave4-engineering-standard').click()
  await page.getByTestId('army-new-Terran').click()
  const test=key=>page.getByTestId(key)
  const face=id=>test('command-'+id)
  const art=async id=>{
   const img=test('inspect-'+id).locator('img').first()
   await img.evaluate(el=>el.decode())
   check(await img.evaluate(el=>el.naturalWidth>0),'DECODE')
  }
  const details=async (id,word)=>{
   const start=await face(id).innerText()
   check(start.includes(word),'EFFECT')
   await art(id)
   await test('inspect-'+id).click()
   await test('card-detail').waitFor()
   check((await test('card-detail').innerText()).includes('Phase>'),'ORIGINAL')
   await test('dismiss-card').click()
   await test('card-detail').waitFor({state:'detached'})
   check(start===await face(id).innerText(),'NO_SELECTION')
  }
  await details('terran_armed_forces','忽略脱离惩罚')
  await test('include-terran_armed_forces').click()
  await details('academy','每回合一次')
  await test('include-academy').click()
  check(!await test('include-academy').count(),'UNIQUE')
  await test('remove-academy').click()
  await test('include-barracks').click()
  await test('include-barracks').click()
  check((await face('barracks').innerText()).includes('× 2'),'MULTIPLE')
  await test('remove-barracks').click()
  check((await face('barracks').innerText()).includes('× 1'),'REMOVE_ONE')
  await page.setViewportSize({width:390,height:844})
  await details('barracks__reactor_','冲锋')
  check(await face('barracks__reactor_').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=391),'FIT')
  if(!isPublic)await face('barracks__reactor_').screenshot({path:resolve(process.argv[2],'build','command-mobile.png')})
  await page.setViewportSize({width:1480,height:1050})
  if(!isPublic)await face('academy').screenshot({path:resolve(process.argv[2],'build','command-desktop.png')})
  console.log('Command cards, translations, original rules, preview isolation, add/remove, quantities and 390px OK')
 }else if(c==='check-tables'){
  const button=label=>page.getByRole('button',{name:new RegExp('^'+label)}).first().click()
  const preview=async id=>{
   const root=page.getByTestId('preview-'+id).filter({visible:true}).first()
   await root.waitFor()
   const img=root.locator('img[src*="/assets/field-v1/"]').first()
   await img.evaluate(el=>el.decode())
   check(await img.evaluate((el,id)=>el.naturalWidth>200&&el.src.endsWith(id+'.webp'),id),'BITMAP')
  }
  check(!await page.getByText(/复盘与 Skill|房间与规则/).count(),'UNAVAILABLE_TABS')
  check(!await page.getByTestId('tactical-adjutant-floating-dock').count(),'UNAVAILABLE_DOCK')
  if(isPublic)check(verified,'BUILD_HASH')
  await click('人机对战')
  await page.getByText(/Standard 2000 · 选择地图/).first().click()
  check(!await page.getByTestId('product-start-match').count(),'SETUP_GATE')
  await button('对角壁垒');await preview('standard-d6-2')
  await button('天火')
  check(!await plain('我的军表').count(),'DEPLOYMENT_GATE')
  await button('重围')
  await page.getByRole('button',{name:/^本图对抗/}).first().waitFor()
  await click('地图')
  const atlas=page.getByTestId('personal-map-browser')
  await atlas.waitFor()
  check(!await plain('我的军表').count(),'LOBBY_HIDDEN')
  for(const [base,count] of [['skirmish-d3-',3],['standard-d6-',6]])for(let i=1;i<=count;i++){
   await page.getByTestId('atlas-'+base+i).click();await preview(base+i)
  }
  await click('战桌');await preview('standard-d6-2')
  await page.getByText(/天火 · 对角壁垒.*重围/).first().waitFor()
  check(!await atlas.count(),'BACK_TO_TABLE')
  if(isPublic||!identity)check(await page.getByPlaceholder(/^DeepSeek API Key/).isVisible(),'NO_GRANT')
  console.log('9 previews decoded, no unavailable tabs, 3 selections persist, presets OK')
 }else if(c==='check-cards'){
  const first=label=>page.getByRole('button',{name:new RegExp('^'+label+'(?:$|\\s)')}).first()
  const catalog=await page.evaluate(async()=> (await (await fetch('/starcraft-tmg-level3/product/v1/catalogue')).json()).setups)
  const panel=page.getByTestId('mission-card')
  let count=0
  for(const spec of [...catalog].sort((a,b)=>a.minerals-b.minerals)){
   const small=spec.minerals===500
   await page.getByText(new RegExp(spec.scale+' '+spec.minerals+' · 选择地图')).first().click()
   await first(small?'碎墙岔口':'对角壁垒').click()
   for(const m of Object.values(spec.aiMissionCards)){
    await first(zhScenario(m.name)).click()
    await panel.getByText(zhScenario(m.name),{exact:false}).first().waitFor()
    check((await panel.innerText()).includes(m.rounds+' 回合'),'ROUND')
    await click('查看卡面原文')
    check((await panel.innerText()).includes('Score VPs equal to Enemy Supply'),'SOURCE_TEXT')
    await click('收起卡面原文')
    check((await page.getByTestId('quarter-cut').count()===1)===(m.family==='divide_and_conquer'),'QUARTERS')
   }
   const box=page.getByTestId('table-overlay')
   for(const d of Object.values(spec.aiDeployments)){
    await first(zhScenario(d.name)).click()
    await page.getByText('部署卡　'+zhScenario(d.name),{exact:true}).first().waitFor()
    const rect=await box.boundingBox()
    check(rect&&rect.width>190&&rect.height>150,'OVERLAY_SIZE')
    for(const p of d.missionMarkers){
      const b=await page.getByTestId('objective-'+p.number).boundingBox()
      check(Math.abs(b.x+14-rect.x-rect.width*p.x/d.battlefield.widthInches)<1.1&&Math.abs(b.y+14-rect.y-rect.height*(1-p.y/36))<1.1,'OBJECTIVE_LOCATION')
    }
    for(const color of ['red','blue'])for(const [index,edge] of d[color].entries()){
      const b=await page.getByTestId('entry-'+color+'-'+index).boundingBox()
      const [side,lo,hi]=edge
      const vertical=['left','right'].includes(side),w=d.battlefield.widthInches
      const x=vertical?(side==='left'?0:w-6):lo,y=vertical?36-hi:(side==='top'?0:30)
      check(Math.abs(b.x-rect.x-rect.width*x/w)<1.1&&Math.abs(b.y-rect.y-rect.height*y/36)<1.1&&
        Math.abs(b.width-rect.width*(vertical?6:hi-lo)/w)<1.1&&Math.abs(b.height-rect.height*(vertical?hi-lo:6)/36)<1.1,'ENTRY_SEGMENT')
    }
    count++
   }
   await first('分而治之').click()
   await first(small?'输电线':'重围').click()
   await page.getByTestId('quarter-cut').waitFor()
   await page.getByRole('button',{name:/^翻转地图预览/}).first().click()
   await click('只看地形')
   check(!await box.count(),'TERRAIN_ONLY')
   await click('显示部署与目标')
   await box.waitFor()
   if(!isPublic)await box.screenshot({path:resolve(process.argv[2],'build','overlay-'+spec.minerals+'.png')})
   console.log(spec.minerals,'seven mission cards and geometry verified',count)
  }
  check(count===13,'COUNT')
 }else if(c==='mobile'){
  await page.setViewportSize({width:390,height:844})
  await page.getByRole('button',{name:/^分而治之/}).first().click()
  const overlay=page.getByTestId('table-overlay')
  await overlay.scrollIntoViewIfNeeded()
  for(const item of [overlay,page.getByTestId('mission-card')]){
    const box=await item.boundingBox()
    check(box&&box.x>=0&&box.x+box.width<=391&&box.width>160,'MOBILE_FIT')
  }
  if(!isPublic){
    const crop=page.getByTestId('preview-standard-d6-2')
    await crop.screenshot({path:resolve(process.argv[2],'build','overlay-mobile.png')})
  }
  await page.setViewportSize({width:1480,height:1050})
  console.log('Mobile map and mission card fit 390px')
 }else if(c==='drop-local'){
  check(!isPublic&&!!grantTest,'LOCAL_ONLY')
  await click('地图')
  await page.getByTestId('personal-map-browser').getByText(/部署卡.*重围/).first().waitFor({timeout:18000})
  await page.getByTestId('mission-card').getByText(/空投补给/).first().waitFor()
  check(await page.getByTestId(/^objective-\d$/).count()===5,'IN_ROOM_OVERLAY')
  console.log('Room projects the selected card, all 5 markers and real entry edges')
  await click('战桌');await click('行动')
  const accepted=page.waitForResponse(r=>r.url().endsWith('/commit')&&r.ok(),{timeout:80000})
  await plain('激活空投任务点').first().click({timeout:25000})
  await accepted
  await page.getByText('r1',{exact:true}).first().waitFor({timeout:20000})
  await click('房间与规则');await click('核验本局回放')
  await page.getByText(/已与当前局面核对 · 签收记录 1/).first().waitFor({timeout:90000})
  console.log('Supply Drop marker roll committed and replay verified')
 }else if(c==='check-small'){
  await page.getByText(/Skirmish 500 · 选择地图/).first().click()
  await plain('采集资源').first().waitFor()
  check(!await page.getByTestId('product-start-match').count(),'SCALE_RESET')
  for(const label of ['碎墙岔口','采集资源','查尔平原'])await page.getByRole('button',{name:new RegExp('^'+label)}).first().click()
  await page.getByRole('button',{name:/^本图对抗/}).first().waitFor()
  await click('Agent 现场写表')
  await plain('选择电脑势力').first().waitFor()
  await page.getByTestId('model-luna').click()
  await page.getByPlaceholder(/^OpenAI .*Luna API Key/).waitFor()
  await page.getByTestId('model-deepseek').click()
  check(await page.getByPlaceholder(/^DeepSeek API Key/).inputValue()==='','GUEST_KEY')
  console.log('Skirmish reset, mission-specific flow and both model selectors OK')
 }else if(c==='claim'){
  await plain('领取身份 Key / 登录').first().click()
  await page.getByPlaceholder(/用户名 ·/).fill(name)
  await click('领取唯一身份 Key')
  await plain('请先备份身份 Key').waitFor()
  identity=(await page.getByText(/^PD-[A-Za-z0-9_-]{43}$/).innerText()).trim()
  check(identity.length===46,'IDENTITY')
  await click('已备份，进入军表库')
  await plain(name+' · 个人军表库').first().waitFor({timeout:90000})
  console.log('claim display and account reload OK')
 }else if(c==='return'){
  check(identity,'NO_BACKUP')
  await fresh()
  check(new URL(page.url()).origin===origin,'SITE')
  await page.locator('summary').click()
  await page.getByPlaceholder('用户名',{exact:true}).fill(name)
  await page.getByPlaceholder('身份 Key',{exact:true}).fill(identity)
  await Promise.all([page.waitForResponse(r=>r.url().endsWith('/vault/login')&&r.ok()),page.locator('#returning button').click()])
  await page.getByText('军表',{exact:true}).first().waitFor({timeout:90000})
 }else if(c==='import'){
  await click('导入军表')
  await page.locator('textarea').first().fill(readFileSync(new URL('./terran-2000.txt',import.meta.url),'utf8'))
  await plain('导入军表').last().click()
  await plain('雷诺中线火力网').first().waitFor()
  console.log('imported')
 }else if(c==='verify'){
  await plain(name+' · 个人军表库').first().waitFor()
  await plain('雷诺中线火力网').first().waitFor()
  console.log('independent account and roster read OK')
 }else if(c==='point'){
   await click('精确坐标与手动路径')
   await page.getByLabel('战场 X 坐标，英寸').fill('40.5')
   await page.getByLabel('战场 Y 坐标，英寸').fill('32.8')
   await click('添加路径点')
 }else if(c==='usage'){
   check(room&&latest,'NO_RECEIPT')
   console.log('confirmed tokens',latest.provider,latest.total,'pending',latest.pending,latest.phases.map(v=>[v.phase,v.calls,v.input,v.output]))
 }else if(c==='brief'){
   const v=await page.locator('body').innerText()
   const board=v.split('PLAYER TABLE').at(-1)
   console.log(board.match(/\nr\d+\n/)?.[0]?.trim(),v.match(/(?:Luna|DeepSeek)\s+已确认 [\d,]+ Tokens/)?.[0],board.slice(-310).replace(/PD-[\w-]+|[a-z0-9_\-+/=]{19,}|https?:\S+/gi,'…'))
 }else if(c==='battle'){
   await plain('已连接权威房间').first().waitFor({timeout:210000})
   await click('行动')
   await click('开始本轮任务')
   await click('指定先手 · 我方')
   await click('预备队 9')
   await page.getByRole('button',{name:/选择 Jim Raynor/}).first().click()
   await click('部署 · Jim Raynor')
   await command('point')
 }else if(c==='status')await status()
 else if(['army','match','prepare'].includes(c))await at('/'+c)
 else if(c.startsWith('tap '))await click(c.slice(4))
 else if(c.startsWith('part '))await page.getByText(c.slice(5)).first().click()
 else if(c.startsWith('index '))await page.getByRole('button').nth(Number(c.slice(6))).click()
 else if(['luna','deepseek'].includes(c)){
  check((!isPublic||verified)&&!used.has(c)&&new URL(page.url()).origin===origin,'LIMIT')
  if(!await page.getByTestId('model-deepseek').isVisible()){
   for(const label of ['对角壁垒','坚守阵地','重围'])await page.getByRole('button',{name:new RegExp('^'+label)}).first().click()
  }
  const own=page.getByRole('button',{name:'雷诺中线火力网',exact:true})
  await own.click()
  await page.getByRole('button',{name:/^本图对抗 .*(塔达林|达拉姆|圣堂武士阶层|奈拉齐姆|卡莱|Daelaam|Templar Caste|Tal'darim|Nerazim|Khalai)$/}).first().click()
  await page.getByTestId('model-'+c).click()
  const input=page.getByPlaceholder(c==='luna'?/^OpenAI .*Luna API Key/:/^DeepSeek API Key/)
  await input.waitFor()
  check(!await page.getByText(/✓ 在本房加密保存/).count(),'NO_REMEMBER')
  await click('授权本场 Plan、对战及副官按量计费')
  check(page.url().startsWith(origin+'/')&&await input.getAttribute('type')==='password'&&await page.getByText(/^✓ 授权本场 Plan/).count()===1,'PROVIDER')
  const bytes=isPublic?await readForRound(c):Buffer.from('ephemeral-fixture-only')
  try{await input.fill(bytes.toString('utf8'))}finally{bytes.fill(0)}
  used.add(c)
  await page.getByTestId('product-start-match').click()
  if(isPublic)await page.getByText(/正在生成对抗 Plan/).first().waitFor({timeout:30000});else return true
  console.log(c,'Plan progress visible')
 }else if(c==='buttons')console.log((await page.getByRole('button').allInnerTexts()).map((s,i)=>i+' '+s.replace(/\s+/g,' ').slice(0,50)).filter(s=>!s.includes('PD-')).join(' | ').slice(0,2300))
 else if(c==='where')console.log(new URL(page.url()).pathname.split('/')[1])
 else if(c==='exit')return false
 else throw Error('CHECK_COMMAND')
 return true
}
function report(e){console.log('failure',step,e.name,/^CHECK_\w+$/.test(e.message)?e.message:(e.stack?.match(/browser-trial.mjs:\d+/)?.[0]??''))}
try{
 await start()
 browser=await chromium.launch({headless:true})
 const rl=createInterface({input:process.stdin,terminal:false})
 console.log('ready',isPublic?'test site':'local')
 for await(const line of rl){
  try{
   for(const c of line.trim().split('|')){
    console.log('step',c)
    if(!await command(c)){rl.close();break}
    await sleep(650)
   }
  }catch(e){report(e)}
  console.log('done')
 }
}catch(e){report(e)}finally{
 await browser?.close()
 for(const child of children)child.kill('SIGTERM')
}
