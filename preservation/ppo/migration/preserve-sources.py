"""Preserve the PPO seat's named originals in a verified, immutable local batch."""
import csv
import hashlib
import json
import os
from pathlib import Path
import stat
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent
PROJECT = ROOT.parents[2]
ROUTE = Path('/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201')
WORKTREE = ROUTE / 'starcraft-tmg-level3'
INDEX = PROJECT / 'build/starcraft-preservation-audit-20261206/three-routes-backup-order.tsv'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def put(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        if path.read_bytes() != data:
            raise ValueError('existing archive member differs')
        return 0
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        tmp.write(data)
        tmp.flush()
        os.fsync(tmp.fileno())
    try:
        try:
            os.link(tmp.name, path)
            created = 1
        except FileExistsError:
            created = 0
        if path.read_bytes() != data:
            raise IOError('readback mismatch')
        return created
    finally:
        Path(tmp.name).unlink()


def capture():
    os.umask(0o077)
    statuses = {'仅在联想盘找到', '目前仅证实内盘'}
    with INDEX.open() as stream:
        rows = [r for r in csv.DictReader(stream, delimiter='\t')
                if 'PPO' in r['路线'] and r['已核副本'] in statuses]
    entries, errors, added = [], [], 0
    for row in rows:
        src = Path(row['文件路径'])
        root = ROUTE if row['已核副本'] == '仅在联想盘找到' else PROJECT
        relative = str(src.relative_to(root))
        try:
            link = str(src.resolve(strict=True))
            meta = src.stat()
            data = src.read_bytes()
            actual = digest(data)
            added += put(ROOT / 'source-batch' / 'objects' / actual, data)
            entries.append(dict(root=str(root), relative=relative, resolved=link,
                                sha256=actual, inventorySha256=row['SHA256'],
                                size=len(data), mode=stat.S_IMODE(meta.st_mode),
                                gitStatus=row['Git状态或快照'], group=row['覆盖范围']))
            if actual != row['SHA256']:
                errors.append(dict(path=relative, issue='inventory hash differs; current bytes preserved'))
        except OSError as exc:
            errors.append(dict(path=relative, issue=type(exc).__name__, errno=exc.errno))
    head = subprocess.check_output(['git','-C',str(WORKTREE),'rev-parse','HEAD']).decode().strip()
    manifest = dict(worktreeHead=head, route=str(ROUTE), inventorySha256=digest(INDEX.read_bytes()),
                    entries=entries, failures=errors)
    raw=(json.dumps(manifest, sort_keys=True, ensure_ascii=False, indent=2)+'\n').encode()
    key=digest(raw)
    published = put(ROOT / 'source-batch' / 'manifests' / (key+'.json'), raw)
    print(json.dumps(dict(inputPaths=len(rows), preservedPaths=len(entries), errors=errors,
                          uniqueBytes=sum(x['size'] for x in {e['sha256']:e for e in entries}.values()),
                          newPayloadObjects=added, newManifests=published, manifestSha256=key)))
    return bool(errors)


if __name__ == '__main__':
    raise SystemExit(capture())
