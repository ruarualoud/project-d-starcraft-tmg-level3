"""Private operator action for the approved test account only. Never send keys as arguments."""
import io,os,re,sys,shlex,contextlib,subprocess as sp,hashlib
from pathlib import Path as P
here=P(__file__).resolve().parent
show=here.parents[1]/'build/showcase-launch-20261227-Cr9RPs'
sys.path.insert(0,str(show/'continuous'))
from remote import remote
os.chdir(show)
pin=sys.stdin.readline().strip()
if not re.fullmatch('[0-9a-f]{64}',pin):raise SystemExit('Expected the previously verified account fingerprint')
check=r'''
import hashlib,sys,sqlite3,subprocess as sp,os,pwd
from pathlib import Path as P
pool=P('/opt/pd-sc24/pool1227')
db=sqlite3.connect('file:/var/lib/pd-sc-rosters/library.sqlite?mode=ro',uri=True)
rows=db.execute('SELECT uid FROM users WHERE login=? AND name=? AND uid IN (SELECT uid FROM claims)',('管理员','管理员')).fetchall()
assert len(rows)==1
uid=rows[0][0].encode()
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(uid)==sys.argv[1]
directory=pool/'build/wave4-web/invited'
assert directory.resolve()==P('/var/lib/pd-sc-test/invited')
assert (directory/'web-seat.private.key').is_file()
assert sha((pool/'scripts/personal/grant.mjs').read_bytes())==sys.argv[2]
assert sp.check_output(['systemctl','is-active','pd-sc-test']).strip()==b'active'
'''
action=check+r'''
assert 8<=len(key:=sys.stdin.buffer.read(513))<=512
node="""
import {grantStore} from './scripts/personal/grant.mjs'
import {readFileSync,existsSync,lstatSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
const input=readFileSync(0)
try {
 const directory='build/wave4-web/invited'
 const file=directory+'/admin-deepseek.sealed'
 const store=grantStore(directory),uid=input.toString('ascii',0,36),key=input.toString('ascii',36)
 if(!existsSync(file))store.provision(uid,key)
 const st=lstatSync(file)
 if(st.uid!==process.getuid()||!st.isFile()||(st.mode&0o777)!==0o600||store.read(uid)!==key||
    store.read(randomUUID())||store.read('管理员')||readFileSync(file).includes(key))process.exitCode=1
} finally {input.fill(0)}
"""
sp.run(['sudo','-n','-u','pd-sc-test','/opt/pd-sc24/bin/node','--input-type=module','-e',node],
       cwd=pool,input=uid+key,stdout=sp.DEVNULL,stderr=sp.DEVNULL,check=True,timeout=30)
'''
def run(code,data=None):
 cmd='sudo -n python3 -I -c '+shlex.quote(code+"\nprint('OK')")+' '+pin+' '+hashlib.sha256((here/'server/grant.mjs').read_bytes()).hexdigest()
 with contextlib.redirect_stdout(io.StringIO()),contextlib.redirect_stderr(io.StringIO()):
  if remote(cmd,data,t=120).strip()!=b'OK':raise RuntimeError()
try:
 run(check)
 print('Verified exact claimed UID and installed credential module',flush=True)
 if sys.argv[1:]==['--bind-approved-deepseek']:
  js="import {readForRound} from './round-fixture.mjs';const b=await readForRound('deepseek');process.stdout.write(b,()=>b.fill(0))"
  payload=sp.run(['node','--input-type=module','-e',js],cwd=here,stdin=sp.DEVNULL,stderr=sp.DEVNULL,stdout=sp.PIPE,timeout=50,check=True).stdout
  if not re.fullmatch(rb'[!-~]{8,512}',payload):raise RuntimeError()
  run(action,payload)
  print('Verified encrypted account grant, owner-only permissions, other UID and name denied')
except BaseException:
 raise SystemExit('Binding not verified. Credentials and identity details suppressed.')
