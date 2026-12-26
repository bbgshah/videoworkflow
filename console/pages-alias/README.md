# Console Pages alias

The requested public entry is https://console.subhajits.pages.dev/ (Cloudflare Pages project `subhajits`, preview branch `console`). Keep the existing direct Worker and GitHub Pages deployment independent until the owner approves a redirect after checking real sign-in.

`_worker.js` is a narrow advanced-mode Pages Function. Only the exact alias is allowed; the random preview host and other hosts are denied. Use the preview environment's `CONSOLE` service binding to the existing Console Worker, with fail-closed routing. The project does not store key material, copy a database, or run its own sync. Never expose service, webhook, setup, or internal routes. Changes to browser API routes require updating the allowlist and tests. The placeholder index is unprivileged. Do not deploy testing files or README as served assets.

The upstream authenticates via secure host-only HttpOnly cookies. The alias accepts same-origin POST only; it translates the existing SameSite Strict cookies to Lax so a future top-level redirect can preserve the session. The direct Worker session currently expires after 30 days; no bearer storage or cross-origin transfer is added. Users must sign in independently on the new hostname. Real owner and Drive sign-in is not exercised in automated public smoke tests.

Run `node test.mjs` using Node 22+. The offline tests use a synthetic upstream, including untrusted origins, unrelated routes, other preview hosts and session-cookie attributes. Public smoke checks should confirm root and key.js are 200, anonymous dashboard is 401, internal routes 404, foreign-origin POST 403, and random preview host 404; never send real credentials from deployment tests.

Deployment: direct upload a harmless index plus the advanced-mode Worker to branch `console` and ensure Cloudflare reports the exact branch alias and successful deployment. The existing upstream Worker remains the only implementation to update for regular UI/backend changes. The Pages adapter only needs redeployment when its routing or security behavior changes. No paid plan or additional credential is required.
