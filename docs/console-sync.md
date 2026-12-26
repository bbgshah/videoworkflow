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
| Infrastructure usage | Read-only provider analytics, Worker/D1 inventory, deployments and cron schedules. Half-hour or manual job. |
| YouTube analytics and owner-approved workflow write requests | Existing private coordinator automation; not part of the native read-only sync. |

Jobs are queued durably and processed serially by the cloud backend. Allow a few minutes when multiple source jobs are queued. Native private-provider jobs require independent server-side credential configuration. Until credentials and successful scheduled reads are verified, retain the existing private coordinator as a fallback. The authenticated backup Site remains a separate private integration.

## Owner setup (private backend only)
In Composio Platform, choose the project that owns the existing connections, then Settings → API Keys → Create API Key. Use a scoped key: **Connected accounts = Read only** and **Tool execution (Legacy) = Write only**; leave other areas at No access. The latter is the provider's permission name for executing predefined tools, including read-only calls. The Worker only invokes its fixed read-only allowlist. Find the exact owner user ID in the project's Users page. See the [official scoped key guide](https://docs.composio.dev/reference/authenticating-to-composio/project-api-key-permissions). Configure the private Worker secret bindings named `COMPOSIO_API_KEY` and `COMPOSIO_USER_ID` in its Variables and Secrets settings. A project key can grant access beyond these read-only operations, so keep it secret and do not use an organization-wide key. Never place actual values, account IDs, private file links, provider payloads, or measured private analytics in public documentation, source, browser storage or chat. The public static interface contains no credentials or private data. Never reconnect accounts, grant new access, or change billing solely to fix sync.

## Failure and recovery
- A provider error must retain the last verified snapshot with its original timestamp; it must not turn a failed read into zero usage or an empty inventory.
- A verified account disconnect removes its cached access; a temporary file-read failure retains the last successful account inventory.
- A stale or failed job is visible in the console; try again on the next scheduled check or use the manual sync control. Do not reset workflow steps as a sync workaround.
- If the new backend version regresses, roll back to the previous tested version and frontend. Preserve the existing database, owner access key and webhook/notification secrets.
- Confirm the key gate rejects unauthenticated API access, the manual request reaches a completed queue record, the scheduled source check completes, GitHub revision is accurate, and account inventories remain isolated before disabling fallback work.

The private backend maintenance README contains the implementation, tests and deployment checklist. Actual account identifiers, connection secrets, private service URLs and metrics remain private.
