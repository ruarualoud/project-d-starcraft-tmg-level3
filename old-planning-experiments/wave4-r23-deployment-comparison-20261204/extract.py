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
roomId='authored-9b433b8128424df093ac73962138cf009c335a4a'
img=blob('room.sqlite');wal=blob('room.sqlite-wal');read_wal(img,wal)
with view(img) as db:
 def columns(name):return [r[1] for r in db.execute('pragma table_info('+name+')')]
 print('checkpoints',db.execute('select state_revision from sc_checkpoints not indexed where room_id=? order by state_revision',(roomId,)).fetchall(),flush=True)
 cp=db.execute('select state_revision,checkpoint_cipher from sc_checkpoints not indexed where room_id=? and state_revision<=23 order by state_revision desc limit 1',(roomId,)).fetchone()
 assert cp
 rows=db.execute('select sequence,payload_cipher from sc_private_journal not indexed where room_id=? and sequence>? and sequence<=? order by sequence',(roomId,cp[0],24)).fetchall()
 save('checkpoint.private.gz',gzip.compress(json.dumps({'revision':cp[0],'cipher':cp[1],'journal':rows}).encode(),mtime=0))
 print('saved checkpoint and signed rows',cp[0],[n for n,c in rows],flush=True)
