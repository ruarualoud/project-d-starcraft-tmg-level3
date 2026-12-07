"""Validate the approved candidate freeze in a PPO checkpoint cutover."""

import hashlib
import json


def verify_checkpoint_candidate_version(cutover, sample, *, version, freeze_sha256):
    manifest = cutover["manifest"]
    freeze = cutover["newPolicy"]["freeze"]
    actual_version = freeze.get("candidateVersion")
    if actual_version != version or (
        "candidateVersion" in manifest and manifest["candidateVersion"] != actual_version
    ):
        raise ValueError("checkpoint candidate version differs from the approved cutover")

    # The approved cutover freeze consists of string identifiers and digests.
    # Its encoding matches the frozen referee's sorted canonical JSON.
    canonical = json.dumps(freeze, separators=(",", ":"), ensure_ascii=False, sort_keys=True)
    actual_sha256 = hashlib.sha256(canonical.encode("utf-8")).hexdigest()
    if actual_sha256 != freeze_sha256 or sample["observation"]["freezeHash"] != actual_sha256:
        raise ValueError("checkpoint and sample do not match the approved freeze")
    return actual_version
