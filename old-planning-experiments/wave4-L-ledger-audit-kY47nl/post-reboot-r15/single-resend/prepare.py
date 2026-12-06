from pathlib import Path
import hashlib,json,gzip,zlib,struct,sqlite3,os
R=Path(__file__).resolve().parent
base=R.parent.parent
project=Path("/Users/rualoud/Downloads/codex_project/project-d")
root=project/'build/wave4-preservation-20261204/after-restart'
priv=R/'state'
priv.mkdir(exist_ok=True,mode=0o700)
rows=[json.loads(l) for l in (root/'rooms.jsonl').read_text().splitlines()]
rows={Path(r['path']).name:r for r in rows if 'authored-9b433b8128424df093ac73962138cf009c335a4a' in r['path']}
H=lambda b:hashlib.sha256(b).hexdigest()
def blob(n):
 r=rows[n]; out=bytearray()
 for h in r['chunks']:
  b=zlib.decompress((root/'chunks'/h[:2]/h[2:]).read_bytes()); assert H(b)==h;out.extend(b)
 assert H(out)==r['sha'] and len(out)==r['size'];return out
def save(n,b):
 f=priv/n
 if f.exists():assert H(f.read_bytes())==H(b);return
 with os.fdopen(os.open(f,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),'wb') as s:s.write(b)
def read_wal(img,w,cb=None):
 page=int.from_bytes(w[8:12],'big'); assert page==4096
 eos=32; frames=0; commits=0; snaps=[]
 for o in range(32,len(w)-page-23,page+24):
  pg,sz=struct.unpack_from('>II',w,o)
  if w[o+8:o+16]!=w[16:24]: break
  assert pg>0
  pos=(pg-1)*page
  if len(img)<pos+page:img.extend(bytes(pos+page-len(img)))
  img[pos:pos+page]=w[o+24:o+24+page];frames+=1
  if sz:
   commits+=1
   if cb:cb(img,sz)
   eos=o+24+page
 return frames,commits
def view(img,count=None):
 m=bytearray(img[:count*4096] if count else img);m[18:20]=b'\x01\x01'
 cx=sqlite3.connect(':memory:');cx.deserialize(bytes(m));return cx
host=blob('host.private.json');save('host.private.json',host)
img=blob('room.sqlite');wal=blob('room.sqlite-wal');print('room WAL frames, commits',read_wal(img,wal),flush=True)
with view(img) as db:
 data=db.execute('select state_revision,aggregate_cipher from sc_rooms not indexed where room_id=?',('authored-9b433b8128424df093ac73962138cf009c335a4a',)).fetchone()
 assert data and data[0]==29
 material={'state_revision':data[0],'aggregate_cipher':data[1]}
 save('room-head.private.json.gz',gzip.compress(json.dumps(material,separators=(',',':')).encode(),mtime=0))
del img,wal
img=bytearray((base/'ledger-snapshot/live-decisions.sqlite').read_bytes());wal=(base/'ledger-snapshot/live-decisions.sqlite-wal').read_bytes()
target='ea5297d956bf85bfd2199d4c4bd3c6a827fcb036f5ea07541b25734a9a201d5f'
eligible=[]
def decision(im,size):
 try:
  with view(im,size) as db:row=db.execute('select revision,record_json from sc_live_decision_records not indexed').fetchone()
  if not row:return
  rec=json.loads(row[1]); choices=[c for c in rec.get('decisions',{}).values() if c['authority']['stateHash']==target]
  if not choices:return
  choice=choices[0]
  if len(choice['attemptKeys'])==3 and all(a.get('completedAt') and a.get('outputHash') for a in choice['attempts'].values()):eligible.append((row[0],row[1],choice['status'],len(choice['processedAttemptKeys'])))
 except sqlite3.DatabaseError:return
print('decision WAL frames, commits',read_wal(img,wal,decision),flush=True)
assert eligible
rev,data,status,processed=eligible[-1]
save('pre-fourth-decision.private.json.gz',gzip.compress(data.encode(),mtime=0));print('pre-dispatch snapshot',rev,status,processed,flush=True)
