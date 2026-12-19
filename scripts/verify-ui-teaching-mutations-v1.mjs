// Offline component test. Both variants run the same teacher and UI reader.
// Only change UI copy, layout and the field render order in memory.
import assert from 'node:assert/strict';
import {viewLesson,followLesson,selectLesson,walkFirstRound} from './support/novice-teaching-walkthrough-v1.mjs';
import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const app=fileURLToPath(new URL('../apps/starcraft-tmg-expo/',import.meta.url));
const require=createRequire(path.join(app,'package.json'));
const {build}=require('esbuild');
const {chromium}=require('playwright');
const harness=`
import React,{useState} from 'react';
import {AuthoritativeBattleWorkspace} from '@/components/battlefield/authoritative-battle-workspace';
import {teachingEvidence} from '../../packages/product-composition/companion-teaching-v1.mjs';
window.evidence=()=>teachingEvidence({context:{room:{stateRevision:1},viewer:{seatKey:'player1'},
  state:{phase:'assault',activeSideKey:'player1'},workbench:{}},screen:window.sent,mode:'table',question:'下一步点什么'});
import {createRoot} from 'react-dom/client';
import {View,Pressable,Text} from 'react-native';
import {TableUIProvider,InteractionSurface,MapInteraction,useTableBridge,useInteraction,VisibleInteractions} from '@/lib/level3/table-interactions';
import {FirstRoundTeacher} from '@/components/battlefield/first-round-teacher';
import {NativeActionForm} from '@/components/battlefield/native-action-form';
import {guideStep} from '../../packages/client-domain/first-round-guide-v1.mjs';
import {controls} from '../../packages/client-domain/table-interactions-v1.mjs';

const scope='local';
const domain={actionType:'ranged_attack',parameterSchema:{
  required:['choice','targetUnitId'],
  properties:{choice:{enum:['练习武器']},targetUnitId:{enum:['target-a','target-b']}}
}};
function Demo() {
  const bridge=useTableBridge();
  window.read=()=>bridge.read(scope,1);
  const [mode,setMode]=useState('table');
  const [preview,setPreview]=useState(null);
  const [picker,setPicker]=useState(null);
  const goal=guideStep({ready:true,round:1,phase:'assault',panel:'actions',native:'ranged_attack',legal:true,preview});
  return <InteractionSurface scope={scope} revision={1} goal={goal} enabled highlight={mode==='table'} result="">
    <FirstRoundTeacher scope={scope} step={goal} mode={mode} setMode={setMode} round={1} phase="assault" revision={1} models={[]} />
    <View style={{flexDirection:'column'}}>
      <VisibleInteractions visible={!preview}>
        <View style={preview?{display:'none'}:{}}>
          <NativeActionForm domain={domain} names={{'target-a':'练习靶甲','target-b':'练习靶乙'}} disabled={false}
            onPickTarget={(eligible,select)=>setPicker(()=>()=>{select(eligible[0]);setPicker(null)})}
            onPreview={values=>{window.submitted=values;setPreview('ranged_attack')}} />
        </View>
      </VisibleInteractions>
      {picker && <><MapInteraction id="target"/><button onClick={picker}>地图上的靶甲</button></>}
      {preview && <Confirm/>}
    </View>
  </InteractionSurface>;
}
function Confirm() {
  const label=controls.apply.label;
  const focus=useInteraction('apply',label);
  return <Pressable accessibilityRole="button" accessibilityLabel={label} testID={focus?'teacher-focus':undefined}
    onPress={()=>{window.applied=true}}><Text>{label}</Text></Pressable>
}
const root=createRoot(document.querySelector('main'));
root.render(<TableUIProvider><Demo/></TableUIProvider>);

// Public room projections for a two-seat UI regression. Only the test
// referee sees this fixture. Neither student's next click is scripted.
window.showFrame=(seat,frame)=>{
  const {stateRevision,actor,phase,type,placed}=frame;
  const sideKey='player'+seat, pieceId='squad-'+seat, modelId='model-'+seat;
  const onField=placed.includes(seat);
  const state={round:type?1:2,phase,activeSideKey:'player'+actor,
    scores:{player1:0,player2:0},pieces:[{id:pieceId,name:seat===1?'前锋':'后卫',sideKey,
      isOnField:onField,isInReserves:!onField,models:[{id:modelId}]}]};
  const action={actionType:type};
  if(type==='choose_first_actor')action.chosenFirstActorSideKey=sideKey;
  if(type==='finish_activation')Object.assign(action,{pieceId,constraints:{windowStage:'after_action'}});
  const deploy={actionType:'deploy',pieceId,parameterKind:'official_standard_reserve_deploy_path_v1',
    domainId:'reserve',constraints:{maxDistanceMilliInches:6000,
    modelProfiles:[{modelId,shape:'round',widthMilliInches:1000,depthMilliInches:1000}],
    entrySegments:[{segmentId:'entry',side:seat===1?'top':'bottom',startInches:1,endInches:25}]}};
  const available=actor===seat && type;
  const view={roomProjection:{room:{roomId:'class',stateRevision},state,
      viewer:{seatKey:sideKey,capabilities:['preview','apply','confirm','read_legal_space']}},
    legalSpace:{stateRevision,finiteActions:available && type!=='deploy'?[{actionKey:'act',action}]:[],
      parameterDomains:available && type==='deploy'?[deploy]:[]},
    ...(type?{}:{battleWorkbench:{stateRevision,scoreboard:[1,2].map(n=>({sideKey:'player'+n,playerName:'P'+n,score:0}))}})};
  window.provider={view,connection:{roomId:'class',visible:true,online:true,canRequestAuthoritativeIntent:true},
    async dispatch(request){
      if(request.type==='read_replay')return {ok:true,replay:{stateRevision:stateRevision+1}};
      if(!available)return {ok:false};
      if(type==='deploy' ? request.type==='preview_parameterized' : request.type==='preview_finite'){
        if(type==='deploy' && (request.domainId!=='reserve' || !request.parameters))throw Error('missing deployment');
        view.pendingPreview={previewId:'p'+stateRevision,core:{action,result:{events:[]}}};
        return {ok:true};
      }
      if(request.type==='confirm_and_apply_preview' && request.previewId===view.pendingPreview?.previewId){
        await window.confirmInFixture(seat,stateRevision);
        return {ok:true};
      }
      return {ok:false};
    }};
  root.render(<TableUIProvider><AuthoritativeBattleWorkspace/></TableUIProvider>);
};

window.board=(uncertain)=>{
  window.confirmations=0;
  const action={actionType:'choose_first_actor',chosenFirstActorSideKey:'player1'};
  const view={roomProjection:{room:{roomId:'offline',stateRevision:1},
    viewer:{seatKey:'player1',capabilities:['preview','apply','confirm','read_legal_space']},
    state:{round:1,phase:'start_of_round',activeSideKey:'player1',pieces:[]}},
    legalSpace:{stateRevision:1,finiteActions:[{actionKey:'first',action}]}};
  window.provider={view,connection:{roomId:'offline',visible:true,online:true,canRequestAuthoritativeIntent:true},
    dispatch:async request=>{
      if(request.type==='preview_finite'){
        view.pendingPreview={previewId:'offline',core:{action,result:{events:[]}}};
        return {ok:true};
      }
      if(request.type==='confirm_and_apply_preview'){
        window.confirmations++;
        // Cached projection recovery returns ok even though the operation may have timed out.
        if(uncertain)return {ok:true,offline:true,outcome:'cached_projection_recovered',
          view:{recovery:{authoritativeOutcomeUncertain:false}}};
      }
      if(request.type==='confirm_and_apply_preview' || request.type==='revalidate_authority'){
        view.pendingPreview=null;
        view.roomProjection={...view.roomProjection,room:{roomId:'offline',stateRevision:2},
          state:{...view.roomProjection.state,round:2,scores:{player1:0,player2:1}}};
        view.legalSpace=null;
        view.battleWorkbench={stateRevision:1,scoreboard:[]};
        if(uncertain) {
          view.battleWorkbench={stateRevision:2,scoreboard:[{sideKey:'player1',playerName:'P1',score:0},{sideKey:'player2',playerName:'P2',score:1}]};
        }
        return {ok:true};
      }
      if(request.type==='read_replay'){
        if(uncertain)throw Error('CACHE_RECOVERY_IS_NOT_AN_APPLY');
        await new Promise(resolve=>{window.releaseReplay=resolve});
        view.phase='ready';
        return {ok:true,replay:{stateRevision:2}};
      }
      if(request.type==='load_battle_workbench' && !window.retrying){
        // A matching revision alone is insufficient. The incomplete panel
        // must not end the lesson or expose an obsolete score.
        view.battleWorkbench={stateRevision:2,scoreboard:[{sideKey:'player1',playerName:'P1',score:8}]};
        return {ok:false};
      }
      if(request.type==='load_battle_workbench' && window.retrying){
        view.battleWorkbench={stateRevision:2,scoreboard:[{sideKey:'player1',playerName:'P1',score:0},{sideKey:'player2',playerName:'P2',score:1}]};
        return {ok:true};
      }
      return {ok:false};
    }};
  root.render(<TableUIProvider><AuthoritativeBattleWorkspace/></TableUIProvider>);
};
`;
async function bundle(changed){
  const plugin={name:'offline',setup(builder){
    builder.onResolve({filter:/^@\/lib\/i18n$/},()=>({path:'lang',namespace:'stub'}));
    builder.onLoad({filter:/^lang$/,namespace:'stub'},()=>({contents:"export const useI18n=()=>({lang:'zh'})"}));
    builder.onResolve({filter:/client-domain-provider$/},()=>({path:'provider',namespace:'stub'}));
    builder.onLoad({filter:/.*/,namespace:'stub'},()=>({contents:`
      export const useLevel3ClientDomain=()=>window.provider || ({companionProduct:{
        readActive:async()=>{
          if(window.pause)await new Promise(resolve=>{window.resume=resolve});
          return {ok:true,conversationId:'local',standardCards:[{name:'测试副官'}]};
        },
        send:async input=>{window.sent=input.teaching;
          if(window.limited)return {ok:false,reason:'PRODUCT_COMPANION_TRIAL_LIMIT_REACHED',pendingParticipantId:'any'};
          return {ok:true,messages:[{content:'离线接收'}],replies:[{promptLayers:{teaching:{revision:1}}}]}}
      }})`}));
    if(changed)builder.onLoad({filter:/table-interactions-v1\.mjs$|native-action-form\.tsx$/},async({path})=>{
      const src=await fs.readFile(path,'utf8');
      const contents=src.replace("button('战局',","button('核对比分',").replace("button('行动',","button('部队指令',").replace('预览此行动','核对此次行动').replace('在战桌上选目标','去地图挑目标')
        .replace('Object.entries(form.fields).map','Object.entries(form.fields).reverse().map');
      assert.notEqual(contents,src);
      return {contents,loader:path.endsWith('tsx')?'tsx':'js'};
    });
  }};
  const result=await build({absWorkingDir:app,stdin:{contents:changed?harness.replace("flexDirection:'column'","flexDirection:'row-reverse'"):harness,
    loader:'tsx',resolveDir:app},bundle:true,write:false,platform:'browser',jsx:'automatic',
    nodePaths:(process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean),alias:{'@':app,'react-native':'react-native-web'},
    resolveExtensions:['.web.tsx','.web.ts','.web.js','.mjs','.tsx','.ts','.js','.jsx','.json'],
    mainFields:['browser','module','main'],loader:{'.jpg':'empty','.png':'empty','.webp':'empty','.mp3':'empty','.wav':'empty','.js':'jsx','.ttf':'empty'},
    logLevel:'error',
    define:{'process.env':'{}','process.env.EXPO_PUBLIC_STARCRAFT_TMG_LOCAL_WEB_EXPORT':'"1"','process.env.NODE_ENV':'"production"',global:'globalThis',__DEV__:'false'},plugins:[plugin]});
  return result.outputFiles[0].text;
}

