import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {beforeEach,afterEach,expect,test,vi} from 'vitest';
const fixture=vi.hoisted(()=>({current:{connection:{roomId:'room-a'},view:{roomProjection:{viewer:{seatKey:'player1'},matchBinding:{bindingHash:'match-a'}}}} as any,mount:0}));
vi.mock('@/lib/level3/client-domain-provider',()=>({useLevel3ClientDomain:()=>fixture.current}));
vi.mock('react-native',()=>({Platform:{OS:'web'},View:'native-view',ScrollView:'native-scroll',StyleSheet:{create:(x:any)=>x,absoluteFillObject:{}},useWindowDimensions:()=>({width:1200,height:800})}));
vi.mock('./tactical-adjutant-panel',async()=>{const R=await import('react');return {TacticalAdjutantPanel:()=>{const [cached]=R.useState(()=>({seat:fixture.current.view.roomProjection?.viewer?.seatKey||null,room:fixture.current.connection.roomId,match:fixture.current.view.roomProjection?.matchBinding?.bindingHash,mount:++fixture.mount}));return R.createElement('private-chat-cache',cached);}};});
import {TacticalAdjutantDock} from './tactical-adjutant-dock';
let renderer:any;
beforeEach(()=>{vi.stubGlobal('React',React);vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);fixture.current={connection:{roomId:'room-a'},view:{roomProjection:{viewer:{seatKey:'player1'},matchBinding:{bindingHash:'match-a'}}}};fixture.mount=0;});
afterEach(async()=>{if(renderer)await act(async()=>renderer.unmount());renderer=null;vi.unstubAllGlobals();});
async function mount(){await act(async()=>{renderer=TestRenderer.create(React.createElement(TacticalAdjutantDock));});}
async function refresh(){await act(async()=>{renderer.update(React.createElement(TacticalAdjutantDock));});}
const chat=()=>renderer.root.findByType('private-chat-cache').props;
test('switching seats in one room discards the old private-chat cache',async()=>{await mount();expect(chat().seat).toBe('player1');fixture.current.view.roomProjection.viewer.seatKey='player2';await refresh();expect(chat().seat).toBe('player2');expect(chat().mount).toBe(2);});
test('switching rooms discards the old private-chat cache',async()=>{await mount();fixture.current.connection.roomId='room-b';await refresh();expect(chat().room).toBe('room-b');expect(chat().mount).toBe(2);});
test('a new match binding discards the old private-chat cache',async()=>{await mount();fixture.current.view.roomProjection.matchBinding.bindingHash='match-b';await refresh();expect(chat().match).toBe('match-b');expect(chat().mount).toBe(2);});
test('same-seat recovery and ordinary revisions preserve the current chat',async()=>{await mount();fixture.current.view.roomProjection.viewer.grantId='recovered-credential';fixture.current.view.roomProjection.room={stateRevision:7};await refresh();expect(chat().seat).toBe('player1');expect(chat().mount).toBe(1);});
test('disconnecting cannot leave a private chat from the old seat displayed',async()=>{await mount();fixture.current={connection:{roomId:null},view:{roomProjection:null}};await refresh();expect(chat().seat).toBe(null);expect(chat().room).toBe(null);});
