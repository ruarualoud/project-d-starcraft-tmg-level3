from pathlib import Path
import json, hashlib, zlib, os, sys
e=Path(__file__).resolve().parent
d=Path(sys.argv[1])/'after-restart'
seen=set()
for m in ('core','rooms','primary-seats','other-seat-dbs','context','remainder','auxiliary','source'):
 for line in (d/(m+'.jsonl')).open():
  row=json.loads(line); n=row['path']
  if n in seen:continue
  dst=None
  for key,tar in [('reserve-window-stage1-20261204-01/rooms/authored-d200d0fff59a6f61bd274e3ed205333e91d69345/', 'original'),('watch/runtime-r46/','frozen'),('starcraft-tmg-level3/build/wave4-stukov-taldarim-skills-v31/','frozen/build/wave4-stukov-taldarim-skills-v31')]:
   if key in n:
    rel=n.split(key,1)[1]
    if key.endswith('runtime-r46/') and 'opening-deployment-20261202-01/' not in n:continue
    dst=e/tar/rel
    break
  if not dst:continue
  seen.add(n)
  dst.parent.mkdir(parents=True,exist_ok=True,mode=0o700)
  if dst.exists():continue
  sha=hashlib.sha256()
  with dst.open('xb') as f:
   os.fchmod(f.fileno(),0o600)
   for h in row['chunks']:
    buf=zlib.decompress((d/'chunks'/h[:2]/h[2:]).read_bytes());assert hashlib.sha256(buf).hexdigest()==h
    f.write(buf);sha.update(buf)
  assert sha.hexdigest()==row['sha']
print(len(seen),'restored',flush=True)
