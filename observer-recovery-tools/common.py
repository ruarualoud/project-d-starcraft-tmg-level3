from pathlib import Path
import os,sys,json,hashlib,datetime
P=Path('/Users/rualoud/Downloads/codex_project/project-d')
I=P/'starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration'
B=Path(__file__).resolve().parent
W=B/'restored-wave1'
A=P/'build/wave4-preservation-20261204/after-restart'
O='authored-2e06ce5dea965b596e78ba81c980e78957d044ed'
R='authored-9b433b8128424df093ac73962138cf009c335a4a'
root='starcraft-tmg-level3/build/wave4-hosted-agent/stukov-taldarim-dual-authored'
E=Path('/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201')
reports=['output/pdf/2026-11-11-battle-reports','output/pdf/battle-reports-20261110']
sources=['build/ticket-23-slice-248-standard-2000-aa-live-v1/'+n for n in ['restart-20261110-daelaam-r1-v4','restart-20261110-daybreak-r1-v4']]
forks=['build/ticket-23-slice-248-versioned-charge-room-forks-v1/'+n for n in ['daelaam-shade-r149-20261110','daybreak-shade-runtime-20261110']]
previous=['build/ticket-23-slice-248-standard-2000-aa-live-v1/'+n for n in ['repair-20261109-r1-daelaam','repair-20261109-r1-known-enemy-a1']]
def dump(f,data):
 with f.open('x') as out: json.dump(data,out,ensure_ascii=False,indent=1)
def read(f):return json.loads(f.read_bytes())
def hashfile(f):
 h=hashlib.sha256()
 with f.open('rb') as src:
  for b in iter(lambda:src.read(2**20),b''):h.update(b)
 return h.hexdigest()
