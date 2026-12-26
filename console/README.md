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
- Authenticated Console browser behavior: `worker/studio-client.js`; layout and style: `worker/studio-page.js` and `worker/studio-style.js`; static brand assets: `worker/studio-assets.js` (do not read huge asset literals for ordinary UI tasks). Use `worker/studio.js` only for its server routes, workspace data projection and push/MCP logic, with relevant `scripts/test-app.mjs` / `scripts/test-ui.mjs`. For Modules navigation or external launch, also inspect `scripts/build-pages.mjs` and the launch section in [sync/access docs](../docs/console-sync.md). The owner chose the direct birthday link. The new Console hostname is distinct from the birthday origin; historical GitHub browser credentials may remain on devices at the old, no-longer-controlled hostname. Preserve the fixed link, no opener/referrer or credential parameters. See the linked docs.
- Account provisioning or rotation: `scripts/drive_onboarding.py` or `scripts/drive_rotation.py`, matching Python tests, and [sync/access docs](../docs/console-sync.md). The canonical managed filename is `auth.subhajitkey`; .txt remains rejected.
- Native sync, reliability or mail: `worker/native-sync.js`, relevant `scripts/test-native-sync.mjs` / `scripts/test-reliability.mjs`, or `scripts/project_mail*.py` and its tests. Use [email docs](../docs/email-notifications.md) only for mail changes.
- Read run data only if required to reproduce the specific console issue; never claim or alter a production step during maintenance.

## Local verification
Use Node 22.15+ (Node 24 recommended) and Python 3.12+:
```sh
npm test
python -m unittest discover -s scripts -p 'test_*.py'
```
The test suite uses synthetic SQLite and provider fixtures, not real accounts.
`npm test` already generates the static regression assets in `pages/`;
run `node --import ./scripts/test-workers-runtime.mjs scripts/build-pages.mjs` separately only to regenerate those fixtures.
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

## Owner style library

