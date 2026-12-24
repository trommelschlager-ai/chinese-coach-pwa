// Preview-only gate. No default password and no production data bindings.
const realm = 'Panda Grammar Preview';
const encoder = new TextEncoder();
const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' };
function denied(status, message) {
  return new Response(message, { status, headers: {
    ...headers, 'Content-Type': 'text/plain; charset=utf-8',
    ...(status === 401 ? { 'WWW-Authenticate': 'Basic realm="' + realm + '", charset="UTF-8"' } : {})
  } });
}
async function equals(a, b) {
  const left = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(a)));
  const right = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(b)));
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}
export default {
  async fetch(request, env) {
    const password = env.PANDA_GRAMMAR_PREVIEW_PASSWORD;
    if (typeof password !== 'string' || password.length < 24 || !env.ASSETS)
      return denied(503, 'Private preview is not configured.');
    const auth = request.headers.get('Authorization') || '';
    if (!auth.startsWith('Basic ') || auth.length > 4096)
      return denied(401, 'Private preview.');
    let credential;
    try { credential = new TextDecoder('utf-8', {fatal:true}).decode(Uint8Array.from(atob(auth.slice(6)), c => c.charCodeAt(0))); }
    catch { return denied(401, 'Private preview.'); }
    if (!(await equals(credential, 'owner:' + password)))
      return denied(401, 'Private preview.');
    if (!['GET','HEAD'].includes(request.method)) return denied(405, 'Method not allowed.');
    const url = new URL(request.url);
    if (url.pathname === '/') {
      url.pathname = '/panda-grammar-lessons.html';
    }
    const outgoing = new Request(url, { method: request.method, headers: request.headers });
    outgoing.headers.delete('Authorization');
    const response = await env.ASSETS.fetch(outgoing);
    const responseHeaders = new Headers(response.headers);
    for (const [name, value] of Object.entries(headers)) responseHeaders.set(name, value);
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers: responseHeaders });
  }
};
