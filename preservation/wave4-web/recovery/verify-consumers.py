import os,time,re,json,subprocess
from pathlib import Path
p=Path.cwd();w=p/'.worktrees/wave4-web/starcraft-tmg-level3';m=p/'build/starcraft-storage-migration';s=m/'staging/wave4-web'
while not (s/'shared-pin').exists():time.sleep(5)
for _ in range(400):
 a=(s/'search.log').read_text(errors='replace') if (s/'search.log').exists() else ''
 b=(s/'observer.log').read_text(errors='replace') if (s/'observer.log').exists() else ''
 sr=re.search(r'原玩家战桌 (http://127\.0\.0\.1:\d+)',a)
 obs=next((json.loads(l) for l in b.splitlines() if l.startswith('{"roomId"')),None)
 if sr and obs:break
 if ('Error:' in a or 'Error:' in b or 'ERR_' in a or 'ERR_' in b):raise RuntimeError((a+b)[-1250:])
 time.sleep(2)
else:raise TimeoutError('consumer startup')
pin=(s/'shared-pin').read_text().strip()
os.environ['CHROME_BIN']='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
output=m/'receipts/wave4-web/shared-build-consumers.json'
subprocess.run(['node','scripts/verify-wave4-shared-table.mjs',pin,sr.group(1),obs['joinUrl'].split('/room/')[0],obs['roomId'],str(output)],cwd=w,check=True)
print(output)
