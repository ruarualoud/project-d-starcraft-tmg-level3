from pathlib import Path
import subprocess,json
root=Path.cwd();w=root/'.worktrees/wave4-web/starcraft-tmg-level3'
stage=root/'build/starcraft-storage-migration/staging/wave4-web'
observer=root/'.worktrees/wave3-playtest/starcraft-tmg-level3'
export=root/'starcraft-tmg-level3/build/wave4-room-observer-export/build/observer-web/human-table'
entry=json.loads((root/'build/starcraft-storage-migration/receipts/wave4-web/shared-fixed-entry.json').read_text())
pin=Path(entry['buildRoot']).parent
assert pin.name==entry['contentKey'] and (pin/'manifest.json').is_file()
(stage/'shared-pin').write_text(str(pin)+'\n')
origin=next((root/'build/starcraft-r27-oss-restore-20261206/restored').glob('*/rooms/authored-*/host.private.json')).parent
destination=stage/'historical-r27'
destination.mkdir(exist_ok=True)
for name in ['host.private.json','room.sqlite','room.sqlite-wal','room.sqlite-shm']:
 if (origin/name).is_file() and not (destination/name).exists():
  subprocess.run(['cp','-c',str(origin/name),str(destination/name)],check=True)
print(pin,flush=True)
