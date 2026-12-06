"""Refresh six-seat counts locally while the actual archive workers run independently."""
from datetime import datetime, timezone
import fcntl
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time

migration = Path(__file__).resolve().parents[1]
seat = migration / "receipts/ai-new"
state_path = seat / "background-report-worker.json"
os.umask(0o077)

def read(path):
    return json.loads(path.read_bytes())

def save(value):
    with tempfile.NamedTemporaryFile(mode="w", dir=seat, delete=False) as writer:
        json.dump(value, writer, indent=2)
        writer.flush()
        os.fsync(writer.fileno())
    os.replace(writer.name, state_path)

if __name__ == "__main__":
    with (seat / "background-session.lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            sys.exit(0)
        state = {"pid":os.getpid(), "intervalSeconds":120, "maximumHours":4, "network":False}
        # The process belongs to this migration window and has a bounded lifetime.
        for _ in range(120):
            proc = subprocess.run([sys.executable, "-B", str(migration / "staging/background-progress.py")],
                                  stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            state["phase"] = "observing" if proc.returncode == 0 else "snapshot-needs-retry"
            if proc.returncode == 0:
                progress = read(migration / "receipts/background-progress.json")
                state["registered"] = progress["totals"]["registered"]["objects"]
                state["verified"] = progress["totals"]["verified"]["objects"]
                if state["registered"] and state["registered"] == state["verified"]:
                    state["phase"] = "registered-queue-verified"
            state["checkedAt"] = datetime.now(timezone.utc).isoformat()
            save(state)
            if state["phase"] == "registered-queue-verified":
                break
            time.sleep(120)
        state["workerExit"] = state["phase"] if state["phase"] == "registered-queue-verified" else "reporting-window-ended"
        save(state)
