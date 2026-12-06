import datetime,json,time,sys,subprocess
from pathlib import Path
m=Path('build/starcraft-storage-migration');s=m/'staging/wave4-web'
opening=datetime.datetime.fromisoformat(json.loads((m/'receipts/wave4-web/allocation-01.json').read_text())['startAfter'])
while True:
 remaining=(opening-datetime.datetime.now().astimezone()).total_seconds()
 if remaining<=0:break
 time.sleep(min(remaining,30))
for script in ['prepare-shared.py','seal-room.py']:
 subprocess.run([sys.executable,str(m/'with-io-window.py'),'--',sys.executable,str(s/script)],check=True)
