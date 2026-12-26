# API Monitor shortcut

`https://api.pidailey.workers.dev/` is a redirect-only standalone Worker. It
does not host an API, collect usage itself, authenticate users, or proxy traffic.
After the account's Workers subdomain is independently assigned to `pidailey`,
the Worker accepts only that exact origin and GET/HEAD at `/` or `/index.html`.
It sends a fixed temporary redirect to the primary Console API Monitor,
`https://console.pidailey.workers.dev/?app=pidailey&view=api`, with an explicitly empty
fragment in Location to suppress inherited fragments. No incoming query,
credential, referrer, or private data is forwarded. Version preview URLs and
all other paths/methods fail closed (404/405). The existing Console must
implement the canonical API Monitor view before claiming the shortcut works.
The previous Pages addresses are not used by this shortcut; retire them only
after verifying the new direct Console.

Run `node test.mjs` from this directory in the complete source checkout. The
test also checks byte-for-byte policy parity with the sibling Resource Monitor
Worker except for hostname, destination selector, and unavailable label.
Each Worker stays a self-contained deployable file; no build step or shared
runtime dependency is needed.

Deploy only `index.js` as a new Worker named `api`, after verifying the exact
account, available script name and account subdomain. Enable its workers.dev
endpoint, disable version previews. No bindings, secrets, service/route/domain
changes, new login or database. Do not change the canonical Console, Resource
Monitor Worker or account subdomain as part of this upload. Verify GET/HEAD
redirects have the fixed Location ending in an empty fragment, no-referrer and
no-store; API/auth/other paths and preview hosts return 404; POST returns 405.
Anonymous canonical private endpoints must still reject access.

See the [Resource Monitor shortcut](../resource/README.md) and
[RFC 9110 §17.11](https://www.rfc-editor.org/rfc/rfc9110.html#section-17.11).
