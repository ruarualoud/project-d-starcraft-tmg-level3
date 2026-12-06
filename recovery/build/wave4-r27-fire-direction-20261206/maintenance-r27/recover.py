from pathlib import Path
import argparse, hashlib, json, os, shutil, subprocess, tarfile
p=argparse.ArgumentParser(description='Verify the paused checkpoint, or restore its archive to a new directory. No room worker is started.')
p.add_argument('--extract-to',type=Path,help='New directory on a healthy volume. Its parent must exist.')
p.add_argument('--check-room',type=Path,help='Verify an already mounted or restored room root.')
args=p.parse_args()
os.umask(0o077)
saved=Path(__file__).resolve().parent
proof=json.loads((saved/'verified-backup.json').read_bytes())
archive=saved/proof['name']
with archive.open('rb') as f:
 if hashlib.file_digest(f,'sha256').hexdigest()!=proof['sha256']: raise SystemExit('Archive checksum differs')
print('Archive checksum verified',flush=True)
if args.extract_to:
 dest=args.extract_to.absolute()
 if dest.exists() or not dest.parent.is_dir(): raise SystemExit('Choose a new directory under an existing parent')
 if shutil.disk_usage(dest.parent).free<proof['sourceBytes']+100*1024**2: raise SystemExit('Insufficient free space on the destination')
 dest.mkdir(mode=0o700)
 with tarfile.open(archive,'r|gz') as f: f.extractall(dest,filter='data')
 subprocess.run(['node',str(saved/'verify-checkpoint.mjs'),str(dest)],check=True)
if args.check_room:
 subprocess.run(['node',str(saved/'verify-checkpoint.mjs'),str(args.check_room.resolve(strict=True))],check=True)
