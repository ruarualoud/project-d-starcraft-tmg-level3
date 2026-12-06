from pathlib import Path
import time,subprocess,sys,fcntl,json,os,re
os.umask(0o077);d=Path(__file__).resolve().parent;m=d.parent;op=m.parent/'starcraft-r27-oss-restore-20261206/operations';ticket_lock=(m/'locks/publication-terminal.lock').open('a');fcntl.flock(ticket_lock,fcntl.LOCK_EX)
def run(cmd,**kwargs):return subprocess.run([str(a) for a in cmd],**kwargs)
def send(batch):
 assert re.fullmatch('scm[a-z0-9]+',batch)
 entries=sorted(d.glob(batch+'-[0-9].command'));target=d/(batch+'.json.gz')
 if target.exists():return True
 run(['/usr/bin/osascript',d/'focus-shell.applescript'],check=True,stdout=subprocess.DEVNULL)
 visible=run([op/'shell-controls','read','^暂不创建$','AXButton','0'],capture_output=True)
 if visible.returncode==0 and b'matches 1' in visible.stdout:
  run([op/'shell-controls','press','^暂不创建$','AXButton','0'],check=True,stdout=subprocess.DEVNULL);time.sleep(3)
 if run([sys.executable,d/'send-commands.py',batch,len(entries)]).returncode:return False
 reqs=[json.loads(Path(path).read_bytes()) for path in json.loads((d/(batch+'-index.json')).read_bytes()).values()]
 if sum(a['bytes'] for a in reqs)>8_000_000:
  return run([sys.executable,d/'small-tickets.py',batch,'--under-terminal-lock']).returncode==0
 time.sleep(1.2);f=d/(batch+'-download.command');f.write_text('cloudshell download '+batch+'.json.gz\n')
 for _ in range(3):
  run(['/usr/bin/osascript',d/'focus-shell.applescript'],stdout=subprocess.DEVNULL);time.sleep(0.6)
  v=run([d/'paste-command',f],capture_output=True)
  if v.returncode==0:break
 else:return False
 return run([sys.executable,d/'get-tickets.py',batch,'--await-only']).returncode==0
for batch in sys.argv[1:]:
 if not send(batch):print('Requires transfer recovery:',batch,flush=True);continue
 print('Scoped ticket ready:',batch,flush=True)
 if batch in ('scmoldprivate','scmoldroomone'):run([sys.executable,d/'issue-seat.py',batch,'old-table-observer'],check=True)
 elif batch=='scmsmallseven':
  for seat in ['wave3','wave4-web']:
   child=subprocess.Popen([sys.executable,'-u',str(d/'transfer.py'),batch,seat],cwd=m.parents[1],stdout=(m/'receipts'/seat/(batch+'.transport.log')).open('ab'),stderr=subprocess.STDOUT,start_new_session=True)
   print('sent',seat,'pid',child.pid,flush=True)

 elif batch=='scmwavehistory':
  subprocess.Popen([sys.executable,'-u',str(d/'transfer.py'),batch,'wave3'],cwd=m.parents[1],stdout=(m/'receipts/wave3'/(batch+'.transport.log')).open('ab'),stderr=subprocess.STDOUT,start_new_session=True)
