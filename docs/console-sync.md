# Companion console synchronization

## Owner controls
- **Sync now** requests fresh source reads through the authenticated backend.
- **Sync provider** on the infrastructure tab requests a fresh Cloudflare read.
- The Live and infrastructure views expose individual source status: setup needed, queued, processing, done, or failed. A completed read is different from merely refreshing the browser.
- The GitHub repository remains the authoritative workflow state. Sync cannot claim a step, change approval, reassign a role, render or publish.

## Schedule and data sources
| Source | Path |
| --- | --- |
| GitHub run state and artifact metadata | Verified push webhook for immediate updates; independent half-hour reconciliation and manual refresh use an exact main commit. |
| Google Drive connections and files | Owner-scoped provider connector; half-hour or manual job. Verify each account identity and restrict reads to current workflow files. |
| Infrastructure usage | Direct scoped metadata-only API credential (independent of Composio), or verified read-only connector fallback. Analytics, Worker/D1 metadata, deployments and cron schedules. Half-hour or manual job. |
| YouTube analytics and owner-approved workflow write requests | Existing private coordinator automation; not part of the native read-only sync. |

Jobs are queued durably and processed serially by the cloud backend. Signed GitHub changes and deletions reconcile the exact current immutable head; complete observations carry the authoritative commit and observation time. Failed or stale reads cannot resurrect deleted runs or turn them into false empty snapshots. Active and historical generation events are distinguished. Retryable errors honor bounded backoff and terminal jobs remain in a private dead-letter review with safe results. The final transient attempt retains a source-wide cooldown (at least 30 minutes and no earlier than the provider's valid Retry-After/reset horizon). Scheduled, manual and signed-webhook reads of the same provider cannot bypass that horizon; delayed jobs do not consume an attempt, and other providers plus exact-commit coordinator snapshots continue. The owner-only Reliability view distinguishes the latest verified source observation from the last independent native success and displays the cooldown deadline. A provider that cannot be reached does not imply an empty source. Allow a few minutes when multiple source jobs are queued. Native private-provider jobs require independent server-side credential configuration. A direct infrastructure credential has been verified in production; scheduled native verification and freshness are required before skipping duplicate connector reads; fallback resumes on failure. Until credentials and successful scheduled reads are verified, retain the existing private coordinator as a fallback. The authenticated backup Site remains a separate private integration.

Native GitHub verification uses exact commit and non-recursive Git trees (see [GitHub Git Trees API](https://docs.github.com/en/rest/git/trees)) rather than treating a directory listing as complete by default. Truncated or mismatched trees, duplicate entries, symlinks and submodules in the runs tree cannot imply a deletion. Once a native or verified webhook read has established the exact runs-tree object and complete run projection, an unchanged main SHA can reuse that immutable projection after a fresh branch read. The cached run/revision set and SHA-256 projection digest must match; missing or mismatched evidence forces full verification. An exact same-head coordinator may retain native evidence but cannot create it or carry it across a changed commit. The native path uses one provider read on a cache hit, at most four metadata reads plus two files per run on a miss (within the existing budget). This leaves the separate coordinator roster, QA, owner requests, Drive folder lifecycle, backup, and notification checks intact. A failed provider read retains prior verified state; the coordinator fallback remains active. The same bounded response parser and retry classification applies to immutable state and artifact reads, including the longest valid provider retry horizon when paired file reads both fail. An explicitly exhausted or retry-directed GitHub 403 is treated as throttling; ordinary permission denials remain terminal. No provider access is broadened.

## Owner setup (private backend only)
For Google Drive, in Composio Platform, choose a dedicated project that owns the restricted connections, then Settings → API Keys → Create API Key. Use a scoped key: **Connected accounts = Read only** and **Tool execution (Legacy) = Write only**; leave other areas at No access. The latter is the provider's permission name for executing predefined tools, including read-only calls. The Worker only invokes its fixed read-only allowlist. Find the exact owner user ID in the project's Users page. See the [official scoped key guide](https://docs.composio.dev/reference/authenticating-to-composio/project-api-key-permissions). Configure the private Worker secret bindings named `COMPOSIO_API_KEY` and `COMPOSIO_USER_ID` in its Variables and Secrets settings. A project key can grant access beyond these read-only operations, so keep it secret and do not use an organization-wide key. Never place actual values, account IDs, private file links, provider payloads, or measured private analytics in public documentation, source, browser storage or chat. The public static interface contains no credentials or private data. Use metadata-only Google Drive authorization. Reconnect only with owner consent and verify account identity before migration; preserve existing profiles and connections. Never change billing solely to fix sync.

For infrastructure metrics, the backend supports a dedicated `CLOUDFLARE_READ_TOKEN` Worker secret with four account-scoped permissions: Account Analytics Read, Workers Metadata Read-Only, D1 Metadata Read, and Workers CI Read. The metadata permissions cannot read Worker source or D1 row contents and do not allow writes. Use the direct provider's fixed read-only API paths, not a global API key. See [Cloudflare permissions](https://developers.cloudflare.com/fundamentals/api/reference/permissions/). The existing connector remains a fallback until the scheduled provider checks are verified. Never add actual account IDs, secrets or private analytics to this public repository.

## Failure and recovery
- A provider error must retain the last verified snapshot with its original timestamp; it must not turn a failed read into zero usage or an empty inventory.
- A verified account disconnect removes its cached access; a temporary file-read failure retains the last successful account inventory.
- A stale or failed job is visible in the console; try again on the next scheduled check or use the manual sync control. Do not reset workflow steps as a sync workaround.
- Reliability refreshes stored telemetry only on the visible, online owner tab: normally every five minutes, every two minutes when eligible jobs or rotations are active or a read failed. Backed-off jobs do not trigger fast polling. The view distinguishes last successful read from failed attempt and independent rotation status. Stale or failed rotation status blocks key replacement controls until refreshed; the backend still requires exact owner confirmation. Private cached views and in-flight responses are discarded on lock/access change.
- If the new backend version regresses, roll back to the previous tested version and frontend. Preserve the existing database, owner access key and webhook/notification secrets.
- Confirm the key gate rejects unauthenticated API access, the manual request reaches a completed queue record, the scheduled source check completes, GitHub revision is accurate, and account inventories remain isolated before disabling fallback work.

The private backend maintenance README contains the implementation, tests and deployment checklist. Actual account identifiers, connection secrets, private service URLs and metrics remain private.

## Drive account key sign-in and managed folders

The lock screen offers **Authenticate with Drive**. Enter a connected Google Drive email, then its own randomly generated key from `subhajit-workflow/key.txt` in that account's private My Drive. The email step does not reveal which addresses are connected; the key is accepted only for an active matching Drive account. Drive-key sessions can read the shared workflow and their own Drive profile only. The owner key still controls global settings, metrics, other profiles and approval or sync actions. The backend stores a proof hash, not the raw key; the private key file must not be shared, copied into chat, or committed to this repository. Owner and Drive session issuance checks the exact current key in the database at insertion time, and Drive inventory reads revalidate the live session, active email and registered key generation together with the inventory. A concurrent key replacement, revocation, or connection reassociation cannot authorize a new stale session or expose the reassociated inventory.

Each newly generated workflow artifact belongs in the account's `subhajit-workflow/<run-id>/` folder. The coordinator discovers or creates managed run folders for verified active runs and trashes each exact mapped folder after the owner's run deletion is confirmed on GitHub. It does not permanently delete files, remove the root/key, or touch legacy folders. Media links remain individually shareable under existing workflow rules; the key/root remain private.

## Onboarding, key replacement and owner plans

New verified private accounts connected through Composio are automatically registered on the regular sync: locate or create the owner-only root, create exactly one random private key, register only its one-way verifier, and create current run subfolders. An interrupted upload can be reconciled through integrity metadata; ambiguous or shared folders are left untouched. Existing registrations are not regenerated. An explicit owner-only key replacement request verifies and overwrites the existing account-owned key file, then updates its verifier and revokes prior sessions after verification. The key never appears in chat, API output or logs. No other Drive action is implied.

The console shows genuine source freshness, queue/dead-letter history, measured quota references, account/session controls, agent lanes and run evidence. Owner-only plan Save/Load is private and revision-checked, not a workflow mutation or approval. Local proposals can be exported for [toolkit](studio-tools.md) and [blueprint](release-41.md) validation. A failed provider remains unavailable and retained snapshots are labelled stale; no unapproved spend or automatic upload.

The owner-only **Verified Composio connections** panel displays a bounded
metadata snapshot for the workflow's core and optional provider toolkits.
It reports privately authorized connection counts, not account identities,
available runtime credits, consumer chat access, or a provider health check.
Absent/ambiguous metadata is unknown; stale observations retain their last
status with a warning. The coordinator refreshes this infrequently (at most
once per six hours unless the owner requests a fresh check or reports a
new connection), with no provider-data calls or automatic connection setup.

For owner-authorized branded account and important production email notices,
see [Email notifications](email-notifications.md). Email complements existing
push/owner-chat notifications; it does not permit approval or publishing.
