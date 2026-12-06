from pathlib import Path
import sys,sqlite3,zipfile,json,hashlib,fcntl
work,archives,room=map(Path,sys.argv[1:]);room=room.name
for n in [258,259]:
 refs=list((archives/'by-room'/room).glob('block-*/steps-*/'+room+'-r'+str(n).zfill(6)+'-*.verified.json'));assert len(refs)==1
 ack=json.loads(refs[0].read_bytes());zipname=archives/ack['file'];assert ack['room']==room and ack['revision']==n
 with zipname.open('rb') as f:
  if hasattr(fcntl,'F_NOCACHE'):fcntl.fcntl(f,fcntl.F_NOCACHE,1)
  assert hashlib.file_digest(f,'sha256').hexdigest()==ack['sha256'];f.seek(0)
  with zipfile.ZipFile(f) as z:
   m=json.loads(z.read('backup.public.json'));s=z.read('room.sqlite')
 assert m['membersSha256']['room.sqlite']==hashlib.sha256(s).hexdigest() and m['stateHash']==ack['stateHash']
 db=sqlite3.connect(':memory:')
 try:
  db.deserialize(s);del s
  sql='select state_revision,aggregate_cipher,public_sequence from sc_rooms where room_id=?'
  rev,cipher,sequence=db.execute(sql,(room,)).fetchone()
  rec=json.loads(db.execute('select payload_json from sc_public_journal where room_id=? and sequence=?',(room,sequence)).fetchone()[0])['payload']
  assert rev==rec['postStateRevision']==n and ack['receiptHash']==rec['journalHash'] and ack['stateHash']==rec['postStateHash']
 finally:db.close()
 with (work/('archive-head-'+str(n)+'.private.json')).open('x') as o:
  import os;os.fchmod(o.fileno(),0o600);json.dump({'room':room,'revision':n,'stateHash':ack['stateHash'],'receiptHash':ack['receiptHash'],'archiveReceipt':str(refs[0]),'archiveSha256':ack['sha256'],'cipher':cipher},o)
 print('checked',n,len(cipher),flush=True)
