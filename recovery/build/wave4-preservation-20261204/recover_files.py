"""List or restore preserved files to a new directory using verified SHA-256 chunks."""
from pathlib import Path
import argparse,hashlib,json,zlib,os
base=Path(__file__).resolve().parent/'after-restart'
p=argparse.ArgumentParser();p.add_argument('prefix',nargs='?',default='');p.add_argument('--into',type=Path);p.add_argument('--verify',action='store_true');args=p.parse_args()
records={}
for lane in ('source','core','primary-seats','other-seat-dbs','L-experiment','rooms','context','remainder','auxiliary'):
 f=base/(lane+'.jsonl')
 if not f.is_file():continue
 for line in f.open():
  r=json.loads(line);name=r['path']
  if name in records and records[name]['sha']!=r['sha']:raise ValueError('Conflicting versions of '+name)
  if name.startswith(args.prefix):records[name]=r
if not records:raise SystemExit('No files matched')
if args.into:
 if args.into.exists():raise SystemExit('--into must name a new directory')
 args.into.mkdir(mode=0o700,parents=True)
total=0
for name,r in sorted(records.items()):
 if not (args.into or args.verify): print(name);continue
 rel=Path(name)
 if rel.is_absolute() or '..' in rel.parts:raise ValueError(name)
 dest=args.into/rel if args.into else None
 if dest:dest.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
 dst=dest.open('xb') if dest else None
 try:
  if dst:os.fchmod(dst.fileno(),0o600)
  sha=hashlib.sha256();size=0
  for h in r['chunks']:
   data=zlib.decompress((base/'chunks'/h[:2]/h[2:]).read_bytes())
   if hashlib.sha256(data).hexdigest()!=h:raise ValueError('Chunk mismatch: '+name)
   sha.update(data);size+=len(data)
   if dst:dst.write(data)
  if sha.hexdigest()!=r['sha'] or size!=r['size']:raise ValueError('File mismatch: '+name)
  total+=size
 finally:
  if dst:dst.close()
if args.into or args.verify:print('Verified',len(records),'files,',total,'bytes')
