from pathlib import Path
import runpy,json,sys,time
w,c,archives=map(Path,sys.argv[1:])
while not (c/'live-r425.public.json').exists():
 time.sleep(20)
src=json.loads((c/'live-r425.public.json').read_bytes())
sys.path.insert(0,str(w/'scripts'))
api=runpy.run_path(str(w/'scripts'/'restore-starcraft-ppo-room-archive.py'))
proof=api['restore'](Path(src['external']),archives,c)
assert proof['sampleReceiptLinks']==425 and proof['stateHash']==src['stateHash'] and proof['receiptHash']==src['receipt']
with (c/'external-readback-r425.public.json').open('x') as out:json.dump(proof,out,indent=2)
print('SQLite and 425 records restored',flush=True)
