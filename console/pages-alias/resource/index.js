// Redirect-only standalone public Worker. No bindings, upstream fetch, sessions or APIs.
const HOST = 'https://resource.pidailey.workers.dev';
// An explicitly EMPTY fragment prevents user agents inheriting an incoming
// fragment (RFC 9110 §10.2.2, §17.11). Only these fixed query values are sent.
const TARGET = 'https://console.pidailey.workers.dev/?app=pidailey&view=cloudflare#';
const headers = {
  'cache-control': 'no-store',
  'content-type': 'text/plain; charset=UTF-8',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'x-robots-tag': 'noindex, nofollow',
  'content-security-policy': "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"
};
function deny(request, status = 404) {
  return new Response(request.method === 'HEAD' ? null : 'Resource Monitor unavailable', {
    status,
    headers: { ...headers, ...(status === 405 ? { allow: 'GET, HEAD' } : {}) }
  });
}
export default {
  fetch(request) {
    const url = new URL(request.url);
    if (url.origin !== HOST || !['/', '/index.html'].includes(url.pathname)) return deny(request);
    if (request.method !== 'GET' && request.method !== 'HEAD') return deny(request, 405);
    return new Response(null, { status: 302, headers: { ...headers, location: TARGET } });
  }
};
