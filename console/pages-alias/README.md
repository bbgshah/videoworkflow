# Console Pages alias

The branded public entry is https://pidailey.pages.dev/ (Cloudflare Pages project `pidailey`, production branch `main`). The previous Console address https://console.subhajits.pages.dev/ remains independently available during migration. The renamed GitHub root https://pidailey.github.io/ is a legacy redirect; the existing Worker remains independent. The prior GitHub Pages hostname is no longer under the renamed account and cannot be guaranteed to redirect.

`_worker.js` is a narrow advanced-mode Pages Function. Only the exact alias is allowed; the random preview host and other hosts are denied. Use the production environment's `CONSOLE` service binding to the existing Console Worker, with fail-closed routing. The project does not store key material, copy a database, or run its own sync. Never expose service, webhook, setup, or internal routes. Changes to browser API routes require updating the allowlist and tests. The placeholder index is unprivileged. Do not deploy testing files or README as served assets.

The upstream authenticates via secure host-only HttpOnly cookies. The alias accepts same-origin POST only; it translates the existing SameSite Strict cookies to Lax so a future top-level redirect can preserve the session. The direct Worker session currently expires after 30 days; no bearer storage or cross-origin transfer is added. Users must sign in independently on the new hostname. Real owner and Drive sign-in is not exercised in automated public smoke tests.

Run `node test.mjs` using Node 22+. The offline tests use a synthetic upstream, including untrusted origins, unrelated routes, other preview hosts and session-cookie attributes. Public smoke checks should confirm root and key.js are 200, anonymous dashboard is 401, internal routes 404, foreign-origin POST 403, and random preview host 404; never send real credentials from deployment tests.

Deployment: direct upload a harmless index plus the advanced-mode Worker to branch `main` and ensure Cloudflare reports the exact production hostname and successful deployment. The existing upstream Worker remains the only implementation to update for regular UI/backend changes. The Pages adapter only needs redeployment when its routing or security behavior changes. No paid plan or additional credential is required.

## Single direct browser entry

Set the optional Worker variable `DIRECT_CONSOLE_BROWSER_HOST` privately to the
exact existing direct workers.dev hostname (hostname only, no scheme or path).
On that host only, GET/HEAD of `/`, `/index.html`, `/unlock` and `/stats`
redirect to the primary Pages Console. The fixed 302 is non-cacheable;
only the recognized Pidailey workflow and metrics selectors survive. It
forwards no other query, fragment or credential. The Pages service binding
uses its original host URL and is unaffected, including the previous alias.
No new credential, service, database or public API endpoint is created.

The upstream Worker still serves authenticated API requests, signed webhook,
scheduled reconciliation, and existing assets. Do not disable workers.dev
or the service binding. Existing direct-host and Pages sessions remain
independent. Direct-host browser sessions do not transfer to Pages.
If emergency initial owner-key setup or an upstream UI rollback is needed,
unset the optional variable to restore the existing direct lock entry (do not
change the key/session database or generate a new owner key to do so).
After recovery, re-enable the variable and verify the primary Pages entry.

## GitHub entry and ongoing releases

Deploy only `redirect/index.html` and `redirect/key.js` to the root website when the redirect changes. The tiny fixed redirect preserves only the recognized Pidailey and metrics selectors; the legacy public module link opens the existing birthday path. It clears only the previous Console browser session slot and best-effort locks the exact old stored bearer sessions against the existing upstream endpoint with a 1.2-second deadline. It never transfers credentials, arbitrary query values, or fragments. The prior GitHub hostname is no longer trusted by the backend; old browser storage at that hostname cannot be remotely removed, and a previously copied bearer may remain valid until expiry or explicit revocation. Do not transfer or read old keys. No unrelated browser data is touched and the new host's cookie remains separate. The manual fallback link points at the new hostname. After the GitHub account rename, the old hostname is no longer controlled, so obsolete generated dashboard/PWA assets were removed from the new root. Only the redirect and favicon are served there; historical assets remain in Git history. Install or subscribe on the primary Console hostname for PWA features. Do not republish the generated old authenticated static frontend to the GitHub root.

Keep `scripts/build-pages.mjs` and existing frontend tests for legacy compatibility/regression testing only. Normal releases deploy the existing upstream Worker, and the alias automatically uses it; verify the alias and legacy redirect after releases. Do not overwrite the root redirect with generated full-interface HTML.
