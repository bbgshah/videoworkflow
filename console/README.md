# Pidailey Studio console source

Portable source for the authenticated Cloudflare Worker and optional static
frontend build. This directory deliberately excludes generated Pages files,
deployment identifiers, account selectors, OAuth credentials, owner keys,
private logs, provider response payloads, and real user data. Do not commit
these from a deployment environment.

## Local verification
Use Node 22+ and Python 3.12+:
```sh
npm test
python scripts/test_drive_onboarding.py
python scripts/test_drive_rotation.py
node scripts/build-pages.mjs
```
The test suite uses synthetic SQLite and provider fixtures, not real accounts.
The optional static build writes generated files to `pages/`. For a real build,
set `PIDAILEY_BACKEND_ORIGIN` to the approved HTTPS backend origin privately.
Use the backend's direct page if the separately hosted static version has not
been deployed. Existing frontend versions retain compatible authenticated APIs.

## Deployment
Copy `wrangler.example.toml` to an untracked local configuration. Configure
the actual database, allowed origin and provider-account selectors privately;
never embed a real selector in source. Apply migrations in order only to the
intended database; for an existing deployment apply verified new migrations
only, not historical migrations. Preserve existing owner, webhook and push
credentials, and bind all required scoped provider secrets through the host.
Direct Cloudflare metadata reads are optional and must be constrained to
the configured account. Check authenticated API and provider health before
claiming a source is available. See [sync and access documentation](../docs/console-sync.md).

Drive accounts are automatically onboarded by the authorized reconciliation
coordinator. It runs `scripts/drive_onboarding.py` within the Composio
workbench with a fresh private active account roster and verified D1 selectors.
Key replacement is owner-confirmed for an explicit profile. The coordinator
runs `scripts/drive_rotation.py` inside the same workbench to process pending
requests: it verifies ownership and exact file identity, replaces the original
private key file, updates the one-way verifier only after file integrity
verification, and revokes prior sessions. Intermediate recovery journals store
only hashes, never raw keys. Do not retrieve or display key material.

The console does not auto-publish or grant approval. Planning panels export
local proposals for owner review or use by the repository's validators.
Provider-dependent operations require already configured authorized sources.
The free-tier reference and observed quota counters are not a billing plan
verification. Unapproved costs must not be incurred.

The private provider registry uses a workspace metadata record named
`provider_registry`, schema 1, with an observation timestamp and an allowlisted
list of toolkit connection statuses and private-account counts. It is
projected and validated only through owner reliability routes. Never store
emails, selectors, OAuth tokens, or provider data in that record. A connected
toolkit is not proof of live API health, remaining quota or provider cost.

Project email templates and account-safe delivery journal are documented in
[Email notifications](../docs/email-notifications.md). The coordinator may send
only event kinds and recipients explicitly authorized by the owner, from the
verified configured Gmail account. No separate provider charge or automatic
connection is authorized.
