"""Restore the downloaded OSS object into a new private directory."""
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import shutil
import subprocess
import tarfile
import tempfile

os.umask(0o077)
root = Path(__file__).resolve().parents[1]
project = root.parents[1]
seal = json.loads((root / 'sealed.public.json').read_bytes())
original = root / 'envelope' / seal['name']
returned = root / 'cloud-return' / seal['name']
download = Path('/Users/rualoud/Downloads') / seal['name']
expected = 'fd35bb946cbd20e8a9da94f9d5ceb3c11e20258bd04cccf50469d966bf7ad767'

def sha(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()

class DigestReader:
    def __init__(self, src):
        self.src = src
        self.digest = hashlib.sha256()
        self.count = 0
    def read(self, n):
        data = self.src.read(n)
        self.digest.update(data)
        self.count += len(data)
        return data

def unpack(tar, base, permitted, consume=None):
    names = set()
    for member in tar:
        name = PurePosixPath(member.name)
        if name.is_absolute() or '..' in name.parts or not name.parts:
            raise ValueError('Invalid member path')
        if member.isdir():
            base.joinpath(*name.parts).mkdir(parents=True,exist_ok=True)
            continue
        if not member.isfile() or member.name in names or not permitted(member.name):
            raise ValueError('Unexpected archive member '+member.name)
        names.add(member.name)
        if consume is not None and consume(tar,member):
            continue
        target = base.joinpath(*name.parts)
        target.parent.mkdir(parents=True, exist_ok=True)
        with target.open('xb') as out, tar.extractfile(member) as src:
            if member.size < 4*1024**2:
                shutil.copyfileobj(src,out,1024*1024)
            else:
                while block:=src.read(64*1024):
                    if block.count(0)==len(block):
                        out.seek(len(block),1)
                    else:
                        out.write(block)
                assert out.tell()==member.size
                out.truncate(member.size)
        if member.mode & 0o100:
            target.chmod(0o700)
        os.utime(target,(member.mtime,member.mtime),follow_symlinks=False)
        assert target.stat().st_size == member.size
    return names

if not returned.exists():
    assert download.is_file() and download.stat().st_size == seal['cipherBytes']
    assert sha(download) == seal['cipherSHA256']
    os.link(download, returned)
    # Keep the original browser download in place and avoid a second local allocation.
assert not returned.samefile(original) and returned.stat().st_size == seal['cipherBytes']
assert sha(returned) == sha(original) == seal['cipherSHA256']
assert not (root/'restored').exists()
prior = project / 'build/wave4-r27-fire-direction-20261206/maintenance-r27/files.sha256.private.json'
manifest = json.loads(prior.read_bytes())
assert len(manifest)==918
room_bytes=sum(v['size'] for v in manifest.values())
assert shutil.disk_usage(root).free > room_bytes+256*1024**2
stage = Path(tempfile.mkdtemp(prefix='restore-staging-', dir=root))
pack = stage/'payload'
pack.mkdir()
instance=stage/'cost-reviewed-stage1-20261204-01'
instance.mkdir()
members=set()
include = seal['includedRoots']
archive_digest=None
def restore_inner(tar, member):
    global members,archive_digest
    if member.name!='maintenance-r27/signed-r27-room.tar.gz':
        return False
    assert archive_digest is None and member.size==seal['archiveBytes']
    with tar.extractfile(member) as src:
        stream=DigestReader(src)
        with tarfile.open(mode='r|gz',fileobj=stream) as inner:
            members=unpack(inner,instance,lambda n:n in manifest)
        while stream.read(1024*1024):
            pass
        assert stream.count==member.size
        archive_digest=stream.digest.hexdigest()
    assert archive_digest==seal['archiveSHA256']==expected
    return True

cmd = ['gpg','--no-options','--homedir',str(project/'build/gr27'),'--batch','--no-tty','--no-symkey-cache','--pinentry-mode','loopback','--passphrase-file',str(root/'key/r27-openpgp.passphrase'),'--decrypt',str(returned)]
with subprocess.Popen(cmd, stdout=subprocess.PIPE) as proc:
    with tarfile.open(mode='r|',fileobj=proc.stdout) as tar:
        files=unpack(tar, pack, lambda n: any(n==i or n.startswith(i+'/') for i in include),consume=restore_inner)
    while proc.stdout.read(1024*1024):
        pass
    assert proc.wait() == 0, 'OpenPGP authentication failed'
assert archive_digest==expected and members==set(manifest)
mf=pack/'maintenance-r27/files.sha256.private.json'
assert sha(mf)==sha(prior) and json.loads(mf.read_bytes())==manifest
for name, record in manifest.items():
    p=instance/name
    assert p.stat().st_size == record['size'] and sha(p) == record['sha256'], name
proof=json.loads((instance/'luna-stage1/r21-shade-target/verified-stop.public.json').read_bytes())
assert sha(pack/'reference/deployment-r27.png') == proof['imageHash']
stage.rename(root/'restored')
data={'bucket':'sc-backup-test-qlrzr029sk','region':'oss-cn-hangzhou','object':returned.name,'downloadSource':('OSS multipart object, verified HTTPS range downloads' if (root/'oss-roundtrip.public.json').is_file() else 'Chrome OSS object download'),'cipherBytes':returned.stat().st_size,'cipherSHA256':sha(returned),'authenticatedDecryption':True,'archiveSHA256':expected,'manifestSHA256':sha(prior),'filesVerified':len(members),'restoredFileBytes':sum(x['size'] for x in manifest.values()),'screenshotSHA256':proof['imageHash'],'separateDownloadedInode':True}
(root/'restored-files.public.json').write_text(json.dumps(data,indent=2)+'\n')
print(json.dumps(data))
