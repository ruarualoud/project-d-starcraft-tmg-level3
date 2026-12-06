from pathlib import Path
import json,zlib,hashlib,sys
d=Path(sys.argv[1])/'after-restart';e=Path(__file__).resolve().parent;info=json.load((e/'original/opening.public.json').open())['identity']['seats']; matches={s['armyHash']:seat for seat,s in info.items()}
def explore(x):
 if not matches:return
 if isinstance(x,list):
  for item in x:explore(item)
 elif isinstance(x,dict):
  if 'units' in x and 'factionRecordKey' in x:
   k=hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
   if k in matches:
    seat=matches.pop(k);(e/(seat+'-roster.json')).write_text(json.dumps(x,ensure_ascii=False));print('exact',seat,flush=True)
  for val in x.values():
   if isinstance(val,(dict,list)):explore(val)
seen=set();rows=[]
for m in ('context','rooms','remainder','auxiliary'):
 for l in (d/(m+'.jsonl')).open():
  r=json.loads(l);p=r['path']
  if 'purchase-library-20261202-01/' in p and '/workspace/' in p and p.endswith('.json') and p not in seen:
   seen.add(p);rows.append(r)
rows.sort(key=lambda r:(not r['path'].endswith('journey.json'),not r['path'].endswith('session.json'),-r['size']))
for r in rows:
 if not matches:break
 data=b''.join(zlib.decompress((d/'chunks'/h[:2]/h[2:]).read_bytes()) for h in r['chunks'])
 assert hashlib.sha256(data).hexdigest()==r['sha'];explore(json.loads(data))
print('missing',list(matches.values()),flush=True)
