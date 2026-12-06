# Restore the existing segmented A room
Use the fixed base runtime and worker package SHA256 values in segment/manifest.json.
Extract those packages under runtime/ and workers/, then safely overlay these ordinary
relative files and verify SHA256SUMS. runtime-v5.diff reconstructs the same source bytes.
Restore opening metadata and every changed SQLite block/sample through R270. Preserve
the R258 v5 segment in local segment/. Apply the R271 segment payload to local segment-v6/;
its ZIP member prefix is segment/ for compatibility with the existing archive protocol.
Supply config.safe.json from config.template.json with absolute local paths. The historical
signed revisions are 1..257 v2, 258..270 v5, 271 onward v6. Frozen weights/rules/candidates
and the entire 270-sample prefix are checked by the loader. No credentials are bundled.

Run regression on an isolated R270 copy before applying R271:
  node runtime/starcraft-tmg-level3/scripts/test-segment-v6.mjs
  python3 test_alarm.py
  python3 workers/verify-storage.py
  python3 workers/verify-recovery.py
  python3 verify_overlay.py
offline_step.py creates exactly one isolated native R271 and stops at its signed boundary;
never repeat it on an already advanced copy. test_supervisor.py uses only that local fixture
and mocked HTTP. verify_delta.py takes absolute canonical-R270, ZIP, and fresh destination
paths. Cold recovery uses the restored room, the frozen seed from runtime/jobs/config.json:
  node runtime/starcraft-tmg-level3/scripts/cloud-segment-resume.mjs --mode=segment-verify --resume=<absolute-restored-room> --seed=<frozen-A-seed> --report=<safe-report>

Production uses the existing A RSA identity and the encrypted R270 grant's R271 next slot:
  python3 launch_segment.py <encrypted-source-grant.cms> --sha256=<ciphertext-sha256>
It requires ready.safe.json offlinePassed=true and a separately supplied private task-only
alarm capability with a successful A_ALARM_TEST. No HF/AWS account credential is allowed.
The supervisor resumes only the original room, keeps the original task deadline, checks each
fixed receipt before archive_ack.confirm/GC, and gates final upload on the last offer flag.
No training, new room, ntfy transport, or old watchdog is started.
