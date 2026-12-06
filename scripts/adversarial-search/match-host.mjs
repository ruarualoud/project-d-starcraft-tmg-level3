import assert from 'node:assert/strict';
import fs from 'node:fs';
import {deflateSync, inflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {createNativeContext, hash} from './native-context.mjs';
import {wave3EntryPlacement} from '../support/wave3-two-scale-entries.mjs';

// Utility is P1's probability of an outright win. Draws are preserved in the receipt.
export function adjudicate(state) {
  if (!state.gameOver && !state.terminal) return null;
  assert.ok(state.gameOver && state.terminal && state.terminalReason, 'Incomplete match result');
  const result = state.winner || 'draw';
  assert.ok(['player1','player2','draw'].includes(result), 'Unknown terminal winner');
  if (result === 'draw') {
    const last = state.officialMissionRuntimeState?.endGameHistory?.at(-1);
    assert.ok(last?.terminal && last.result === 'draw', 'Missing Native draw ruling');
  }
  return {result, scores:state.scores, reason:state.terminalReason, value:Number(result === 'player1')};
}

function spatialSample(state, domain, plan) {
  const side = domain.sideKey;
  if (domain.actionType === 'deploy') {
    const edge = domain.constraints.entrySegments[0];
    const x = side === 'player1' ? 10.8 : plan === 'challenge' ? 42 : 10.8;
    if (!['top','bottom'].includes(edge.side) || x < edge.startInches || x > edge.endInches) return;
    const p = wave3EntryPlacement(domain, edge, (x-edge.startInches)/(edge.endInches-edge.startInches));
    p.path[0].yMilliInches = side === 'player1' ? 31100 : 4900;
    return p;
  }
  if (domain.actionType === 'move' && (side === 'player1' || plan === 'challenge')) {
    const model = state.pieces.find(piece => piece.id === domain.pieceId).models[0];
    const targetY = side === 'player1' ? 24 : 12;
    if (Math.abs(model.yInches-targetY) < 2) return;
    const dy = Math.sign(targetY-model.yInches)*Math.min(6,Math.abs(targetY-model.yInches));
    return {leadingModelId:model.id, placements:[], path:[{xMilliInches:Math.round(model.xInches*1000),
      yMilliInches:Math.round((model.yInches+dy)*1000),elevation:'ground',supportTerrainIds:[],rotationDegrees:0}]};
  }
}

function priority(action) {
  if (action.actionType === 'choose_first_actor') return Number(action.chosenFirstActorSideKey !== 'player1');
  const i = ['finish_activation','deploy','move','pass_reaction_family_window','pass'].indexOf(action.actionType);
  return i < 0 ? 80 : i;
}

function chance(action, cap) {
  const spec = action.chance;
  if (!spec || spec.count === 0) return {total:1, outcomes:[{id:'forced',weight:1}]};
  assert.ok(spec.kind === 'fixed_roll_sequence' && spec.faces === 6 && Number.isSafeInteger(spec.count) && spec.count > 0);
  const total = 6 ** spec.count;
  assert.ok(Number.isSafeInteger(total), 'Exact outcome count exceeds portable kernel limit');
  const outcomes = Array.from({length:Math.min(cap,total)}, (_,i)=>{
    // Enumerate distinct raw vectors, placing a non-tied initiative vector first.
    const offset = spec.layout?.initiativePlayer1 ? total - 6 ** (spec.count-spec.layout.initiativePlayer1) : 0;
    let n = (offset+i)%total;
    const dice = Array(spec.count);
    for(let d=dice.length-1;d>=0;d--){dice[d]=1+n%6;n=Math.floor(n/6);}
    return {id:dice.join(','),weight:1};
  });
  return {total,outcomes};
}

export function makeMatchHost({plan='challenge', diceCap=36, start, observe=()=>{}}={}) {
  assert.ok(['challenge','baseline'].includes(plan) && Number.isSafeInteger(diceCap) && diceCap>0);
  const c = createNativeContext();
  const states = new Map(), menus = new Map();
  let last;
  function store(raw) {
    const bytes=Buffer.from(JSON.stringify(raw));
    // Identity over every byte. Different JSON order can cost reuse, never collapse unequal states.
    const ref=createHash('sha256').update(bytes).digest('hex');
    if(!states.has(ref)) states.set(ref,deflateSync(bytes,{level:1}));
    last={ref,raw};
    return {ref};
  }
  function get({ref}) {
    if(last?.ref!==ref) last={ref,raw:JSON.parse(inflateSync(states.get(ref)))};
    return last.raw;
  }
  const root=store(start ?? c.initial);
  const goal='player1-outright-match-win';
  const version=hash([fs.readFileSync(new URL(import.meta.url),'utf8'),c.sourceClosure.digest,
    c.runtime.descriptor.runtimeHash,c.bundle.manifest.manifestHash,root,plan,diceCap,goal,
    fs.readFileSync(new URL('../support/wave3-two-scale-entries.mjs',import.meta.url),'utf8')]);
  function entries(s) {
    if(menus.has(s.ref)) return menus.get(s.ref);
    const state=get(s), owner=c.owner(state), space=c.enumerate(state,owner);
    let complete=space.legalSpaceComplete===true && !space.unsupportedDiagnostics?.length;
    const actions=space.candidates.filter(row=>row.isEnabled).map(c.finite);
    const omitted=[];
    for(const d of space.parameterDomains){
      const schema=d.parameterSchema;
      const unique=schema?.type==='object' && schema.required?.length===0 &&
        Object.keys(schema).every(k=>['type','required'].includes(k));
      if(!unique){complete=false;omitted.push(d.actionType);}
      const parameters=unique ? {} : spatialSample(state,d,plan);
      if(parameters) {
        try {actions.push(c.runtime.instantiate(state,d,parameters,{matchBinding:c.matchBinding}).action);}
        catch(e){if(unique || !/SELECTED_SPATIAL_|ENTRY_|DEPLOYMENT_/.test(e.message)) throw e;}
      }
    }
    const byId=new Map(actions.map(a=>[String(priority(a)).padStart(2,'0')+'-'+a.actionType+'-'+hash(a),a]));
    assert.ok(!complete || byId.size>0);
    const row={owner,complete,byId,omitted};
    menus.set(s.ref,row);
    return row;
  }
  const host={version,goal,perspective:'player1',opponent:'player2',
    openings:()=>[{id:start?'reachable-ending':'fixed-factory-match',state:root}],
    terminal:s=>adjudicate(get(s))?.value??null,owner:s=>entries(s).owner,
    menu:s=>({actions:[...entries(s).byId.keys()],complete:entries(s).complete}),
    chance:(s,id)=>chance(entries(s).byId.get(id),diceCap),
    apply:(s,id,outcome)=>{
      const row=entries(s), action=row.byId.get(id), k=chance(action,diceCap);
      assert.ok(k.outcomes.some(o=>o.id===outcome),'Unlisted random outcome');
      const rolls=outcome==='forced'?[]:outcome.split(',').map(Number);
      const before=get(s), {state:after,event}=c.step(before,action,rolls);
      const next=store(after),result=adjudicate(after);
      observe({from:s.ref,to:next.ref,owner:row.owner,id,outcome,actionType:action.actionType,
        total:k.total,menuComplete:row.complete,omitted:row.omitted,actionCount:row.byId.size,
        revision:after.gameClock.transition, round:before.round, phase:before.phase, result,eventHash:hash(event)},after);
      return {state:next,event};
    },
    regress:()=>[],matches:(s,obligation)=>obligation===goal && host.terminal(s)===1};
  return host;
}

