# Resource Monitor public shortcut

`https://resource.pidailey.workers.dev/` is a redirect-only standalone Worker, not
a second application or Pages preview alias. Its exact hostname requires the
Cloudflare account's `workers.dev` subdomain to be `pidailey`; changing the account
subdomain is a separate operator action, never part of deploying this script.

The only accepted origin is `https://resource.pidailey.workers.dev`. GET/HEAD
on `/` or `/index.html` redirects to the existing canonical monitor:
`https://console.pidailey.workers.dev/?app=pidailey&view=cloudflare`. The HTTP Location
contains an explicit empty fragment (`#`) to suppress inherited fragments under
RFC 9110 §10.2.2 and §17.11. No incoming query values or credentials are read or
transferred; the redirect declares no-referrer and no-store. All other origins
(including version preview URLs), paths and methods fail closed (404 or 405).
The script serves no private data, never forwards upstream requests, and does
not touch browser storage. It adds no service binding, key, login or database.
Authentication and monitoring remain on the primary direct Console Worker;
users will see that canonical hostname after navigation.

## Test and deployment

Run `node test.mjs` (Node 22+). Only `index.js`, the JavaScript module, is
deployable; never publish the test/README as assets. Confirm account identity,
exact assigned `workers.dev` subdomain `pidailey`, and name availability
before direct upload. Use a new Worker named exactly `resource`, not the
existing Console Worker. No environment settings, secrets, bindings, cron
triggers, custom routes or plan changes are needed. Use the existing authorized
Workers connector or deployment mechanism. On initial upload, explicitly
enable this script's `workers.dev` endpoint and disable version previews.
Verify the deployed script has no service bindings, secrets or other resources
and that the primary Console Worker deployment is unchanged by the shortcut
deployment itself.

Inspect responses without following redirects or sending real credentials:
GET and HEAD on both entry paths must be 302 with a fixed Location ending in
an explicitly empty fragment, including when a query is supplied. Check
no-referrer/no-store. Primary anonymous dashboard remains 401. Alias
API/auth/other paths return 404, and POST to an entry path returns 405. Open a
browser with synthetic query and fragment values and confirm neither arrives
on the primary URL. The endpoint is public; only the existing primary monitor
is authenticated. The previous Pages addresses are not used by this shortcut.
Require actual new-host authentication and monitor verification before retiring them.
No claims about hostname availability or deployment should be made before verification.

[RFC 9110 §10.2.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.2) and
[§17.11](https://www.rfc-editor.org/rfc/rfc9110.html#section-17.11).
