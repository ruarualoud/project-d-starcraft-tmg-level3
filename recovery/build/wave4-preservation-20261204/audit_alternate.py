from audit_preserved import *
ds={d['path']:d for d in map(json.loads,(dest/'rooms.jsonl').read_text().splitlines())}
def inspect(n):
 prefix=Path(n).parent;room=prefix.name;rep={};con=snapshot(restore(ds[n]),restore(ds[n+'-wal']) if n+'-wal' in ds else None,rep)
 host=json.loads(restore(ds[str(prefix/'host.private.json')]))
 pr=sp.Popen(['node',str(out/'audit-signed-chain.mjs')],stdin=sp.PIPE,stdout=sp.PIPE,text=True)
 def emit(row):pr.stdin.write(json.dumps(row)+'\n')
 try:
  i=con.execute('select initial_envelope_cipher from sc_rooms not indexed where room_id=?',(room,)).fetchone()[0]
  emit(dict(kind='setup',room=room,host=host,initial=i))
  keys=con.execute('select rowid,sequence from sc_private_journal not indexed where room_id=? order by sequence',(room,)).fetchall()
  rep['tableEvents']=len(keys);last=0
  for rowid,seq in keys:
   if seq!=last+1:raise ValueError('private event sequence gap: '+str(last+1))
   c=con.execute('select payload_cipher from sc_private_journal where rowid=?',(rowid,)).fetchone()[0]
   emit(dict(kind='event',seq=seq,cipher=c));last=seq
  ag=con.execute('select aggregate_cipher from sc_rooms not indexed where room_id=?',(room,)).fetchone()[0]
  emit(dict(kind='tip',cipher=ag))
 except Exception as e:rep['readIssue']=str(e)[:120]
 pr.stdin.close();rep['chain']=json.load(pr.stdout);pr.wait();con.close();return rep
for n in ds:
 if n.endswith('/room.sqlite') and any(('/rooms/authored-'+s) in n for s in ['ac2bcadd','f2f3a7ed']):
  try:r=inspect(n)
  except Exception as e:r={'readIssue':str(e)[:120]}
  rid=Path(n).parent.name;(dest/(rid+'-table-scan.json')).write_text(json.dumps(r));print(rid[:17],r,flush=True)
