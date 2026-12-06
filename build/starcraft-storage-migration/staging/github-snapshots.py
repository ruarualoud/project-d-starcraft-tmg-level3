"""Preserve StarCraft source worktrees on non-overwriting refs using a separate index."""
from pathlib import Path as P, PurePosixPath
import collections,hashlib,json,os,re,stat,subprocess,sys,tempfile,zipfile
root=P.cwd();repo=root/'starcraft-tmg-level3';m=root/'build/starcraft-storage-migration'; receipts=m/'receipts/ai-new';audit=root/'build/starcraft-preservation-audit-20261206';active=repo/'.worktrees/ticket-27-slice-271-codex-integration';os.umask(0o077)
skip_dirs={'.git','.worktrees','node_modules','vendor','output','build','tmp','dist','.expo','.next','coverage','__pycache__','DerivedData','Pods'}
code_ext={'.mjs','.js','.cjs','.jsx','.ts','.tsx','.mts','.cts','.py','.sh','.swift','.c','.cc','.h','.rs','.go','.java','.kt','.rb','.css','.html','.json','.yml','.yaml','.md','.toml','.txt','.sql','.graphql','.xml','.gradle','.properties','.lock','.gitignore','.gitattributes','.editorconfig'}
denied_suffix=('.private.json','.prompt.json','.passphrase','.pem','.key','.secret','.sealed','.sqlite','.jsonl','.gpg')
pattern=re.compile(rb'(?:-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----|(?<![A-Za-z0-9])sk-(?:proj-)?[A-Za-z0-9_-]{28,}|hf_[A-Za-z0-9]{28,}|gh[pousr]_[A-Za-z0-9]{30,}|LTAI[A-Za-z0-9]{16,}|AKIA[A-Z0-9]{16}|https?://[^/\s:@]+:[^/\s@]+@|(?:OSSAccessKeyId=|[?&]X-Amz-Signature=)[A-Za-z0-9]{12,})')
def git(*args,cwd=repo,env=None,stdin=None):
 return subprocess.check_output(['git','-C',str(cwd),*args],input=stdin,env=env)
def digest(raw): return hashlib.sha256(raw).hexdigest()
def has_secret(raw):
 # These historical scripts use one constant consisting of an offline label and 32 zeros.
 # Match only the inactive branch of the verified development-credential expression.
 fixture=b'-'.join([b'sk',b'offline',b'local',b'only',b'0'*32])
 offline=re.compile(rb"\bcredentialBytes\s*:\s*live\s*\?\s*await\s+readWave4DevelopmentCredential\s*\(\s*\)\s*:\s*Buffer\.from\(\s*'"+re.escape(fixture)+rb"'\s*\)")
 return bool(pattern.search(offline.sub(b"reviewedOfflineFixture",raw)))
def allowed(path):
 p=PurePosixPath(path);name=p.name
 if p.parts[0]=='docs' and ('evidence' in p.parts or (p.suffix=='.json' and any(x in name.lower() for x in ('cleanup','receipt','result','audit','report','verification','inventory')))):return False
 if p.parts[0] in ('evidence','imports') and p.suffix not in {'.mjs','.js','.py','.sh','.ts','.tsx'}:return False
 if p.is_absolute() or '..' in p.parts or set(p.parts)&skip_dirs or name.startswith('.env') or name.endswith(denied_suffix):return False
 return p.suffix.lower() in code_ext or ('.mjs.pending-' in name) or name in ('.gitignore','.gitattributes','.editorconfig','Dockerfile','Makefile','Podfile','Gemfile','LICENSE')
def store(f,content):
 tmp=f.with_suffix('.tmp');tmp.write_text(json.dumps(content,ensure_ascii=False,indent=2));os.replace(tmp,f)
def snapshot(label,base,changes,excluded,source_modes=None,second_index=None):
 source_modes=source_modes or {};branch='codex/migrate-'+label+'-20261207';ref='refs/heads/'+branch
 tree_base={p.split(b'\t',1)[1].decode():p.split(None,1)[0].decode() for p in git('ls-tree','-rz','--full-tree',base).split(b'\0') if p}; proof=[];sensitive=[]
 for p,raw in list(changes.items()):
  if raw is not None and (b'\0' in raw or has_secret(raw)):
   sensitive.append(p);excluded.append(p);del changes[p]
 if not changes: return
 with tempfile.TemporaryDirectory(dir=m/'staging') as td:
  env={**os.environ,'GIT_INDEX_FILE':str(P(td)/'index')}
  git('read-tree',base,env=env)
  oids={name:hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest() for name,raw in changes.items() if raw is not None}
  unique={oid:changes[name] for name,oid in oids.items()}
  if unique:
   checks=git('cat-file','--batch-check=%(objectname) %(objecttype)',stdin=''.join(o+'\n' for o in unique).encode()).decode().splitlines()
   missing=[row.split()[0] for row in checks if row.endswith(' missing')]
   if missing:
    with subprocess.Popen(['git','-C',str(repo),'fast-import','--quiet','--done'],stdin=subprocess.PIPE) as proc:
     for oid in missing:
      body=unique[oid];proc.stdin.write(b'blob\ndata '+str(len(body)).encode()+b'\n');proc.stdin.write(body);proc.stdin.write(b'\n')
     proc.stdin.write(b'done\n');proc.stdin.close();assert proc.wait()==0
  updates=[]
  for p,raw in sorted(changes.items()):
   if raw is None:
    updates.append(b'0 '+b'0'*40+b'\t'+p.encode());proof.append({'path':p,'deleted':True});continue
   mode=source_modes.get(p,tree_base.get(p,'100644'));assert mode in ('100755','100644','120000')
   oid=oids[p]
   updates.append((mode+' '+oid+'\t'+p).encode());proof.append({'path':p,'mode':mode,'git':oid,'sha256':digest(raw),'bytes':len(raw)})
  git('update-index','-z','--index-info',env=env,stdin=b'\0'.join(updates)+b'\0')
  tree=git('write-tree',env=env).decode().strip()
 dest=receipts/(label+'.git-prepared.json')
 if dest.exists() and json.loads(dest.read_bytes())['tree']==tree: commit=json.loads(dest.read_bytes())['commit']
 else:
  commit=git('commit-tree',tree,'-p',base,'-m','Preserve '+label+' source for StarCraft migration').decode().strip()
 store(dest,dict(branch=branch,base=base,tree=tree,commit=commit,paths=proof,nonCodeOrPrivate=excluded,credentialOrBinaryReview=sensitive))
 print(label,'prepared',len(proof),'excluded',len(excluded),'review hits',len(sensitive),commit[:12],flush=True)
