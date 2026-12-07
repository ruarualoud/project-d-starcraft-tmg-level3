# Archive mailbox consumer recovery source

This is a portable source export of the deployed consumer. It retains the HEAD-only mailbox reader, signed conditional archive PUT, HEAD size and CRC64 validation, manifest and recipient pins, recovery checks, release journal, private status proof, and acknowledgement replay handling. Provider identity, bucket hostname, filesystem layout, original sender fingerprint, approved manifest hash and allowed batch list are supplied by a private runtime profile.

## Offline verification

Requires Linux, Python 3.12 with cryptography, and liblzma for CRC64. The live transport also uses curl. Install the separate image dependencies only for canonical evidence using reversible image records.

    python -B -m unittest -v test_offline.py

The Node contract harness requires an externally supplied synthetic fixture. It refuses any file whose digest or synthetic marker differs, runs the actual Python parser and seal verifier against an in-memory transport, and writes the simulated request headers in the ackHeaders field. No provider calls are made by the harness.

    python -B node_fixture_check.py --fixture synthetic.json --fixture-sha256 <sha256> --output ack-proof.json

The fixture stays outside this source package. It includes synthetic key material solely for testing.

## Recovery inputs

Copy profile.example.json to an owner-private profile and supply real values via your existing secure delivery process. Paths are resolved relative to the working directory if given as relative paths. Use an owner-only runtime directory and owner-only profile, key and lease files. Configuration and any existing journal, approvals or credentials must be supplied separately and must not be copied into the source package.

The runtime directory contains the separately approved approved.json and the independently verified drive-attestation.json. The consumer reads the existing checkpoint and per-lane event logs. The checkpoint supplies the frozen revision, pending build queue and configured build floor. Available space comes from statvfs on the configured run directory. A new archive starts only when a pending build exists and working-disk space is below that floor. Already admitted transactions and terminal receipt recovery bypass that gate.

Provide the authorized HEAD-only bootstrap through the existing private handoff. The private bootstrap file keeps the mailbox HEAD URL and the confirmed issuer exclusivity flag. Valid renewed HEAD leases and independent journal entries persist in the same private runtime directory. A valid authorization for each archive, separate recovery attestation, and matching canonical evidence are required before any local release.

    python -B wave3_mailbox.py --config /path/to/private-profile.json --once

Omit --once to run the single-owner poll loop. A scheduled one-shot exits safely if the same worker already holds the lock. Expired read leases without a usable bootstrap await a fresh private bootstrap.

## Source provenance

source-fingerprints.json lists the SHA-256 and byte length of each deployed source input and each portable equivalent. The member verifier and reversible image reader are the read-only subsets the consumer uses. Provider deployment, manifests, runtime snapshots, signed URLs, private keys and state ledgers are excluded. This consumer consumes approved queues. Evidence closure, package creation, independent retention and candidate admission belong to the producer and approval workflow.

### Refreshing an idle mailbox from a background Git client

An authorized writer on the signer branch can refresh the polling lease for an acknowledged queue by retaining its existing `run` digest in `.github/wave3-oss-mailbox-job.json`, setting `operation` to `renew-final-ack`, and updating `requestedAt` before a normal Git push. Use the current UTC timestamp for `requestedAt` so Git records a change. The signer checks the registered queue digest and its last acknowledgement before renewing. A current lease with more than 30 minutes remaining needs no write. The consumer obtains the sealed renewal through its existing private mailbox poll. Run this before that poll expires.

The offline dispatch test accepts the pinned recipient public PEM. Run `node ops/wave3-mailbox/test_idle_renewal_push.mjs /path/to/recipient-public.pem` from the repository root.
