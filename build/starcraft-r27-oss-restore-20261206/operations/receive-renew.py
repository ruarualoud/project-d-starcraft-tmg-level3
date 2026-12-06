from pathlib import Path
import hashlib,gzip,json,os,subprocess,time,sys,re
os.umask(0o077)
p=Path(__file__).resolve().parent;w=p.parent
d=Path('/Users/rualoud/Downloads')
private=w/'key'
def invoke(args):return subprocess.run(args,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
def read_ui(pattern,roles):return invoke([str(p/'shell-controls'),'read',pattern,roles,'0']).stdout
prefix=sys.argv[1];count=int(sys.argv[2])
assert re.fullmatch(r'r27renewv[2-9][0-9]*',prefix) and 1<=count<=20
def complete_bytes(i):
    try:
        return gzip.decompress(b''.join((private/f'{prefix}-{j:02d}').read_bytes() for j in range(i+1)))
    except (EOFError,FileNotFoundError):return None
for i in range(count):
    n=f'{prefix}-{i:02d}'
    part=private/n;f=d/n
    if part.exists():
        if complete_bytes(i) is not None:break
        continue
    if not f.exists():
        cmd=p/'piece.command';cmd.write_text('cloudshell download '+n+'\n')
        r=invoke(['/usr/bin/osascript','-e','tell application "System Events" to set frontmost of process "Google Chrome" to true'])
        if r.returncode:raise SystemExit('could not target Chrome')
        r=invoke([str(p/'shell-keys'),str(cmd)])
        if r.returncode:raise SystemExit('Cloud Shell command entry: '+r.stdout)
        confirmed=False
        for _ in range(100):
            if f.is_file():break
            if not confirmed and 'matches 0' not in read_ui('^确认$','AXButton') and 'matches 0' not in read_ui(n+'$','AXStaticText'):
                r=invoke([str(p/'shell-controls'),'press','^确认$','AXButton','0'])
                confirmed=r.returncode==0
            time.sleep(2)
    if not f.is_file():raise SystemExit('awaiting official download of '+n)
    assert 0<f.stat().st_size<=8192
    f.chmod(0o600);os.rename(f,part)
    print('received scoped ticket fragment',i+1,'/',count,flush=True)
    if complete_bytes(i) is not None:break
count=i+1
compressed=b''.join((private/f'{prefix}-{i:02d}').read_bytes() for i in range(count))
raw=gzip.decompress(compressed);t=json.loads(raw)
orig=json.loads((private/'r27-active-tickets.json').read_bytes())
for field in ('uploadId','key','bucket','total'):
    assert t[field]==orig[field]
if 'put' in t:
    got=set(map(int,t['saved'])); todo=set(map(int,t['put'])); assert not got&todo and got|todo==set(range(1,880))
    assert (t['count'],t['firstBytes'],t['partBytes'])==(879,4194304,1048576)
else:
    ledger=w/('transfer-'+hashlib.sha256(orig['uploadId'].encode()).hexdigest()[:16])/'completed.json'
    assert t['etag'].strip('"').lower()==json.loads(ledger.read_bytes())['etag'].strip('"').lower()
    t={**orig,'get':t['get'],'head':t['head']}
dest=private/(prefix+'-tickets.json')
if dest.exists(): assert json.loads(dest.read_bytes())==t
else:
    with dest.open('x') as out: json.dump(t,out,separators=(',',':'))
print('Verified object and original upload identity. Existing cloud parts',len(t['saved']),flush=True)
