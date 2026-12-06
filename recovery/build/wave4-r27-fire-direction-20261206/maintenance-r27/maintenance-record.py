from pathlib import Path
import json,datetime,os,sys
base=Path("/Users/rualoud/Downloads/codex_project/project-d")
hold=Path("/Users/rualoud/Downloads/codex_project/project-d/build/wave4-r27-fire-direction-20261206/maintenance-r27")
archive=hold/'verified-backup.json'
complete=len(sys.argv)>1 and sys.argv[1]=='complete'
proof=json.loads(archive.read_bytes()) if complete else None
restore=f"python3 '{hold}/recover.py'"
record={
 'route':'StarCraft Wave4 v31, new roster, Luna xhigh',
 'recorded_at':datetime.datetime.now().astimezone().isoformat(timespec='seconds'),
 'ready_for_unmount':False,
 'ready_for_unmount_scope':'Direct physical removal of Lenovo still requires detaching the dependent room disk image via maintenance.',
 'session_quiesced':complete,
 'ready_for_room_image_detach':complete,
 'previous_state':{'room':'paused after signed r27','observer':'two read-only servers running, one stale pre-migration','fork':'not started'},
 'current_state':{'room':'paused after signed r27','observer':'both exited after SIGTERM cleanup','fork':'not started','writes_or_resume_scheduled':False,'backup':'verified on internal disk' if complete else 'read and verification in progress'},
 'exited_pids':[57590,93732],
 'remaining_holders':[{'pid':81827,'name':'diskimages-helper','path':'/Volumes/Lenovo/ProjectD-Codex/wave4-common-verified-runs/luna-r14-recovery-20261205-0854/room-journal.sparseimage','mount':str(Path("/Users/rualoud/Downloads/codex_project/project-d/build/wave4-r14-live-volume-20261205/cost-reviewed-stage1-20261204-01").parent),'reason':'System disk image helper owns the room image; maintenance can normally detach this image before ejecting the physical disk. No force or physical unmount was requested here.'}],
 'process_scope':'Only this route. Other teams and whole-disk readiness are outside this check.',
 'cwd':str(base),
 'checkpoint':{'room':"authored-6566d3efeddae8554fd77568557bb0e7b629223c",'revision':27,'signed_actions':27,'state_hash':'62bfa8dfbda64439a6c2c7c0066a12e56d656d9aabfabe84d0e83c284dab9f2b','both_seats_replayed':True,'round':1,'phase':'movement','score':[0,0],'remaining_supply':[1,2],'last_action':'Stukov Pass','provider_receipts':86,'deployment_screenshot':"/Users/rualoud/Downloads/codex_project/project-d/build/wave4-r21-shade-target-20261206/deployment-r27.png",'archive':str(hold/'signed-r27-room.tar.gz'),'verification':proof},
 'code':{'actual_room_snapshot':"508ff52ab27f7d46238c77bda2141ee9a218458b",'offline_fix_snapshot':"2c3b3671dccedf96e38c9a9aa5869c2b880b7f34",'offline_fix_verification':'r26 11 assertions passed; corrected display checked against the original receipt','commit_pending':True,'real_model_recomparison_pending':True},
 'restore':{'when':'After explicit end of disk maintenance. Restore the paused checkpoint first. No automatic match restart.','verify_archive':restore,'verify_mounted_room':restore+" --check-room '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-r14-live-volume-20261205/cost-reviewed-stage1-20261204-01'",'restore_to_new_directory':restore+" --extract-to '<new directory on a healthy disk>'",'next_play_step':'First repeat the Stukov choice independently on a copy of r26 with the new snapshot. Then attest the new snapshot on both seats and resume the original signed r27 room through the end of round 1 movement.'}}
dest=Path("/Users/rualoud/Downloads/codex_project/project-d/docs/maintenance/external-diagnostics-20261206")/'wave4.json'
tmp=dest.with_suffix('.json.tmp-wave4-v31')
with tmp.open('w') as f: json.dump(record,f,ensure_ascii=False,indent=2);f.write('\n');f.flush();os.fsync(f.fileno())
os.replace(tmp,dest)
