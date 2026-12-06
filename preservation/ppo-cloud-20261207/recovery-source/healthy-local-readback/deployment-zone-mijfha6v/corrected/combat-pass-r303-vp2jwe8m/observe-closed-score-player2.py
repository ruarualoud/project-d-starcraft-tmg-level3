from pathlib import Path
import json,os,sqlite3,sys,subprocess,time
root,room,work=map(Path,sys.argv[1:])
def recent(p):
 with p.open('rb') as f:
  size=f.seek(0,2);length=min(size,65536)
  while length:
   f.seek(size-length);data=f.read().rstrip(b'\n');i=data.rfind(b'\n')
   if i>=0 or length==size:return json.loads(data[i+1:])
   length=min(size,length*2)
def head():
 with sqlite3.connect((room/'room.sqlite').as_uri()+'?mode=ro',uri=True,timeout=2) as db:
  return db.execute('select state_revision from sc_rooms where room_id=?',(room.name,)).fetchone()[0]
def run(file,*args):
 return subprocess.run(['nice','-n','19','node',str(work/file),str(root),str(room),str(work),*args],cwd=root,stdout=log,stderr=subprocess.STDOUT)
last=-1
with (work/'closed-player2-score.log').open('x') as log:
 while not (work/'closed-player2-score-frame.public.json').exists():
  if (room/'failure.public.json').exists() or (room/'result.public.json').exists():sys.exit('room stopped or finished before capture')
  row=recent(room/'samples.ndjson');r=row['stateRevision']
  if r!=last and row['toPlay']=='player2' and r==head():
   last=r
   code=run('observe-closed-score-player2.mjs',str(r)).returncode
   if code not in (0,20):sys.exit(code)
  time.sleep(5)
 expected=json.loads((work/'closed-player2-score-frame.public.json').read_text())['revision']
 while head()<=expected:
  if (room/'failure.public.json').exists():sys.exit('no signed decision')
  time.sleep(5)
 sys.exit(run('link-closed-score-player2.mjs').returncode)