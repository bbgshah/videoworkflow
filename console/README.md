# Pidailey Studio console source

Portable source for the authenticated Cloudflare Worker and historical static
frontend regression fixture. This directory deliberately excludes generated Pages files,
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
run `node scripts/build-pages.mjs` separately only to regenerate those fixtures.
The generator uses the non-routable `https://studio.example.invalid` origin
and refuses a different `PIDAILEY_BACKEND_ORIGIN` before writing any assets.
The generated full static frontend is for legacy compatibility tests only,
not a production deployment or a recovery entrypoint.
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

## Monitor access policy

On the canonical Worker only, the owner manages per-registered-Drive-identity
access to the shared Resource Monitor and API Monitor. This does not grant
owner access elsewhere, workflow approvals, other Drive inventories, key
rotation, reliability, security or account administration.

- **Full** (`full`): read both monitors and request only a Cloudflare metadata
  provider refresh, under existing deduplication, cooldown and quota guard.
  Native status reads return only safe Cloudflare status, not other sources.
- **Read-only** (`read_only`): read both monitors and refresh the saved
  observations; no provider sync request or native-source status access.
- **None** (`none`): no monitor access. Missing grants default to None,
  including newly registered accounts.

Both the owner and monitor-enabled viewers receive the same strictly projected
aggregate Cloudflare/Composio response. Provider data is measured or explicitly
unknown. The projection excludes credential and identity fields, raw provider
responses, deployment notes and raw version IDs; resource names/URLs are bounded
and sanitized. Composio observations use only nonpersonal account/connection
aliases. Monitor visibility deliberately shares these global usage, billing and
wallet observations; monitor roles do not change ordinary profile isolation.

Migration `0011_monitor_permissions.sql` creates a private role table and
identity invalidation triggers without assigning any grants. The owner can
explicitly assign current verified accounts through canonical same-origin
`GET /api/monitor-permissions` and confirmed
`POST /api/monitor-permissions` with
`{profile, mode, revision, confirmed:true}`. The list returns active registered
profiles, their modes and opaque revision tokens; updates compare the exact
current role/identity/key registration and revalidate the owner session, active
registration and authoritative roster in the write. No raw verifier or email
is returned by this endpoint. A changed role or registration requires reloading.
Role updates do not send email. Revocation/disconnection or identity
reassociation resets the grant to None; an ordinary key rotation for the same
still-active identity retains the role, but invalidates old key sessions.
Every viewer request revalidates the exact live session, key generation,
active identity and fresh roster (70 minutes). The private provider queue also
checks Full permission at insertion, so a concurrently revoked role cannot
mint a new job.

For an explicitly authorized initial deployment, an existing trusted D1
operator may seed only individually verified active registered identities.
No auto-grant or hardcoded identity is included in the migration. Bind the
observation timestamp, exact profile ID, normalized email, verified current
key-generation timestamp, and the same fresh-roster lower/upper time bounds:

```sql
INSERT INTO monitor_permissions(profile,email,mode,updated)
SELECT p.id,k.email,'full',?
FROM drive_profiles p
JOIN drive_access_keys k ON k.profile=p.id AND k.email=lower(p.email)
WHERE p.active=1 AND p.id=? AND k.email=? AND k.created=?
 AND EXISTS(SELECT 1 FROM workspace WHERE id='drive_roster'
   AND julianday(updated) BETWEEN julianday(?) AND julianday(?))
ON CONFLICT(profile) DO NOTHING;
```

Verify each intended grant and no other account. Do not overwrite later owner
role choices or infer grants from a connection list. No provider key, webhook
permission, or public CORS grant is created.

## Optional Composio dashboard observation

The existing authenticated, monitor-authorized `GET /api/cloudflare-stats` response has an additive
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
