"""Regression coverage for the PPO checkpoint request and segment checks."""

import copy
import hashlib
import unittest

from ppo_checkpoint_request import checkpoint_request_row
from ppo_checkpoint_segment import verify_checkpoint_candidate_version


class CheckpointRequestTests(unittest.TestCase):
    def setUp(self):
        self.slot = {"room": "example-room", "revision": 137}
        self.row = {**self.slot, "kind": "checkpoint", "sha256": "a" * 64, "size": 1024}

    def test_legacy_and_current_requests_normalize_to_one_identity(self):
        explicit = {**self.row, "file": "r000137.zip"}
        self.assertEqual(checkpoint_request_row(self.row, **self.slot), explicit)
        self.assertEqual(checkpoint_request_row(explicit, **self.slot), explicit)
        self.assertNotIn("file", self.row)

    def test_explicit_mismatches_are_rejected(self):
        for override in (
            {"file": "r000138.zip"},
            {"file": None},
            {"revision": True},
            {"revision": 138},
            {"room": "another-room"},
            {"kind": "terminal"},
        ):
            with self.subTest(override=override), self.assertRaises(ValueError):
                checkpoint_request_row({**self.row, **override}, **self.slot)


class CheckpointSegmentTests(unittest.TestCase):
    def setUp(self):
        self.version = "v31_native_spatial_candidates_v7"
        self.digest = hashlib.sha256(
            b'{"candidateVersion":"v31_native_spatial_candidates_v7","runtimeHash":"example"}'
        ).hexdigest()
        self.cutover = {
            "manifest": {"lastV6": 136, "firstV7": 137},
            "newPolicy": {"freeze": {"runtimeHash": "example", "candidateVersion": self.version}},
        }
        self.sample = {"observation": {"freezeHash": self.digest}}

    def verify(self, cutover=None, sample=None, digest=None):
        return verify_checkpoint_candidate_version(
            self.cutover if cutover is None else cutover,
            self.sample if sample is None else sample,
            version=self.version,
            freeze_sha256=self.digest if digest is None else digest,
        )

    def test_approved_candidate_version_is_read_from_the_frozen_policy(self):
        self.assertEqual(self.verify(), self.version)
        self.cutover["manifest"]["candidateVersion"] = self.version
        self.assertEqual(self.verify(), self.version)

    def test_explicit_bad_candidate_versions_are_rejected(self):
        for field in ("manifest", "policy"):
            with self.subTest(field=field), self.assertRaises(ValueError):
                cutover = copy.deepcopy(self.cutover)
                version = cutover["manifest"] if field == "manifest" else cutover["newPolicy"]["freeze"]
                version["candidateVersion"] = "v31_native_spatial_candidates_v6"
                self.verify(cutover=cutover)

    def test_freeze_hash_mismatches_are_rejected(self):
        with self.assertRaises(ValueError):
            self.verify(sample={"observation": {"freezeHash": "0" * 64}})
        with self.assertRaises(ValueError):
            self.verify(digest="0" * 64)
        self.cutover["newPolicy"]["freeze"]["runtimeHash"] = "changed"
        with self.assertRaises(ValueError):
            self.verify()