// A short sample of legal menu shapes, not a second rules implementation.
async function practiceRound(browser,script){
  const phases=[
    ['start_of_round',1,'resolve_mission'],
    ['movement',1,'choose_first_actor'],
    ['movement',1,'deploy'],['movement',1,'finish_activation'],
    ['movement',2,'deploy'],['movement',2,'finish_activation'],
    ...['movement','assault','combat'].flatMap(phase=>[
      ...(phase==='movement'?[]:[[phase,1,'choose_first_actor']]),
      [phase,1,'pass'],[phase,2,'pass']]),
    ...['determine_current_product_mission_marker_control','score_mission','check_mission_end_game',
      'resolve_current_product_end_of_round_effects','resolve_current_product_cleanup_refresh',
      'resolve_current_product_next_round_initiative'].map(type=>['cleanup',1,type]),
    ['start_of_round',1,null],
  ];
  let revision=0;
  const pages=[],placed=[],log=[],errors=[];
  const frame=()=>{
    const [phase,actor,type]=phases[revision];
    return {stateRevision:revision,phase,actor,type,placed};
  };
  const publish=(page,i)=>page.evaluate(([seat,data])=>window.showFrame(seat,data),[i+1,frame()]);
  try {
    for(let i=0;i<2;i++){
      const page=await browser.newPage({offline:true,viewport:{width:1460,height:980}});
      pages.push(page);
      page.on('pageerror',err=>{errors.push(err);console.error(err.message.slice(0,140))});
      await page.exposeFunction('confirmInFixture',async(seat,expected)=>{
        assert.equal(expected,revision);
        assert.equal(seat,i+1);
        assert.equal(frame().actor,seat);
        if(frame().type==='deploy')placed.push(seat);
        revision++;
        await Promise.all(pages.map(publish));
      });
      await page.setContent('<main></main>');
      await page.addScriptTag({content:script});
      await publish(page,i);
      await page.getByTestId('first-round-teacher').getByText(/第一次玩.*教操作.*教游戏/).waitFor();
      await selectLesson(page,'教操作');
    }
    const end=await walkFirstRound(pages,async row=>{
      log.push(row);
      if(row.blocked || row.point || row.done || row.hint.includes('第一轮已结算'))
        console.log('practice',row.seat,row.hint);
    });
    assert.deepEqual(errors,[]);
    assert.equal(revision,phases.length-1);
    assert.deepEqual(placed,[1,2]);
    assert.equal(log.filter(row=>row.point).length,2);
    assert.equal(log.filter(row=>row.done).length,2);
    assert.deepEqual(end.scores,[0,0]);
    for(const page of pages){
      await page.getByText(/核对完双方得分后/).waitFor();
      await selectLesson(page,'退出带练');
      assert.equal(await page.getByTestId('teacher-focus').count(),0);
    }
    console.log('two-seat UI fixture',revision,'confirmations',log.filter(row=>!row.done).length,'guided inputs');
  } finally {
    await Promise.all(pages.map(page=>page.close()));
  }
}

