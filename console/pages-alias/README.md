# Canonical Console and historical Pages fixtures

The sole canonical authenticated console is https://console.pidailey.workers.dev/.
The existing Worker is renamed in place to `console`; preserve its immutable
Worker identity, D1 database, configured provider/webhook/VAPID secrets and
cron. Do not create a replacement database or copy credentials. Verify the
actual deployed Worker name, route, bindings, version and cron before
retiring the previous Pages projects.

The direct UI uses the existing secure host-only HttpOnly cookie with
SameSite Strict and a 30-day expiry. All private APIs require existing
authorization and same-origin access. The GitHub root can only retire its
own stored legacy bearer via CORS POST `/auth/lock`; it cannot authenticate
or read dashboard data from the new Console. Sessions at other browser
origins cannot migrate automatically; a device may need a fresh sign-in.
Install or subscribe to push on the canonical hostname (preserve the VAPID
key, and do not infer handset delivery).

The old Pages adapter (`_worker.js`, `index.html`, `test.mjs`) is retained
only as a historical regression/recovery fixture. Do not recreate or deploy
either retired Pages project. Keep `DIRECT_CONSOLE_BROWSER_HOST` unset in
the direct canonical deployment. The canonical hostname never redirects
to another Console; `/unlock` remains the direct recovery entry. The
separate private ChatGPT Site/service and its credential are not this Worker.

Public Resource and API Monitor shortcuts are separate redirect-only Workers
which send only recognized fixed navigation selectors to the same canonical
Console, not additional authenticated dashboards.

## GitHub entry and ongoing releases

Deploy only `redirect/index.html` and `redirect/key.js` to the root website when the redirect changes. The tiny fixed redirect preserves only the recognized Pidailey, Resource Monitor and API Monitor selectors; the legacy public module link opens the existing birthday path. It clears only the previous Console browser session slot and best-effort locks the exact old stored bearer sessions against the existing upstream endpoint with a 1.2-second deadline. It never transfers credentials, arbitrary query values, or fragments. The prior GitHub hostname is no longer trusted by the backend; old browser storage at that hostname cannot be remotely removed, and a previously copied bearer may remain valid until expiry or explicit revocation. Do not transfer or read old keys. No unrelated browser data is touched and the new host's cookie remains separate. The manual fallback link points at the new hostname. After the GitHub account rename, the old hostname is no longer controlled, so obsolete generated dashboard/PWA assets were removed from the new root. Only the redirect and favicon are served there; historical assets remain in Git history. Install or subscribe on the primary Console hostname for PWA features. Do not republish the generated old authenticated static frontend to the GitHub root.

Keep `scripts/build-pages.mjs` and existing frontend tests for legacy compatibility/regression testing only. Normal releases deploy the existing canonical Worker; verify its direct UI, owner-only API and legacy redirect after releases. Do not overwrite the root redirect with generated full-interface HTML.
