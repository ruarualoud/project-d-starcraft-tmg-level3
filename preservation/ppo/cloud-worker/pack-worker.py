"""Build the credential-free job scripts. The native game bundle is independently pinned."""
import hashlib
import io
import json
from pathlib import Path
import tarfile

BASE=Path(__file__).resolve().parent
FILES=('alarm.py','archive_ack.py','channel.mjs','checkpoint.py','coordinator.py','hub_io.py','install-io.py',
       'one_game.py','put_object.py','restore.py','session.py','transport.py','verify-storage.py')
def main():
    path=BASE/'worker-scripts.tar.gz'
    with path.open('xb') as out,tarfile.open(fileobj=out,mode='w:gz',compresslevel=8) as tar:
        manifest=[]
        for n in FILES:
            b=(BASE/n).read_bytes()
            manifest.append(hashlib.sha256(b).hexdigest()+'  '+n)
            member=tarfile.TarInfo(n);member.size=len(b);member.mode=0o600;tar.addfile(member,io.BytesIO(b))
        sums=('\n'.join(manifest)+'\n').encode();m=tarfile.TarInfo('SHA256SUMS');m.size=len(sums);tar.addfile(m,io.BytesIO(sums))
    print(json.dumps({'file':path.name,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'bytes':path.stat().st_size,'scriptFiles':len(FILES)}))
if __name__=='__main__':main()

