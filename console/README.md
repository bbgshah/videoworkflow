# Pidailey Studio console source

Portable source for the authenticated Cloudflare Worker and optional static
frontend build. This directory deliberately excludes generated Pages files,
deployment identifiers, account selectors, OAuth credentials, owner keys,
private logs, provider response payloads, and real user data. Do not commit
these from a deployment environment.

## Task-local starting points
Use the current Git blob hashes and open only the files for the requested change.
- Canonical Console, legacy redirect and retired Pages fixtures: [pages-alias/README.md](pages-alias/README.md).
- Sign-in, Drive key picker, session or API access: `worker/index.js`, `scripts/test-access.mjs` and `scripts/test-ui.mjs`; `scripts/build-pages.mjs` for the static lock page.
- Authenticated Console views: `worker/studio.js` and the relevant `scripts/test-app.mjs` / `scripts/test-ui.mjs`. For Modules navigation or external launch, also inspect `scripts/build-pages.mjs` and the launch section in [sync/access docs](../docs/console-sync.md). The owner chose the direct birthday link. The new Console hostname is distinct from the birthday origin; historical GitHub browser credentials may remain on devices at the old, no-longer-controlled hostname. Preserve the fixed link, no opener/referrer or credential parameters. See the linked docs.
- Account provisioning or rotation: `scripts/drive_onboarding.py` or `scripts/drive_rotation.py`, matching Python tests, and [sync/access docs](../docs/console-sync.md). The canonical managed filename is `auth.subhajitkey`; .txt remains rejected.
- Native sync, reliability or mail: `worker/native-sync.js`, relevant `scripts/test-native-sync.mjs` / `scripts/test-reliability.mjs`, or `scripts/project_mail*.py` and its tests. Use [email docs](../docs/email-notifications.md) only for mail changes.
- Read run data only if required to reproduce the specific console issue; never claim or alter a production step during maintenance.

## Local verification
Use Node 22+ and Python 3.12+:
```sh
npm test
python -m unittest discover -s scripts -p 'test_*.py'
```
The test suite uses synthetic SQLite and provider fixtures, not real accounts.
`npm test` already generates the static regression assets in `pages/`;
run `node scripts/build-pages.mjs` separately only for a standalone build.
For a real build, set `PIDAILEY_BACKEND_ORIGIN` to the approved HTTPS backend
origin privately.
The generated full static frontend is for legacy compatibility tests only.
The primary public entry is https://console.pidailey.workers.dev/ via the existing
Worker renamed in place to `console`. Preserve its existing D1 database and
secrets; the database name is not renamed. The former Pages projects are
retired from this deployment. Do not publish the generated static interface
over the GitHub root redirect. On the canonical Worker, GitHub-origin access
is restricted to the legacy bearer lock request; the UI and APIs use the
existing secure host-only cookie and same-origin requests. See the linked
redirect README.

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

## Optional Composio dashboard observation

The existing owner-only `GET /api/cloudflare-stats` response has an additive
`composioUsage` field, either null (no valid observation) or a strict aggregate
projection from the independent `workspace` row `composio_usage`. It does not
modify `cloudflare_stats`, use the monitor as a provider polling endpoint, or
grant API/billing credentials. Only an existing authorized D1 coordinator may
store a verified dashboard read. There is no browser write route. This is an
observation of the dashboard, not live API usage telemetry; unknown amounts or
periods remain null. Platform figures have a different scope from For You.

The stored payload is JSON schema 2, at most 16,384 characters, with
`source: "dashboard_observation"`, canonical UTC ISO `observedAt` (including
seconds, optional milliseconds), and an `accounts` array of 1–20 independently
verified account observations. The root timestamp must equal the newest account
observation, not the current read time. Each account has a stable deliberately
assigned opaque ID (`account-1` through `account-20`, unique) and its own exact
`observedAt`; the ID is not a provider selector, email or connection ID. Never
invent an account or infer that a connection represents a separate billed account.
Each account includes only the verified aggregate fields `toolCallsTotal`,
`toolCallsPeriod`, `walletBalanceUsdCents`, `chargedLast30DaysUsdCents`, and
optional `platform` (verified Hobby plan, `monthlyToolCallLimit`,
`last7DaysToolCalls`). Counts and USD cent amounts must be nonnegative safe
integers up to 1 trillion; zero is valid, null is unknown. The tool-call period
is null or one of `dashboard_total_period_unspecified`,
`current_billing_period`, `lifetime`, `last_30_days`, `last_7_days` only when
supported by the observation. Do not infer a period or remaining quota. The
response always sets each account's `quotaRemaining: null` and marks account
observations older than 24 hours stale; it has no fabricated aggregate totals
or combined For You/Platform figures. The overall stale flag means at least one
account observation is stale. Invalid/duplicate account IDs, timestamps or
future observations (beyond 5 seconds clock tolerance) reject the snapshot.

Only if separately verified in the dashboard, an account may carry
`providerBreakdown`, `toolBreakdown` or `connectionBreakdown`, each a list of 1–20 distinct rows.
Provider rows use known toolkit slugs `provider`, `toolCalls` and verified
`period` (same enum or null); tool rows also include official uppercase
provider-prefixed `tool` slug, up to 80 characters. Connection rows instead
include a deliberately assigned nonpersonal `connectionAlias` from
`connection-1` through `connection-20`, unique within the provider. It is not a
connector ID or an email. Never infer per-connection usage from the connection
registry; no attribution is available without a verified breakdown. The projection accepts only
the fixed known toolkit allowlist. Do not use these fields for free-form
names, account IDs, arbitrary endpoint/command strings or provider metadata.
An absent or invalid breakdown is null, not zero or an inferred split.
No names, account identifiers, credential data, raw provider responses or
arbitrary strings should be stored or returned.

Using the existing trusted D1 connector, bind the validated JSON payload and
its exact observedAt to the following parameterized SQL; only newer
observations replace the row. No schema migration is required.

```sql
INSERT INTO workspace(id,payload,updated)
VALUES('composio_usage',?,?)
ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated=excluded.updated
WHERE julianday(excluded.updated)>julianday(workspace.updated);
```

Do not query or modify any other workspace row as part of this update. When
no authorized measurement source is available, retain the last verified
observation with its original timestamp or show unknown.


Project email templates and account-safe delivery journal are documented in
[Email notifications](../docs/email-notifications.md). The coordinator may send
only event kinds and recipients explicitly authorized by the owner, from the
verified configured Gmail account. No separate provider charge or automatic
connection is authorized.