const browser=await chromium.launch({args:['--disable-background-networking'],headless:true});
try {
  for(const changed of [false,true]){
    const script=await bundle(changed);
    if(!changed)await practiceRound(browser,script);
    const page=await browser.newPage({offline:true,viewport:{width:changed?680:1120,height:820}});
    const errors=[];
    page.on('pageerror',err=>{errors.push(err);console.error(err.stack?.slice(0,380))});
    page.setDefaultTimeout(15000);
    await page.setContent('<main></main>');
    await page.addScriptTag({content:script});
    const hint=page.getByTestId('teacher-instruction');
    const focus=page.getByTestId('teacher-focus');
    const click=name=>page.getByRole('button',{name,exact:true}).click();
    const check=async (id,pattern)=>{
      await hint.filter({hasText:pattern}).waitFor();
      assert.equal((await page.evaluate(()=>window.read())).ui,id);
    };
    const choice=async()=>{
      await check('field:choice',/能力选项/);
      await click('请副官讲解');
      await page.getByTestId('teacher-reply').waitFor();
      const lesson=await page.evaluate(()=>window.evidence());
      assert.match(lesson.screen.help,/能力选项/);
      assert.equal(lesson.screen.control,null);
      assert.equal(await page.getByTestId('teacher-field').innerText(),'能力选项');
      await click('练习武器');
    };
    const target=async()=>{
      const name=changed?'去地图挑目标':'在战桌上选目标';
      await check('pickTarget',name);
      assert.equal(await focus.getAttribute('aria-label'),name);
      await focus.click();
      await check('target',/高亮的合法目标/);
      assert.equal(await focus.count(),0);
      await click('地图上的靶甲');
    };
    if(changed){await target();await choice()}else{await choice();await target()}
    const preview=changed?'核对此次行动':'预览此行动';
    await check('formPreview',preview);
    assert.equal(await focus.getAttribute('aria-label'),preview);
    await click('请副官讲解');
    await page.getByTestId('teacher-reply').waitFor();
    const screen=await page.evaluate(()=>window.sent);
    assert.equal(screen.ui,'formPreview');
    assert.equal(screen.label,undefined);
    const evidence=await page.evaluate(()=>window.evidence());
    assert.equal(evidence.screen.control,preview);
    await page.evaluate(()=>{window.pause=true;window.sent=null});
    await click('请副官讲解');
    await page.waitForFunction(()=>!!window.resume);
    await focus.click();
    await check('apply',/确认并应用/);
    await page.evaluate(()=>window.resume());
    await page.getByRole('button',{name:'请副官讲解',exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>window.sent),null);
    assert.equal(await page.getByTestId('teacher-reply').count(),0);
    assert.equal(await page.evaluate(()=>window.applied),undefined);
    assert.deepEqual(await page.evaluate(()=>window.submitted),{targetUnitId:'target-a',choice:'练习武器'});
    await page.evaluate(()=>{window.pause=false;window.limited=true});
    await click('请副官讲解');
    await page.getByTestId('teacher-reply').filter({hasText:'试用次数已用完'}).waitFor();
    assert.equal(await page.getByRole('button',{name:'继续上次提问'}).count(),0);
    assert.equal((await focus.count()),1);
    await click('教游戏');
    assert.equal(await focus.count(),0);
    assert.doesNotMatch(await hint.innerText(),/核对此次行动|预览此行动|确认并应用/);
    await page.evaluate(changed=>window.board(changed),changed);
    await page.getByRole('button',{name:'教操作',exact:true}).waitFor();
    await click('教操作');
    const actionName=changed?'部队指令':'行动';
    await click('视线 LOS');
    await hint.filter({hasText:'观察模型'}).waitFor();
    await click('测距');
    await hint.filter({hasText:'第一个位置'}).waitFor();
    const board=page.getByLabel(/^战场；/).first();
    await board.scrollIntoViewIfNeeded();
    const bounds=await board.boundingBox();
    assert.ok(bounds?.width && bounds?.height);
    const point=ratio=>page.mouse.click(bounds.x+bounds.width*ratio,bounds.y+bounds.height*0.5);
    await point(.48);
    await hint.filter({hasText:'第二个位置'}).waitFor();
    await point(.52);
    await hint.filter({hasText:'退出测距'}).waitFor();
    assert.equal(await focus.getAttribute('aria-label'),'测距');
    assert.match(await page.getByTestId('battlefield-tool-result').innerText(),/\d+\.\d+″/);
    await focus.click();
    console.log('tools LOS → ruler → two points → exit');
    await hint.filter({hasText:'「'+actionName+'」'}).waitFor();
    assert.equal(await focus.getAttribute('aria-label'),actionName);
    await click('定位当前操作');
    assert.equal(await focus.getAttribute('aria-label'),actionName);
    assert.equal(await focus.evaluate(el=>el.getBoundingClientRect().top<innerHeight && el.getBoundingClientRect().bottom>0),true);
    await focus.click();
    await hint.filter({hasText:'「预览」'}).waitFor();
    await focus.click();
    await hint.filter({hasText:'「确认并应用」'}).waitFor();
    assert.equal(await focus.count(),1);
    // The instruction explains that the player should wait after pressing.
    // The visible confirmation itself must remain actionable for the student.
    assert.equal((await viewLesson(page)).label,await focus.getAttribute('aria-label'));
    console.log('workspace',actionName,'→ 预览 → 确认并应用');
    await followLesson(page,await viewLesson(page));
    if(changed) {
      await hint.filter({hasText:'不要重复确认'}).waitFor();
      const recovery=await viewLesson(page);
      assert.match(recovery.label,/重新校验/);
      await followLesson(page,recovery);
    } else {
      await hint.filter({hasText:'正在核对回放'}).waitFor();
      assert.equal((await viewLesson(page)).wait,true);
      assert.equal(await focus.count(),0);
      await page.getByTestId('teacher-elapsed').waitFor();
      await page.evaluate(()=>window.releaseReplay());
    }
    await hint.filter({hasText:'第一轮已结算'}).waitFor();
    const review=await viewLesson(page);
    assert.equal(review.done,undefined);
    assert.equal(review.label,changed?'核对比分':'战局');
    await followLesson(page,review);
    if(!changed) {
      await hint.filter({hasText:'重试读取资料'}).waitFor();
      const retry=await viewLesson(page);
      assert.equal(retry.done,undefined);
      assert.equal(await page.getByTestId('battle-score').count(),0);
      await page.evaluate(()=>{window.retrying=true});
      await followLesson(page,retry);
    }
    await page.getByTestId('battle-status-heading').waitFor();
    const completed=await viewLesson(page);
    assert.equal(completed.done,true);
    assert.deepEqual(completed.scores,[0,1]);
    assert.equal(await page.evaluate(()=>window.confirmations),1);
    console.log('single confirm →',changed?'revalidate':'replay + retry read',review.label,'→ visible scores');
    assert.deepEqual(errors,[]);
    console.log(changed?'changed':'baseline',changed?'target → choice':'choice → target',preview,'→ 确认并应用, no automatic apply');
    await page.close();
  }
}finally{await browser.close()}
