"""Seal a verified native checkpoint, its indexes and the corresponding PPO exports."""
import json
from pathlib import Path
import runpy
import shutil
import sys

work=Path(__file__).resolve().parent
revision=int(sys.argv[1])
if revision==316:
    space=work.parent/'receipts/ppo/space-window-07.json'
    if not space.exists() or shutil.disk_usage(work).free<1_200_000_000:
        raise SystemExit('r316 verified; sealing awaits the allocated 1.2 GB free-space floor')
proof=work/f'legacy-r{revision}.json'
row=json.loads(proof.read_bytes())
files={'native/room-backup.zip':row['localArchive'], 'receipts/new-restore.json':str(proof)}
files['receipts/verify-archive.py']=str(work/'verify-archive.py')
for path in (work/'legacy/indexes'/str(revision)).iterdir():
    files['receipts/'+path.name]=str(path)
if revision==446:
    local=work.parents[2]/'build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected'
    room=next((local/'campaign-games-active').glob('*/'+row['room']))
    for name in ('trajectory.json.br','rollout.json','learner-trajectory.json','result.public.json',
                 'replay.public.json','admission.public.json'):
        files['terminal/'+name]=str(room/name)
    files['terminal/collection.public.json']=str(room.parent/'collection.public.json')
    files['receipts/admission-review.json']=str(work/'r446-admission.json')
    files['receipts/frozen-policy-slice.json']=str(work/'r446-frozen-policy-slice.json')
    files['receipts/replay-tail.mjs']=str(work/'replay-tail.mjs')
spec=dict(batch=f'ppo-legacy-r{revision}-01',category='verified-legacy-snapshot',files=files)
runpy.run_path(str(work/'seal-batch.py'))['seal'](spec)