Video review embeds the shared [style editor](worker/style-library.js). Private save and load use the current profile’s revision-checked planner draft, including review notes. The library is available even without a run. Save a version before changing tabs. The hosted preview catalog comes from the repository at build time. Load a [fresh catalog](../codevideo/presets/README.md#style-library) for new studies or a private report for measured comparisons. Exports carry only controls. The run controller validates them against live files. Preparing a reference request contacts no provider and starts no run.

## Deployment

Worker module uploads must include the complete `worker/*.js` dependency graph and the exact repository style catalog at `codevideo/presets/index.json`. The four split `studio-*.js` modules are server-side static imports; their contents are emitted through the existing authenticated/public routes without additional browser fetches. For direct module upload, run `node scripts/package-worker.mjs <new-output-directory>` from this directory. It generates a flat upload package with a single ES module derived from the exact catalog, rewrites only that import in the upload copy, and prints the module list. Upload all listed modules as `application/javascript+module` with `main_module: index.js`. The script never deploys or rewrites source.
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

## Technical access policy

On the canonical cookie-authenticated Worker only, the actual owner always
has Full technical access. Existing registered Drive roles now govern
technical administration, without granting the master owner credential,
owner session revocation, recovery/checkpoint export, workflow approvals,
global GitHub/Drive workflow sync or access to another profile's workflow
files or private inventory.

- **Full** (`full`): read Resource Monitor, API Monitor and safe technical
  Users/session status. Request a Cloudflare-only metadata refresh/retry
  subject to the existing cooldown, deduplication and quota guard. Explicitly
  manage a selected verified Drive account's technical role, key rotation,
  revoke/generate lifecycle and sessions (never bulk or owner-session revoke).
- **Read-only** (`read_only`): the same technical saved views, including
  Cloudflare status, but no technical mutation or provider refresh.
- **None** (`none`): own workflow view only; no technical read or write.
  Missing grants, including newly registered accounts, default to None.

| Canonical route | Full Drive | Read-only Drive | Actual owner |
| --- | --- | --- | --- |
| GET /api/cloudflare-stats, /api/native-sync | Yes, Cloudflare-only status | Yes, Cloudflare-only status | Yes |
| POST /api/native-sync, /api/reliability/retry | Cloudflare only | No | Yes |
| GET /api/monitor-permissions, /api/drive-key/rotations, /api/drive-key/lifecycle | Yes | Yes | Yes |
| GET /api/reliability | Safe technical projection | Safe technical projection | Full owner status |
| POST /api/monitor-permissions, /api/drive-key/rotate, /api/drive-key/lifecycle | Exact selected account | No | Yes |
| POST /api/security/revoke | Exact selected Drive profile only | No | Yes |
| Owner key replacement, owner or bulk session revoke, checkpoint export, other-profile workflow, global GitHub/Drive sync, workflow approvals | No | No | Actual owner only |

Both the owner and technical viewers receive the same strictly projected
aggregate Cloudflare/Composio response. Provider data is measured or explicitly
unknown. The projection excludes credentials, raw provider responses,
deployment notes and raw version IDs; resource names/URLs are bounded and
sanitized. Composio observations use nonpersonal account/connection aliases.
Technical status deliberately shares global measured usage, billing and wallet
observations but not private run checkpoints, raw queue records, GitHub
observations, or other Drive inventory.

Migration `0011_monitor_permissions.sql` creates the private role table and
identity invalidation triggers without assigning grants. The existing stored
roles continue to apply; no additional grants are seeded for this release.
A Full technical actor (including the actual owner) can explicitly change a
verified registered account through the same-origin
`POST /api/monitor-permissions` with
`{profile, mode, revision, confirmed:true}`. GET returns only active technical
account selectors, bounded labels, modes and opaque revision tokens. Writes
compare-and-swap the exact current role, identity and key generation and
revalidate the authenticated actor's session and current Full role in the
same SQL operation. A changed role or registration requires reload. No raw
verifier or email is returned, and role changes send no email.
Disconnection or identity reassociation resets the grant to None; ordinary
key rotation and explicit revoke/generate for the same active identity retain
the role but invalidate old key sessions. Every technical Drive request
revalidates exact live session, key generation, unique active identity and
fresh authoritative roster (70 minutes). Self-demotion/revocation takes
effect immediately; technical controls can never modify or revoke the actual
owner root credential/session.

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

### Confirmed Drive key lifecycle

In Users, the actual owner or a Full technical actor may explicitly confirm
**Revoke Key** for one verified active Drive account. The canonical
cookie-authenticated technical API
atomically removes that exact registration and its sessions, records a durable
email-identity tombstone, and queues a private managed-key cleanup. No owner
key or unrelated account is changed. The existing Users maintenance refresh
reports saved lifecycle status; it does not contact Drive. The endpoint
`GET /api/drive-key/lifecycle` returns only account status and an opaque
revision. The Full technical actor submits a same-origin
`POST /api/drive-key/lifecycle` with exactly
`{profile,action:"revoke"|"generate",revision,confirmed:true}`.
Stale roster or revision, concurrent rotation, disconnection, lost session or
changed technical permission blocks a new request. Read-only can view status
but cannot submit either action. None cannot read status.

Migration `0012_drive_key_lifecycle.sql` is additive and does not revoke or
generate any current key. Apply the migration and install the updated
coordinator/onboarding source before enabling the owner UI (pause the
coordinator during the cutover). Under its existing exclusive sync lease,
after successful authoritative D1 roster reconciliation, fetch the exact
trusted `scripts/drive_onboarding.py` and `scripts/drive_key_lifecycle.py`
source. Load onboarding as a separate Python module named
`drive_onboarding` (for example, a ModuleType in sys.modules populated with
the verified source), then load lifecycle in a separate namespace. Call
`process_key_lifecycle(roster,invoke,cf_account,account_id,database_id)`
before ordinary onboarding and rotation, passing only the freshly verified
complete active PRIVATE Composio Google Drive roster with
`active:true,private:true` and the existing exact-account sanitized invoker.
The executor checks the current D1 roster/identity/job again before provider
writes and registration. It may use only
`GOOGLEDRIVE_TRASH_FILE` for the exact recorded owner-only
`auth.subhajitkey` file ID in the exact owner-only
`subhajit-workflow` root; never permanently delete or trash folders.
Verify metadata and permission identity before mutation, and read back
the trashed state. Never download key content or disclose key material.

The tombstone blocks automatic onboarding even after reconnect. After the
exact trash is verified, **Generate Key** explicitly queues a new unique
key in that account's verified private root. The generation journal stores
only verifier, MD5, size and generation; registration and job completion
are atomic, and old sessions remain invalid. The raw secret exists only
in memory until the private file-create request. Same still-active
identity retains its prior monitor role but cannot use it without a valid
registration/session; existing disconnection/reassociation triggers remove
the role. No access is silently granted. No mail is sent for key lifecycle
requests. Pending/error states mean the Console is still locked for that
account. Reconnection with a new private connection ID supports an explicit
retry of pending revoke; generate after verified revoke checks the same
email/root. If a generation is interrupted after journaling but before an
observable file appears, it stays pending rather than blindly create a
second file. The coordinator may verify a matching file on a later sync;
manual owner-authorized recovery is required if none can be verified.

### Device/session information

Migration `0013_session_info.sql` adds bounded metadata subordinate to existing
sessions. Successful explicit owner and Drive authentication records login time
and coarse browser/device/OS classification; later successful browser access
updates last-seen at most once per five minutes per session. Existing sessions
may have unknown login or device information until observed; no history is
invented. Approximate city/region/country, when provided by the authenticated
request's Cloudflare edge metadata, describe the network connection, not GPS.
No raw user-agent, IP, coordinates, credentials, token-derived hash or browser
fingerprint is stored or exposed. Session IDs shown are unrelated random
display aliases. Metadata collection is best-effort and cannot block a valid
login. The existing technical reliability response carries a bounded list of
active sessions, including the owner, with an exact current-session indicator;
None and unauthenticated users cannot read it. Only the actual owner may
revoke owner sessions. Metadata cascades away on session deletion and is
pruned daily at UTC midnight for expired or invalid registrations; no session
history is maintained.


## Discord notification setup (disabled by default)

The existing owner-only Discord bot identity check is unchanged. The separate
notification feature requires reviewed deployment of a **signed** Discord
Interactions endpoint, the exact public application ID and Ed25519 public key,
the updated published privacy notice, and explicit server configuration of
`DISCORD_NOTIFICATION_POLICY_READY=true` and `DISCORD_INTERACTIONS_READY=true`.
The private bot Worker retains its secret and receives only bounded generic
notification categories, not run contents, personal identities or arbitrary text.

Only the actual Console owner may check setup, generate a one-time five-minute
code, opt in to categories, enable/disable notices, queue a test or delete local
notification data. Run `/setup code:<code>` in the intended ordinary guild text
channel as a server administrator/Manage Guild member. The signed interaction
binds that exact channel and leaves notifications disabled until separately
enabled. Setup codes are shown once, stored only as hashes and cannot be reused.
Never paste a bot token into the Console or chat. No Discord command registration,
public interaction endpoint, new schedules or third-party credentials are created
by this Console code.

Notifications use existing workflow event IDs and the existing reconciliation
lease. Only future selected events are queued; no historical messages are
backfilled. A test is explicitly confirmed and queued, not sent immediately.
The local journal distinguishes accepted, pending, uncertain, failed and
cancelled delivery; accepted is provider acceptance, not read receipt. Provider
rate limits are respected, ambiguous delivery is never automatically resent,
and stale generation jobs cannot move to a new channel. The existing daily
maintenance clears expired setup code hashes and prunes local delivery records
older than 30 days in bounded batches. The owner can explicitly delete stored
setup and journal records when no delivery is in flight. Local deletion does
not delete messages already accepted by Discord. No channel history or moderation.

Run `npm test` for the Node synthetic runtime/SQLite suite. Individual Worker
entrypoint tests use `node --import ./scripts/test-workers-runtime.mjs <test>`;
the runtime hook is test-only and is never part of the deployed Worker package.
