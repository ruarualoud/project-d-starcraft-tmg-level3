import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {createRegistry,createTableBridge,readTable} from '../packages/client-domain/interaction-registry-v1.mjs';
import {controls,buttonId} from '../packages/client-domain/table-interactions-v1.mjs';
import {teachingEvidence,checkTeachingReply} from '../packages/product-composition/companion-teaching-v1.mjs';
const goal={id:'actions',focus:'actions',text:'',rule:'规则独立'};
const context={room:{stateRevision:2},viewer:{seatKey:'player1'},
  state:{phase:'movement',activeSideKey:'player1'},workbench:{}};
const facts=(screen,mode='table')=>teachingEvidence({context,screen,mode,question:'我现在该点什么？'});

test('only the owner removes a control, duplicates and disabled controls never guide a press',async()=>{
  const ui=createRegistry();
  let changes=0;
  const stop=ui.subscribe(()=>{changes++});
  const read=()=>readTable(goal,ui.snapshot(),2,'已校验');
  assert.equal(read().read_current_ui().blocked,'unmounted');
  const a=ui.mount({key:'actions',label:'行动',onPress:()=>assert.fail()});
  const old=read();
  assert.equal(old.read_interaction_result(),'已校验');
  assert.equal(old.describe_interaction('actions').onPress,undefined);
  const b=ui.mount({key:'actions',label:'另一个入口'});
  assert.equal(read().read_current_ui().blocked,'ambiguous');
  assert.deepEqual(read().list_available_interactions(),[]);
  a();a();
  assert.match(read().read_current_step().text,/另一个入口/);
  assert.equal(read().read_current_ui().blocked,'unverified');
  b();stop();
  assert.equal(changes,4);
  ui.mount({key:'actions',label:'行动',disabled:true});
  assert.match(read().explain_disabled('actions'),/暂不可用/);
  assert.equal(read().read_current_step().focus,'');
  assert.deepEqual(read().list_available_interactions(),[]);
  assert.equal(old.read_current_ui().ui,'actions');
  const lesson=await facts(read().read_current_ui());
  assert.equal(lesson.screen.control,null);
  assert.match(checkTeachingReply('按「行动」。',lesson).content,/暂不可用/);
});
test('bridge requires the current scope and revision and fails closed during overlapping navigation',()=>{
  const bridge=createTableBridge(), ui=createRegistry();
  ui.mount({key:'actions',label:'行动'});
  const reader=readTable(goal,ui.snapshot(),2);
  const off=bridge.connect('A:1',reader);
  assert.equal(bridge.read('A:1',2).ui,'actions');
  for(const [scope,rev] of [['B:1',2],['A:2',2],['A:1',1]])assert.equal(bridge.read(scope,rev),undefined);
  const overlap=bridge.connect('A:1',reader);
  assert.equal(bridge.read('A:1',2),undefined);
  off();assert.ok(bridge.read('A:1',2));overlap();
  assert.equal(bridge.read('A:1',2),undefined);
});
test('form order, map picker and disabled preview come from mounted fields at the same revision',async()=>{
  const ui=createRegistry();
  const read=()=>readTable({...goal,id:'form',focus:'form'},ui.snapshot(),2);
  const preview=ui.mount({key:'form',label:controls.formPreview.label,disabled:true,reason:'dice'});
  assert.match(read().read_current_step().text,/分配攻击骰/);
  const field=ui.mount({key:'form:choice',label:'能力选项',id:'field:choice',order:1});
  const other=ui.mount({key:'form:target',label:controls.pickTarget.label,order:0});
  assert.equal(read().read_current_ui().ui,'pickTarget');
  const map=ui.mount({key:'form:map',id:'target',order:-2});
  const lesson=await facts(read().read_current_ui());
  assert.equal(lesson.screen.gesture,'tap');
  assert.match(lesson.screen.previewBlocked,/分配攻击骰/);
  assert.match(lesson.screen.help,/合法目标/);
  assert.equal(checkTeachingReply('先点「预览」。',lesson).fallback,true);
  map();other();
  assert.match((await facts(read().read_current_ui())).screen.help,/能力选项/);
  field();preview();
  ui.mount({key:'form',label:controls.formPreview.label});
  assert.equal(read().read_current_ui().ui,'formPreview');
});
test('dynamic data stays local, prototype keys and stale or incompatible instructions are rejected',async()=>{
  const ui=createRegistry();
  ui.mount({key:'actor:private',id:'unit',label:'选择 本地私有名称'});
  const reader=readTable({...goal,id:'choose',focus:'actor:private'},ui.snapshot(),2,'private');
  assert.match(reader.read_current_step().text,/本地私有名称/);
  const screen=reader.read_current_ui();
  assert.doesNotMatch(JSON.stringify(screen),/私有|private/);
  const valid=await facts({...screen,label:'伪造名字',result:'伪造结果'});
  assert.doesNotMatch(JSON.stringify(valid),/伪造/);
  for(const bad of [{ui:'constructor'},{ui:'applyPass'},{revision:3},{step:'__proto__'}]){
    const lesson=await facts({...screen,...bad});
    assert.equal(lesson.staleScreen,true);
    assert.ok(checkTeachingReply('点「确认并应用」。',lesson).fallback);
  }
  const rules=await facts(screen,'rules');
  assert.equal(rules.screen,null);
  assert.deepEqual(rules.operations,[]);
});
test('archived first-round labels and map markers still resolve, without replaying a room',async()=>{
  const data=await readFile(new URL('../docs/development/wave3/first-round-teacher-20261217.steps.jsonl',import.meta.url),'utf8');
  const rows=data.trim().split('\n').map(line=>JSON.parse(line)).filter(r=>r.label||r.point);
  assert.equal(rows.length,53);
  for(const row of rows){
    const id=row.point?'ring':row.label.startsWith('选择 ')?'unit':row.label.includes('边 · ')?'edge':buttonId(row.label);
    assert.ok(id,row.label);
    const ui=createRegistry();
    ui.mount({key:'local',label:row.label,id});
    const read=readTable({id:controls[id].step,focus:'local',text:''},ui.snapshot(),2);
    const step=read.read_current_step();
    assert.ok(step.text.includes(row.label||'青色圆环'));
    assert.equal((await facts(read.read_current_ui())).staleScreen,false);
  }
});
