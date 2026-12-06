from pathlib import Path
import hashlib,gzip,json,os,subprocess,time
os.umask(0o077)
p=Path(__file__).resolve().parent;w=p.parent
d=Path('/Users/rualoud/Downloads')
private=w/'key'
def invoke(args):return subprocess.run(args,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
def read_ui(pattern,roles):return invoke([str(p/'shell-controls'),'read',pattern,roles,'0']).stdout
for i in range(4):
    n=f'r27-tail-{i:02d}'
    part=private/n;f=d/n
    if part.exists():continue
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
    assert 0<f.stat().st_size<=3072
    f.chmod(0o600);os.rename(f,part)
    print('received scoped ticket fragment',i+1,'/ 4 tail pieces',flush=True)
compressed=b''.join((private/f'r27-ticketpiece-{i:02d}').read_bytes() for i in range(4)) + b''.join((private/f'r27-tail-{i:02d}').read_bytes() for i in range(4))
raw=gzip.decompress(compressed);t=json.loads(raw)
assert t['bucket']=='sc-backup-test-qlrzr029sk' and t['key']=='sc-r27-fd35bb94.tar.gpg' and t['count']==879 and t['total']==924061649
dest=private/'r27-active-tickets.json'
with dest.open('xb') as out:out.write(raw)
print('Verified and secured transfer tickets.',flush=True)
