// Public UI readiness check. No account, API key, model dispatch, room or saved browser state.
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const origin='https://192.144.128.100'
const invitation=readFileSync(new URL('../../build/showcase-launch-20261227-Cr9RPs/测试码.txt',import.meta.url),'utf8').trim()
let step='open'
async function run(){
 const browser=await chromium.launch({headless:true})
 try{
  const page=await browser.newPage({locale:'zh-CN',viewport:{width:1480,height:1050},serviceWorkers:'block'})
  page.setDefaultTimeout(140000)
  let blocked=0
  await page.route('**/*',route=>{
   const r=route.request(),u=new URL(r.url())
   if(u.origin!==origin)return route.abort()
   if(!['GET','HEAD'].includes(r.method())&&u.pathname.startsWith('/starcraft-tmg-level3/product/v1/preparation/')){
    if(!['recommend','start','cancel','status'].includes(u.pathname.split('/').pop())){
     ++blocked
     return route.abort()
    }
   }
   return route.continue()
  })
  await page.goto(origin+'/',{waitUntil:'domcontentloaded'})
  assert.equal(new URL(page.url()).origin,origin)
  await page.getByPlaceholder('输入测试码').fill(invitation)
  await page.locator('form button').first().click()
  step='pve'
  const tap=s=>page.getByText(s,{exact:true}).first().click()
  await tap('人机对战')
  await page.getByText(/Standard 2000 · 选择地图/).first().click()
  for(const text of ['对角壁垒','Hold Position','GAUNTLET'])await page.getByRole('button',{name:new RegExp('^'+text)}).first().click()
  await page.getByRole('button',{name:/^本图对抗/}).first().click()
  step='select'
  await page.getByTestId('model-luna').click()
  await page.getByPlaceholder(/^OpenAI .*Luna API Key/).fill('test-placeholder-only')
  await tap('授权本场 Plan、对战及副官按量计费')
  const begin=Date.now()
  const start=page.waitForResponse(r=>r.url().endsWith('/preparation/start'))
  step='start'
  await page.getByTestId('product-start-match').click()
  const r=await start
  console.log('public readiness response',r.status(),Date.now()-begin,'ms')
  if(r.ok()){
   await tap('取消后续请求')
   console.log('endpoint reachable, cancelled before dispatch')
   return
  }
  step='explanation'
  assert.equal(r.status(),422)
  await page.getByText(/测试服暂时无法连接 Luna。未发送本次模型请求/).first().waitFor({timeout:15000})
  step='switch back'
  await page.getByTestId('model-deepseek').click()
  assert.equal(await page.getByPlaceholder(/^DeepSeek API Key/).inputValue(),'')
  await page.getByText('授权本场 Plan、对战及副官按量计费',{exact:true}).waitFor()
  assert.equal(blocked,0)
  console.log('connection failure visible, DeepSeek available, key and consent reset, no model request')
 }finally{await browser.close()}
}
run().catch(e=>{console.error('stopped at',step,e.name);process.exitCode=1})
