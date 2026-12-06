import fs from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {createRequire} from 'node:module';
import {setTimeout as wait} from 'node:timers/promises';
import {createStarcraftTmgPrivatePayloadCodec} from '/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/room-store/room-store-v1.mjs';
import {renderBoard} from './board-snapshot-renderer.mjs';
const room="/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-hosted-agent/stukov-taldarim-dual-authored/rooms/authored-2e06ce5dea965b596e78ba81c980e78957d044ed", out="/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-hosted-agent/stukov-taldarim-dual-authored/watch";
const priv=JSON.parse(await fs.readFile(room+'/host.private.json','utf8'));
const codec=createStarcraftTmgPrivatePayloadCodec({key:priv.storeKey,keyId:priv.roomId+'-store'});
const db=new DatabaseSync(room+'/room.sqlite',{readOnly:true});
const require=createRequire('/Users/rualoud/Downloads/codex_project/project-d/package.json');
const browser=await require('playwright').chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1500,height:1120},deviceScaleFactor:1});
const names={start_of_round:'轮初阶段',movement:'移动阶段',shooting:'射击阶段',ranged:'射击阶段',assault:'突击阶段',end_of_round:'轮末阶段'};
let last=null,events=[];
try{for(;;){
const meta=db.prepare('SELECT state_revision,updated_at_audit FROM sc_rooms').get();
if(meta.state_revision!==last?.revision){
 const agg=codec.decode(db.prepare('SELECT aggregate_cipher FROM sc_rooms').get().aggregate_cipher,'room:'+priv.roomId+':aggregate');
 const s=agg.envelope.state, current={revision:agg.stateRevision,round:s.round,phase:s.phase,stateHash:agg.envelope.stateHash,scores:s.scores,terminal:Boolean(s.terminal||s.gameOver)};
 const changed=last&&(last.round!==current.round||last.phase!==current.phase||current.terminal);
 if(changed){
   const stem='round-'+last.round+'-'+last.phase+'-through-r'+current.revision;
   const label='已结束第 '+last.round+' 轮 '+(names[last.phase]??last.phase)+'；当前'+(names[current.phase]??current.phase);
   const latest=db.prepare('SELECT payload_json FROM sc_public_journal ORDER BY sequence DESC LIMIT 1').get();
   const accepted=JSON.parse(latest.payload_json)?.payload;
   const svg=renderBoard(s,current.revision,current.stateHash,label,{lastAction:'最近签收：'+(accepted?.action?.actionType??''),status:'当前比分 '+s.scores.player1+' : '+s.scores.player2,phaseStatus:label});
   await fs.writeFile(out+'/'+stem+'.svg',svg);
   await page.setContent('<html><body style="margin:0">'+svg+'</body></html>');
   await page.screenshot({path:out+'/'+stem+'.png'});
   const event={...current,completedRound:last.round,completedPhase:last.phase,screenshot:out+'/'+stem+'.png',observedRevisionGap:current.revision-last.revision,trainingTruth:false};
   events.push(event);await fs.writeFile(out+'/phase-screenshots.public.json',JSON.stringify(events,null,2));
   console.log(JSON.stringify(event));
 }
 last=current;
 if(current.terminal)break;
}
await wait(2000);
}}finally{db.close();await browser.close();}
