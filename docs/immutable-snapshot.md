# Offline immutable run candidate

`python console/scripts/exact_snapshot.py --repo . --commit <40-character-commit-sha>`
checks the exact committed Git objects for the console's run state, without a
network request, provider credential, or production mutation. CI runs the
check against its actual checkout SHA. It prints only the commit and count,
never run details, artifact links, or contents. Zero runs is valid only when
the committed runs tree exists and is successfully enumerated.

The optional `--out <new-private-file>` writes a bounded deterministic JSON
candidate with the exact commit, runs tree and per-run state/artifact blob
SHAs. It reads metadata only, not media or reports, and ignores working-tree
edits. It rejects missing metadata, symlinks, partial Git objects, unsupported
run schema, malformed or duplicate JSON keys, and excessive size. The name
must not already exist; the file uses owner-only permissions on POSIX.
Never commit, publish, upload as a CI artifact, or print an actual candidate.
It includes existing run metadata and artifact references for private use.

A local commit is **not evidence of current main**. The output explicitly
sets `currentMainVerified:false`, has no observation timestamp, and is not
accepted as a production sync request. The current exact-source reconciliation
and all controller approval gates remain authoritative.

## Research: an optional future independent source

GitHub Actions can request a short-lived OIDC identity token for a designated
job, with a custom audience and repository/workflow/ref/commit claims
([GitHub OIDC reference](https://docs.github.com/en/actions/reference/security/oidc)).
Standard hosted runners in public repositories are covered by GitHub's free
usage terms ([billing and usage](https://docs.github.com/en/actions/concepts/billing-and-usage)).
A candidate-only job would need no long-lived shared secret. However, adding
`id-token: write` and a backend trust rule is a new authentication grant;
**this release does not add them or create an inbound endpoint**.

A separately approved future implementation must bind the issuer, stable
repository/owner IDs, exact workflow path, main branch, allowed event, hosted
runner, short validity and the exact candidate body hash to an expected
audience; verify the JWT signature against the fixed issuer's keys; reject
replays or partial/old observations; compare the checked-out SHA to current
main immediately before submission; and preserve every existing production
approval/ownership gate and deduplication rule. Do not accept pull-request,
fork, user-supplied URLs or arbitrary claims as trusted. Never transmit Drive
account details, analytics or private credentials. No paid runners or added
artifacts; keep the authenticated coordinator fallback because scheduled
Actions may run late or be disabled after repository inactivity
([scheduled event limitations](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)).
