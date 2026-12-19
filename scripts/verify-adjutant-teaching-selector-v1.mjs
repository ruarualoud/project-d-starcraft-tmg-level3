// Offline Web check. Drive the floating product panel and a mounted table control.
// Capture sends at the client boundary, without a room credential or a model.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {teachingMode, teachingEvidence} from '../packages/product-composition/companion-teaching-v1.mjs';

const app=fileURLToPath(new URL('../apps/starcraft-tmg-expo/',import.meta.url));
const require=createRequire(path.join(app,'package.json'));
const {build}=require('esbuild');
const {chromium}=require('playwright');
const harness=`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {TacticalAdjutantPanel} from '@/components/character/tactical-adjutant-panel';
import {TableUIProvider,InteractionSurface,useInteraction} from '@/lib/level3/table-interactions';
const roomId='product-local', seatKey='player1';
const chat={ok:true,conversationId:'local',seatKey,userParticipantId:'me',status:'active',
  companions:[{participantId:'jim',packageRef:{id:'starcraft-tmg.companion.jim_raynor'}}],
  participants:[{participantId:'me',label:'玩家'},{participantId:'jim',label:'吉姆·雷诺'}],
  messages:[],turnCounter:0};
window.sent=[];
window.domain={connection:{visible:true,online:true,roomId},
  view:{roomProjection:{viewer:{seatKey,roleMode:'player'},room:{stateRevision:7}}},
  productRoomKey:{read:async()=>({ok:true,provider:{enabled:true,configured:true}})},
  companionProduct:{status:async()=>({ok:true}),catalogue:async()=>({ok:true}),
    readActive:async()=>chat,send:async input=>{
      window.sent.push(input);
      const n=window.sent.length;
      return {...chat,messages:[{turnId:'u'+n,participantId:'me',turnSequence:n,content:input.content}]};
    }}};
function Control(){
  useInteraction('actions','行动',false,'actions');
  return <button>行动</button>;
}
createRoot(document.querySelector('main')).render(<TableUIProvider>
  <InteractionSurface enabled revision={7} scope={JSON.stringify([roomId,seatKey])}
    goal={{id:'actions',focus:'actions',text:'',rule:''}}><Control/></InteractionSurface>
  <TacticalAdjutantPanel variant="floating"/>
</TableUIProvider>);`;
const {outputFiles}=await build({
  absWorkingDir:app,stdin:{contents:harness,loader:'tsx',resolveDir:app},
  bundle:true,write:false,platform:'browser',jsx:'automatic',logLevel:'silent',
  nodePaths:(process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean),
  alias:{'@':app,'react-native':'react-native-web'},
  loader:{'.png':'empty','.jpg':'empty','.webp':'empty','.js':'jsx'},
  define:{'process.env':'{}','process.env.EXPO_OS':'"web"','process.env.NODE_ENV':'"production"',global:'globalThis',__DEV__:'false'},
  plugins:[{name:'offline',setup(builder){
    const shims={
      '@react-navigation/native':'export const useIsFocused=()=>true',
      '@/lib/i18n':"export const useI18n=()=>({lang:'zh'})",
      '@/lib/level3/client-domain-provider':'export const useLevel3ClientDomain=()=>window.domain',
    };
    builder.onResolve({filter:/^@/},({path})=>Object.hasOwn(shims,path)?{path,namespace:'offline'}:undefined);
    builder.onLoad({filter:/.*/,namespace:'offline'},({path})=>({contents:shims[path]}));
  }}],
});
const browser=await chromium.launch({args:['--disable-background-networking'],headless:true});
try {
  for(const width of [1440,390]) {
    const page=await browser.newPage({offline:true,viewport:{width,height:900}});
    const errors=[];
    page.on('pageerror',error=>{errors.push(error);console.error(error.message);});
    page.setDefaultTimeout(5000);
    await page.setContent('<main></main>');
    await page.addScriptTag({content:outputFiles[0].text});
    await page.getByText('战术通讯',{exact:true}).first().click();
    const control=id=>page.getByTestId('companion-chat-'+id);
    const choose=mode=>control('mode-'+mode).click();
    const input=control('input'), send=control('send');
    const checkLayout=async mode=>{
      const choices=control('modes');
      await input.evaluate(el=>el.scrollIntoView({block:'center'}));
      const top=await choices.boundingBox(), bottom=await send.boundingBox();
      assert.ok(top.x>=0 && top.x+top.width<=width && top.y>=0 && bottom.y+bottom.height<=900);
      assert.equal(await control('mode-'+mode).getAttribute('aria-pressed'),'true');
      assert.equal(await choices.getByRole('button',{pressed:true}).count(),1);
      if (process.argv.includes('--screenshots')) {
        await page.screenshot({path:`build/teaching-selector/${mode}-${width}.png`,
          clip:{x:top.x-6,y:top.y-6,width:top.width+12,height:bottom.y+bottom.height-top.y+12}});
      }
    };
    const sent=()=>page.evaluate(()=>window.sent);
    const submit=async()=>{await send.click();return (await sent()).at(-1);};
    await input.waitFor();
    assert.ok(await send.isDisabled());
    await choose('table');
    assert.equal((await sent()).length,0);
    assert.equal(await input.inputValue(),'');
    assert.equal(await send.innerText(),'问下一步');
    await checkLayout('table');
    const first=await submit();
    assert.equal(teachingMode(first.content,first.teaching),'table');
    assert.equal(first.teaching.ui,'actions');
    const evidence=await teachingEvidence({context:{room:{stateRevision:7},viewer:{seatKey:'player1'},
      state:{phase:'movement',activeSideKey:'player1'},workbench:{}},
      screen:first.teaching,mode:'table',question:first.content});
    assert.equal(evidence.screen.control,'行动');
    await input.fill('然后呢？');
    assert.equal((await submit()).content,'【教操作】然后呢？');
    await choose('rules');
    assert.equal(await send.innerText(),'问规则');
    await checkLayout('rules');
    const rules=await submit();
    assert.equal(teachingMode(rules.content,rules.teaching),'rules');
    assert.equal(rules.teaching,undefined);
    const phase=await teachingEvidence({context:{room:{stateRevision:7},viewer:{seatKey:'player1'},
      state:{phase:'movement',activeSideKey:'player1'},workbench:{}},mode:'rules',question:rules.content});
    assert.equal(phase.topic,'movement');
    assert.equal(phase.screen,null);
    await input.fill('战桌怎么操作才算合法？');
    await choose('table');
    await choose('rules');
    assert.equal(await input.inputValue(),'战桌怎么操作才算合法？');
    const mixed=await submit();
    assert.equal(mixed.teaching,undefined);
    assert.equal(teachingMode(mixed.content),'rules');
    assert.doesNotMatch(await control('transcript').innerText(),/【教/);
    await choose('chat');
    assert.ok(await send.isDisabled());
    await input.fill('聊聊你的故事');
    const chat=await submit();
    assert.equal(chat.content,'聊聊你的故事');
    assert.equal(teachingMode(chat.content,chat.teaching),null);
    await page.evaluate(()=>{window.domain.view.roomProjection.room.stateRevision++;});
    await choose('table');
    await send.click();
    await control('error').filter({hasText:'打开战桌'}).waitFor();
    assert.equal((await sent()).length,5);
    await choose('rules');
    assert.equal(await control('error').count(),0);
    assert.deepEqual(errors,[]);
    console.log(width,'OK: default controls, follow-up, rules, explicit priority, chat, stale table');
    await page.close();
  }
} finally {await browser.close();}
