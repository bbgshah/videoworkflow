# Canonical Console and historical Pages fixtures

The sole canonical authenticated console is https://console.pidailey.workers.dev/.
The existing Worker is renamed in place to `console`; preserve its immutable
Worker identity, D1 database, configured provider/webhook/VAPID secrets and
cron. Do not create a replacement database or copy credentials. Verify the
actual deployed Worker name, route, bindings, version and cron before
retiring the previous Pages projects.

The direct UI uses the existing secure host-only HttpOnly cookie with
SameSite Strict and a 30-day expiry. All private APIs require existing
authorization and same-origin access. The canonical Worker retains the
narrow historical GitHub-origin CORS POST `/auth/lock` compatibility route
for retiring old stored bearers. The current restored GitHub root does not
call it, handle credentials, or read dashboard data. Sessions at other browser
origins cannot migrate automatically; a device may need a fresh sign-in.
Install or subscribe to push on the canonical hostname (preserve the VAPID
key, and do not infer handset delivery).

The old Pages adapter (`_worker.js`, `index.html`, `test.mjs`) is retained
only as a historical regression/recovery fixture. Do not recreate or deploy
either retired Pages project. Keep `DIRECT_CONSOLE_BROWSER_HOST` unset in
the direct canonical deployment. The canonical hostname never redirects
to another Console; `/unlock` remains the direct recovery entry. The
historical separate private ChatGPT Site/service and its credential are not
this Worker; do not rely on a second deployment or ongoing mirror.

Public Resource and API Monitor shortcuts are separate redirect-only Workers
which send only recognized fixed navigation selectors to the same canonical
Console, not additional authenticated dashboards.

## GitHub entry and ongoing releases

The restored public root https://pidailey.github.io/ is the separate
`pidailey/pidailey.github.io` repository, with GitHub Pages serving the
single static `index.html` from main/root. Verified on 2026-12-26: it has a
zero-delay fixed redirect and fallback link to the canonical Console, no
script, no referrer, no credential or browser-storage access, and no
copied authenticated frontend. It does not read incoming query selectors or
fragments, clear local sessions, or revoke old bearers. Use the canonical
Modules launcher or the existing direct https://pidailey.github.io/birthday/
link for the separate game. Do not redeploy the old selector/key scripts to
the restored root.

`redirect/index.html` and `redirect/key.js` remain historical compatibility
and rollback test fixtures for the previous selector-based, local
bearer-lock redirect, not current deployment inputs. The old GitHub browser
storage is not remotely erased by the current root; prior copied bearer
sessions may remain valid until expiry or explicit revocation. Do not
transfer or read old keys. The canonical host cookie remains separate.
Install or subscribe on the primary Console hostname for PWA features.
Do not republish the generated old authenticated static frontend to GitHub.

Keep `scripts/build-pages.mjs` and existing frontend tests for legacy compatibility/regression testing only. Normal releases deploy the existing canonical Worker; verify its direct UI, owner-only API and legacy redirect after releases. Do not overwrite the root redirect with generated full-interface HTML.
