import sys,json,runpy,hashlib,sqlite3
from pathlib import Path
w,s,f,base=map(Path,sys.argv[1:])
read=lambda p:json.loads(p.read_bytes())
pre=read(f/'first-terminal-preliminary-signal.public.json');ack=read(s/'mirror-state'/pre['room']/'confirmed.public.json')
assert ack['room']==pre['room'] and ack['revision']==pre['decisions'] and ack['receiptHash']==pre['finalReceiptHash'] and ack['stateHash']==pre['nativeFinalStateHash']
receipt=base/(ack['file']+'.verified.json');assert read(receipt)==ack
sys.path.insert(0,str(w/'scripts'));restore=runpy.run_path(str(w/'scripts/restore-starcraft-ppo-room-archive.py'))['restore']
proof=restore(receipt,base,f);assert proof['sampleReceiptLinks']==pre['decisions'] and proof['stateHash']==ack['stateHash'] and proof['receiptHash']==ack['receiptHash'] and proof['sqliteIntegrity']=='ok'
d=Path(proof['restoredRoom']);state=read(d/'authority.json')['state'];budgets={side:{k:z['armyResourceBudgetResult'][k] for k in ('mineralBudget','mineralSpent','mineralUnspent')} for side,z in state['armyCompositionUpgradeAuditsBySide'].items()}
assert all(z=={'mineralBudget':2000,'mineralSpent':2000,'mineralUnspent':0} for z in budgets.values())
with (d/'samples.ndjson').open('rb') as data:assert hashlib.file_digest(data,'sha256').hexdigest()==pre['samplePrefixSha256']
db=sqlite3.connect((d/'room.sqlite').as_uri()+'?mode=ro&immutable=1',uri=True)
facts=[]
for n in [445,446]:
 r=json.loads(db.execute('select payload_json from sc_public_journal where room_id=? and sequence=?',(pre['room'],n+1)).fetchone()[0])['payload']
 facts+=r['events']
db.close()
assert facts[0]['resultingScores']==pre['terminal']['scores'] and facts[-1]['terminal'] and facts[-1]['winnerSideKey']==pre['terminal']['winner']
proof.update({'fullBudgetBySeat':budgets,'recordedScore':facts[0],'recordedTerminal':facts[-1],'samplePrefixSha256':pre['samplePrefixSha256'],'archiveReceipt':str(receipt),'independentRulesColdReplay':'pending','weightsUpdated':False})
with (f/'first-terminal-external-readback.public.json').open('x') as out:json.dump(proof,out,indent=2)
print('446 original samples and terminal read back from external archive',flush=True)
