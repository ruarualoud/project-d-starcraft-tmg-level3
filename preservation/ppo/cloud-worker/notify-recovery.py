"""Record explicit desktop acknowledgement separately from notification submission."""
import json
import subprocess
import sys
import time
from pathlib import Path
from checkpoint import atomic,encode
def main(path):
    data=json.loads(path.read_bytes());lane=data['lane'];code=data['code'];rev=data['revision']
    caption=f'StarCraft 云端原房 {lane} 已停止。最近检查点 R{rev}。故障代码 {code}。已保存现场，请查看协调会话。'
    if '-stall-r' in path.stem:
        caption=f'StarCraft {lane} 路心跳正常，但检查点长期停在 R{rev}。现场和重试仍保留，请查看协调会话。'
    stmt='on run argv\nset r to display dialog (item 1 of argv) with title "云端自博弈故障" buttons {"已看到"} default button "已看到" with icon caution giving up after 3600\nif gave up of r then return "expired"\nreturn "acknowledged"\nend run'
    state='unavailable'
    try:
        r=subprocess.run(['osascript','-e',stmt,caption],capture_output=True,text=True,timeout=3620)
        if r.returncode==0 and r.stdout.strip() in ('acknowledged','expired'):state=r.stdout.strip()
    except (OSError,subprocess.TimeoutExpired):pass
    atomic(path.with_name(path.stem+'-dialog.json'),encode(dict(lane=lane,code=code,status=state,utc=time.time())))
if __name__=='__main__':main(Path(sys.argv[1]))
