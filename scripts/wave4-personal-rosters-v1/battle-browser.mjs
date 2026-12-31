import assert from 'node:assert/strict'

// Isolated demo seats only. No upstream transport, even if a billing prompt is accepted.
export async function exerciseTable(page,second){
  const local=s=>new URL(s.url()).hostname==='127.0.0.1'
  assert(local(page)&&local(second))
  const tap=(s,t)=>s.getByText(t,{exact:true}).filter({visible:true}).first().click({timeout:60000})
  const choose=(s,t)=>s.getByRole('button',{name:t,exact:true}).first().click({timeout:60000})
  const entries=(s,t)=>s.locator('[data-testid^="unit-row-"]').filter({hasText:t}).first()
  async function fits(s){
    const nodes=await s.evaluate(()=>['battlefield-map-viewport','table-ready','decision-dock'].map(id=>{
      const el=document.querySelector('[data-testid="'+id+'"]'),r=el.getBoundingClientRect()
      return {height:r.height,inside:r.top>=0&&r.bottom<=innerHeight+1,overflow:el.scrollHeight-el.clientHeight}
    }))
    assert(nodes.every(n=>n.inside&&n.height>110))
    assert(nodes[0].overflow<=2)
  }
  async function deploy(s,n,name){
    await tap(s,'行动')
    await fits(s)
    if(s===page)await tap(s,'指定先手 · 我方')
    await tap(s,'预备队 '+n)
    if(s===page){
      const row=entries(s,'Immortal')
      await row.getByText('升级效果与技能').click()
      assert((await row.innerText()).includes('左侧相位干扰炮'))
      await row.getByText('加备注').click()
      await s.getByTestId('piece-note').fill('右路')
      await row.getByText('保存备注').click()
      assert((await row.innerText()).includes('右路'))
    }else{
      const row=entries(s,'Jim Raynor')
      await row.getByText('升级效果与技能').click()
      assert(await row.evaluate(el=>el.scrollWidth<=el.clientWidth+2))
    }
    await s.getByRole('button',{name:new RegExp('选择 '+name)}).first().click()
    await tap(s,'部署 · '+name)
    await tap(s,'精确坐标与手动路径')
    const guide=(await s.locator('body').innerText()).split('个模型 · ').at(-1)
    const x=guide.includes('27–54 in')?'40.5':'13.5'
    await s.getByLabel('战场 X 坐标，英寸').fill(x)
    await s.getByLabel('战场 Y 坐标，英寸').fill('33')
    await tap(s,'添加路径点')
    await tap(s,'完成入场')
    console.log('Submitted deployment',name)
  }
  await deploy(page,8,'Alarak')
  await tap(page,'前置水晶塔')
  await page.getByLabel('横向位置（英寸）').fill('19')
  await page.getByLabel('纵向位置（英寸）').fill('15')
  await tap(page,'发动 前置水晶塔')
  await tap(page,'模型与语音')
  await page.getByText("Tal'darim Pylon · player1",{exact:true}).first().waitFor({timeout:65000})
  await tap(page,'模型与语音')
  await tap(page,'结束本单位激活')
  console.log('First turn choice and proxy pylon accepted')
  await deploy(second,9,'Jim Raynor')
  await tap(page,'模型与语音')
  await choose(page,'Jim Raynor · player2')
  await tap(page,'视线 LOS')
  await tap(page,'模型与语音')
  await choose(page,"Tal'darim Pylon · player1")
  await page.getByTestId('pd-los-result').getByText(/S2.*S3/).waitFor({timeout:60000})
  await tap(page,'视线 LOS')
  await tap(page,'视野')
  await page.locator('#pd-field').waitFor({state:'attached'})
  await tap(page,'视野')
  const info=page.getByTestId('unit-inspector')
  await info.getByText('固有技能 · 3').waitFor({timeout:30000})
  const text=await info.innerText()
  assert(text.indexOf('基础值')<text.indexOf('已装备的基础武器')&&text.indexOf('已装备的基础武器')<text.indexOf('固有技能'))
  for(const token of ['命令','自由战士','指挥官','BULKY','PIERCE','ANTI-EVADE','SIDEARM','PINPOINT','已装备的基础武器 · 3'])assert(text.includes(token),token)
  assert(!text.includes('加备注')&&!text.includes('BURST FIRE'))
  await tap(page,'其他武器资料（未列入当前装备）')
  assert((await info.innerText()).includes('BURST FIRE'))
  console.log('Opponent unit, actual loadout, weapon effects and reference OK')
  const calls=[]
  await page.route('**/turns',async route=>{
    calls.push(route.request().headers()['x-pd-companion-billing']==='deepseek-project')
    await route.fulfill({status:403,json:{ok:false,reason:'LOCAL_REQUEST_STOPPED'}})
  })
  await page.getByTestId('battle-companion-footer').getByText('战术通讯').click()
  await tap(page,'打开或恢复会话')
  const input=page.getByTestId('companion-chat-input')
  await input.fill('取消测试',{timeout:45000})
  const confirm=page.waitForEvent('dialog')
  await tap(page,'发送')
  assert((await confirm).message().includes('DeepSeek'))
  assert.equal(await input.inputValue(),'取消测试')
  assert.equal(calls.length,0)
  const handlers=page.listeners('dialog')
  try{
    page.removeAllListeners('dialog')
    page.on('dialog',d=>d.type()==='confirm'&&d.message().includes('DeepSeek')?d.accept():d.dismiss())
    const intercepted=page.waitForResponse(r=>r.url().endsWith('/turns'))
    await tap(page,'发送')
    await intercepted
    assert.deepEqual(calls,[true])
  }finally{
    page.removeAllListeners('dialog')
    handlers.forEach(h=>page.on('dialog',h))
  }
  console.log('Cancellation retained draft, confirmed mock isolated')
  await tap(second,'结束本单位激活')
  await page.reload({waitUntil:'domcontentloaded'})
  await tap(page,'行动')
  await tap(page,'预备队 7')
  await page.getByTestId('reserve-rows').getByText('右路',{exact:true}).waitFor()
  console.log('Note restored on same piece')
}
