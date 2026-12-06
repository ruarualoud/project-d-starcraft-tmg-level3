"""Verify selected source trees, publish new backup refs and confirm server IDs."""
from pathlib import Path as P
import json,subprocess,hashlib,re,sys,os,datetime
root=P.cwd();sc=root/'starcraft-tmg-level3';r=root/'build/starcraft-storage-migration/receipts/ai-new';sys.path.insert(0,str(r.parents[1]/'staging'))
from importlib.machinery import SourceFileLoader
helpers=SourceFileLoader('sc_migrate',str(r.parents[1]/'staging/github-snapshots.py')).load_module()
def git(*args,data=None):return subprocess.check_output(['git','-C',str(sc),*args],input=data)
jobs={}
for name in sys.argv[1:]:
 f=r/(name+'.git-prepared.json');j=json.loads(f.read_bytes());assert j['branch'].startswith('codex/migrate-')
 tree_output=git('ls-tree','-r','-z',j['commit'])
 tree={row.split(b'\t')[1].decode():row.split(b'\t')[0].decode().split() for row in tree_output.split(b'\0') if row}
 for x in j['paths']:
  p=x['path']
  if x.get('deleted'):assert p not in tree;continue
  assert tree[p][0]==x['mode'] and tree[p][2]==x['git']
 jobs['refs/heads/'+j['branch']]=j
oidlist=set()
for row in git('rev-list','--objects',*(v['commit'] for v in jobs.values()),'--not','--remotes=origin').splitlines():
 oidlist.add(row.split(b' ',1)[0])
info=git('cat-file','--batch-check=%(objectname) %(objecttype) %(objectsize)',data=b'\n'.join(oidlist)+b'\n')
blobs=[z.split()[0] for z in info.splitlines() if z.split()[1]==b'blob']
with subprocess.Popen(['git','-C',str(sc),'cat-file','--batch'],stdin=subprocess.PIPE,stdout=subprocess.PIPE) as pr:
 for oid in blobs:
  pr.stdin.write(oid+b'\n');pr.stdin.flush();h=pr.stdout.readline().split();assert h[0]==oid; raw=pr.stdout.read(int(h[2])); assert len(raw)==int(h[2]) and pr.stdout.read(1)==b'\n'
  if helpers.pattern.search(raw) or re.search(rb'"(?:hmacSecret|storeKey|aws_secret_access_key)"\s*:\s*"[A-Za-z0-9_+/=-]{28,}"',raw):raise SystemExit('Credential-like literal in unpushed blob '+oid.decode())
 pr.stdin.close();assert pr.wait()==0
print('verified new blob contents',len(blobs),'branches',len(jobs),flush=True)
existing={h[1]:h[0] for h in (row.split() for row in git('ls-remote','origin',*jobs).decode().splitlines())}
refs=[]
for ref,j in jobs.items():
 if ref in existing:assert existing[ref]==j['commit'],ref+' already points elsewhere'
 else:refs.append(j['commit']+':'+ref)
if refs:subprocess.run(['git','-C',str(sc),'push','--atomic','origin',*refs],check=True)
observed={h[1]:h[0] for h in (row.split() for row in git('ls-remote','origin',*jobs).decode().splitlines())}
for ref,j in jobs.items():
 assert observed[ref]==j['commit'];f=r/(ref.split('/')[3].replace('migrate-','',1).removesuffix('-20261207')+'.git-remote.json')
 helpers.store(f,dict(branch=j['branch'],commit=j['commit'],tree=j['tree'],base=j['base'],verifiedPaths=len(j['paths']),remoteRef=observed[ref],checkedAt=datetime.datetime.now().astimezone().isoformat()))
print('remote refs verified',len(jobs),flush=True)