def working(repo_path):
 base=git('rev-parse','HEAD',cwd=repo_path).decode().strip();pspec=['.']+[':(exclude,glob)**/'+n+'/**' for n in sorted(skip_dirs) if n not in ('.git',)]+[':(exclude)'+n for n in sorted(skip_dirs) if n!='.git']
 raw=git('status','--porcelain=v1','-z','--no-renames','-uall','--',*pspec,cwd=repo_path); changes={};modes={};excluded=[]; staged={};sm={}
 for rec in raw.split(b'\0'):
  if not rec:continue
  flags=rec[:2].decode();name=rec[3:].decode();f=repo_path/name
  if not allowed(name):excluded.append(name);continue
  if flags[0] not in (' ','?'):
   sr=git('ls-files','--stage','--',name,cwd=repo_path).splitlines()
   if sr:
    mode,oid,stage=sr[0].split(b'\t')[0].split();assert stage==b'0';staged[name]=git('cat-file','blob',oid.decode(),cwd=repo_path);sm[name]=mode.decode()
   else:staged[name]=None
  if not f.exists() and not f.is_symlink():changes[name]=None;continue
  if f.is_symlink():changes[name]=os.readlink(f).encode();modes[name]='120000'
  else:changes[name]=f.read_bytes();modes[name]='100755' if f.stat().st_mode&stat.S_IXUSR else '100644'
 return base,changes,excluded,modes,staged,sm
def local(label,r):
 base,c,exc,modes,s,sm=working(r)
 if s and any(c.get(k)!=v for k,v in s.items()):snapshot(label+'-index',base,s,[],sm)
 snapshot(label,base,c,exc,modes)
def external():
 trees=json.loads((audit/'llm-worktrees-verified.json').read_bytes())['trees']
 with zipfile.ZipFile(root/'build/wave4-preservation-20261204/after-restart/working-tree-changes.zip') as z:
  t=trees[-1];c={};exc=[]
  for row in t['files']:
   n=row['path']
   if not allowed(n):exc.append(n);continue
   content=z.read('starcraft-tmg-level3/'+n);assert digest(content)==row['sha256'];c[n]=content
  snapshot('ai-v31-external',t['head'],c,exc)
 with zipfile.ZipFile(m/'intake/ai-new/source-rescue.zip') as z:
  t=trees[1];c={}
  packs={n for n in z.namelist() if n.startswith('objects/')}
  for row in t['files']:
   n=row['path'];member='objects/'+row['sha256']
   if member in packs:v=z.read(member)
   else:
    src=next(root/p for p in row['healthySourcesOrArchives'] if (root/p).is_file() and digest((root/p).read_bytes())==row['sha256']);v=src.read_bytes()
   assert allowed(n) and digest(v)==row['sha256'];c[n]=v
  snapshot('ai-working-r3',t['head'],c,[])
 for slug,snap in [('wave4-r21-shade-target-20261206','508ff52ab27f7d46238c77bda2141ee9a218458b'),('wave4-r27-fire-direction-20261206','2c3b3671dccedf96e38c9a9aa5869c2b880b7f34')]:
  folder=root/'build'/slug;d=folder/'snapshots'/snap;man=json.loads((d/'manifest.json').read_bytes());c={}
  prefix='recovery/'+slug+'/'
  for name,h in man['files'].items():
   raw=(d/name).read_bytes();assert h==digest(raw);c[name]=raw;c[prefix+'snapshots/'+snap+'/'+name]=raw
  for name in ('battle-loader.mjs','manifest.json'):c[prefix+'snapshots/'+snap+'/'+name]=(d/name).read_bytes()
  c[prefix+'apply-snapshot.mjs']=(folder/'apply-snapshot.mjs').read_bytes();snapshot('ai-frozen-'+snap[:8],man['baseCommit'],c,[])
if __name__=='__main__':
 if sys.argv[1]=='initial':
  local('ai-main',repo);external();local('ai-integration',active)
 elif sys.argv[1]=='local':local(sys.argv[2],P(sys.argv[3]).resolve())
