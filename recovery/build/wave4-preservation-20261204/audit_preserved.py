from preserve_after_restart import *
import sqlite3,struct,contextlib,re
def restore(d):
 h=hashlib.sha256();data=bytearray()
 for x in d['chunks']:
  b=zlib.decompress((store/x[:2]/x[2:]).read_bytes());assert hashlib.sha256(b).hexdigest()==x
  h.update(b);data.extend(b)
 assert len(data)==d['size'] and h.hexdigest()==d['sha']
 return data
def roll(data,fmt,a=0,b=0):
 for x,y in struct.iter_unpack(fmt,data):
  a=(a+x+b)&0xffffffff;b=(b+y+a)&0xffffffff
 return a,b
def snapshot(db,w,rep):
 if w:
  if len(w)<32 or int.from_bytes(w[:4],'big') not in [0x377f0682,0x377f0683]:raise ValueError('invalid WAL header')
  ps=int.from_bytes(w[8:12],'big');assert ps>=512 and ps<=65536 and not ps&(ps-1)
  fmt='<II' if w[3]==0x82 else '>II';a,b=roll(w[:24],fmt)
  if (a,b)!=struct.unpack('>II',w[24:32]):raise ValueError('bad WAL header checksum')
  vw=memoryview(w); frames=[];last=0;dbsize=0
  for n in range(32,len(w)-ps-23,24+ps):
   hd=vw[n:n+24];pg,commit=struct.unpack('>II',hd[:8])
   if hd[8:16]!=w[16:24]:break
   if not pg or pg*ps>len(db)+2*len(w)+ps:break
   a,b=roll(hd[:8],fmt,a,b);a,b=roll(vw[n+24:n+24+ps],fmt,a,b)
   if (a,b)!=struct.unpack('>II',hd[16:24]):break
   frames.append((pg,n+24))
   if commit:
    if commit*ps>len(db)+2*len(w)+ps:raise ValueError('bad committed DB size')
    last=len(frames);dbsize=commit*ps
  rep.update(walValidFrames=len(frames),walCommittedThrough=last,walTailBytes=len(w)-32-len(frames)*(24+ps))
  if not frames and len(w)>32:raise ValueError('no valid WAL frames')
  if dbsize:
   if len(db)<dbsize:db.extend(bytes(dbsize-len(db)))
   elif len(db)>dbsize:del db[dbsize:]
   for pg,off in frames[:last]:
    if pg*ps<=dbsize:db[(pg-1)*ps:pg*ps]=vw[off:off+ps]
 if db[:16]!=b'SQLite format 3\0':raise ValueError('invalid SQLite header')
 db[18:20]=b'\x01\x01'
 con=sqlite3.connect(':memory:');con.deserialize(bytes(db));con.execute('pragma query_only=on');return con
def signed(con,room,host):
 agg,init=con.execute('select aggregate_cipher,initial_envelope_cipher from sc_rooms where room_id=?',(room,)).fetchone()
 pr=sp.Popen(['node',str(out/'audit-signed-chain.mjs')],stdin=sp.PIPE,stdout=sp.PIPE,text=True)
 try:
  def emit(row):pr.stdin.write(json.dumps(row)+'\n')
  emit(dict(kind='setup',room=room,host=host,initial=init))
  for seq,c in con.execute('select sequence,payload_cipher from sc_private_journal where room_id=? order by sequence',(room,)):emit(dict(kind='event',seq=seq,cipher=c))
  emit(dict(kind='tip',cipher=agg));pr.stdin.close()
  data=json.load(pr.stdout);pr.wait();return data
 finally:
  if pr.poll() is None:pr.terminate();pr.wait()
def audit(only):
 ds={}
 for lane in ['core','rooms','context','source','primary-seats','other-seat-dbs']:
  f=dest/(lane+'.jsonl')
  if f.exists():
   for l in f.open():
    try:d=json.loads(l);ds[d['path']]=d
    except ValueError:pass
 previous=dest/('audit-'+only+'.json')
 results=json.loads(previous.read_text()) if previous.is_file() else []
 known={r['path'] for r in results}
 for name,row in ds.items():
  p=Path(name)
  if name in known:continue
  if p.suffix!='.sqlite' or not re.search(r'/rooms/authored-[0-9a-f]{40}/',name):continue
  if (p.name=='room.sqlite') != (only=='authority'):continue
  room=next(x for x in p.parts if x.startswith('authored-'))
  expected=ext/(name+'-wal')
  if expected.exists() and name+'-wal' not in ds: continue
  rep=dict(room=room,path=name,bytes=row['size'])
  try:
   db=restore(row);wal=restore(ds[name+'-wal']) if name+'-wal' in ds else None
   rep['rawDbHeader']=db[:16]==b'SQLite format 3\0'
   con=snapshot(db,wal,rep);del db,wal
   try:rep['integrity']=[r[0] for r in con.execute('pragma integrity_check(3)')]
   except Exception as e:rep['integrity']=[type(e).__name__+': '+str(e)[:100]]
   rep['tables']=[r[0] for r in con.execute("select name from sqlite_master where type='table'")]
   if only=='authority':
    rep['authorityRows']=list(con.execute('select room_id,state_revision from sc_rooms'))
    rep['chain']=signed(con,room,json.loads(restore(ds[str(p.with_name('host.private.json'))])))
   else:
    rep['counts']={t:con.execute('select count(*) from "'+t+'"').fetchone()[0] for t in rep['tables'] if re.fullmatch(r'[A-Za-z_][A-Za-z_0-9]*',t)}
   con.close()
  except Exception as e:rep['error']=str(e)[:140]
  results.append(rep)
  previous.write_text(json.dumps(results,indent=1))
  if only=='authority':print(room[:17],rep.get('authorityRows'),rep.get('chain'),rep.get('error'),flush=True)
 (dest/('audit-'+only+'.json')).write_text(json.dumps(results,indent=1))
if __name__=='__main__':audit(sys.argv[1])
