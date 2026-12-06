import {pathToFileURL} from 'node:url';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {directory,writeJson} from './poland-budget-root.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {createEquippedReplayReader,equippedReplayStatus,verifiedEquippedStep} from './poland-equipped-history.mjs';
import {certifyOnlyAction} from './poland-only-action.mjs';
import {publishRecordedValues} from './poland-recorded-values.mjs';

async function run(mode,startArg,sizeArg,existingRoom){
  const suffix=mode==='--terminal-suffix',follow=mode==='--follow';
  if(suffix){
    console.log('Waiting for the independently replayed terminal position');
    while(!equippedReplayStatus()?.terminal)await delay(20000);
  }
  const room=existingRoom??restoreEquippedPolandRoom().room,reader=createEquippedReplayReader(room);
  function check(revision){
    const step=verifiedEquippedStep(revision+1);
    assert(step,'The following action must be independently verified');
    const receipt=step.receipt;
    if(receipt.proposal.kind!=='finite'&&!['pass_reaction_family_window','finish_activation'].includes(receipt.action.actionType))return null;
    const env=reader.at(revision);
    assert.equal(receipt.preStateHash,env.stateHash);assert.equal(receipt.previousJournalHash,env.journalHeadHash);
    assert.equal(receipt.matchBindingHash,env.matchBindingHash);
    const proof=certifyOnlyAction(room,env,room.menu(env),receipt);
    return proof?{revision,sourceReceipt:receipt.journalHash,...proof}:null;
  }
  function evidence(first,last,reports){
    const target=new URL('equipped-match/forced-'+first+'-'+last+'.public.json',directory);
    const packet={first,last,binding:room.initial.matchBindingHash,reports,trainingTruth:false};
    if(fs.existsSync(target))assert.deepEqual(JSON.parse(fs.readFileSync(target)),packet);
    else writeJson(target,packet);
    console.log(first,last,reports.length,'compulsory decisions');
  }
  if(follow){
    let next=Number(startArg??0);const size=Number(sizeArg??8);
    assert(Number.isSafeInteger(next)&&next>=0&&Number.isSafeInteger(size)&&size>0);
    for(;;){
      const head=equippedReplayStatus();assert(!head||head.binding===room.initial.matchBindingHash);
      if(head&&next<head.revision&&(head.terminal||next+size<=head.revision)){
        const last=Math.min(next+size,head.revision)-1;
        const file=new URL('equipped-match/forced-'+next+'-'+last+'.public.json',directory);
        if(fs.existsSync(file)){
          const saved=JSON.parse(fs.readFileSync(file));assert.equal(saved.first,next);assert.equal(saved.last,last);
          assert.equal(saved.binding,head.binding);
          for(const proof of saved.reports){
            assert(proof.revision>=next&&proof.revision<=last);
            assert.equal(verifiedEquippedStep(proof.revision+1).receipt.journalHash,proof.sourceReceipt);
          }
        }else evidence(next,last,Array.from({length:last-next+1},(_,i)=>check(next+i)).filter(Boolean));
        next=last+1;
      }else if(head?.terminal&&next>=head.revision)break;
      else await delay(5000);
    }
  }else{
    const last=suffix?equippedReplayStatus().revision-1:Number(startArg??mode);
    let first=suffix?last:Number(mode);
    assert(Number.isSafeInteger(first)&&Number.isSafeInteger(last)&&first>=0&&first<=last&&last<equippedReplayStatus().revision);
    const reports=[];
    if(suffix){
      for(let revision=last;revision>=0;revision--){
        first=revision;const result=check(revision);if(!result)break;reports.unshift(result);
      }
    }else for(let i=first;i<=last;i++){const result=check(i);if(result)reports.push(result);}
    evidence(first,last,reports);
    if(suffix){
      await publishRecordedValues();
      const head=equippedReplayStatus(),out=new URL('equipped-match/source-values.public.json',directory);
      const values=JSON.parse(fs.readFileSync(out));assert.equal(values.journal,head.journal);assert.equal(values.binding,head.binding);
      const row=values.positions[first];assert.equal(row.revision,first);
      const tail={binding:head.binding,journal:head.journal,revision:head.revision,winner:values.winner,
        firstChecked:first,lastChecked:last,certifiedCompulsory:reports.length,earliestSelection:{
          revision:first,source:row.before,sourceJournal:row.journal,action:row.proposal,receipt:row.nextJournal,
          player1:row.player1,player2:row.player2},trainingTruth:false};
      writeJson(new URL('equipped-match/terminal-suffix.public.json',directory),tail);
    }
  }
}

export async function certifyVerifiedEnding(room){
  assert(equippedReplayStatus()?.terminal);
  await run('--terminal-suffix',undefined,undefined,room);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await run(...process.argv.slice(2,5));
