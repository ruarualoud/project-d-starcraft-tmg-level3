import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {beforeEach,afterEach,expect,test,vi} from 'vitest';
const f=vi.hoisted(()=>({api:null as any}));
vi.mock('@/lib/level3/client-domain-provider',()=>({useLevel3ClientDomain:()=>({productRoomKey:f.api})}));
vi.mock('@/lib/i18n',()=>({useI18n:()=>({lang:'zh'})}));
vi.mock('react-native',()=>({Pressable:'native-button',Text:'native-text',TextInput:'native-input',View:'native-view',StyleSheet:{create:(x:any)=>x}}));
import {ProductRoomProviderPanel} from './product-room-provider-panel';
let renderer:any;
let selected='openai';
let saved:Record<string,boolean>;
let submitted:any[];
let revoked:any[];
const status=()=>({ownerSeat:'player2',providerType:selected,providerId:selected==='openai'?'openai-api-direct':'deepseek-openai-compatible-direct',model:selected==='openai'?'gpt-5.4-mini':'deepseek-flash',enabled:true,configured:saved[selected],persisted:saved[selected],canPersistCredentials:true,usedFor:['companion'],availableProviders:[{type:'openai',label:'OpenAI'},{type:'deepseek',label:'DeepSeek'}]});
beforeEach(()=>{vi.stubGlobal('React',React);vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);selected='openai';saved={openai:true,deepseek:false};submitted=[];revoked=[];f.api={read:async()=>({ok:true,provider:status()}),selectProvider:async(type:string)=>{selected=type;return {ok:true,provider:status()};},replace:async(key:string,options:any)=>{submitted.push({key,options});saved[selected]=true;return {ok:true,provider:status()};},revoke:async(options:any)=>{revoked.push(options);saved[options.providerType]=false;return {ok:true,provider:status()};}};});
afterEach(async()=>{if(renderer)await act(async()=>renderer.unmount());renderer=null;vi.unstubAllGlobals();});
const text=(node:any):string=>typeof node==='string'?node:(node.children||[]).map(text).join('');
const button=(label:string)=>renderer.root.findAllByType('native-button').find((b:any)=>text(b).includes(label));
async function press(label:string){await act(async()=>{button(label).props.onPress();});}
async function render(){await act(async()=>{renderer=TestRenderer.create(React.createElement(ProductRoomProviderPanel));});}
test('provider switch clears an unsubmitted key and shows the current owner seat',async()=>{await render();expect(text(renderer.root)).toContain('P2');await press('更换');await act(async()=>renderer.root.findByType('native-input').props.onChangeText('synthetic-unsent-openai-value'));await press('DeepSeek');expect(renderer.root.findByType('native-input').props.value).toBe('');expect(submitted).toHaveLength(0);expect(text(renderer.root)).toContain('deepseek-flash');});
test('save includes selected provider and switching back preserves the other key',async()=>{await render();await press('DeepSeek');await act(async()=>renderer.root.findByType('native-input').props.onChangeText('synthetic-deepseek-value'));await press('启用并保存');expect(submitted).toEqual([{key:'synthetic-deepseek-value',options:{remember:true,providerType:'deepseek'}}]);expect(saved.openai).toBe(true);await press('OpenAI');expect(text(renderer.root)).toContain('gpt-5.4-mini');expect(text(renderer.root)).toContain('已加密保存');expect(submitted).toHaveLength(1);});

test('remove explicitly targets the selected provider and keeps the other key',async()=>{await render();await press('DeepSeek');await act(async()=>renderer.root.findByType('native-input').props.onChangeText('synthetic-deepseek-value'));await press('启用并保存');await press('移除');expect(revoked).toEqual([{providerType:'deepseek'}]);expect(saved.deepseek).toBe(false);expect(saved.openai).toBe(true);});
