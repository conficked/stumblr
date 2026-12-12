// The Render router intermittently answers 502/503/504 for up to about five minutes.
// Auto-publication and collection endpoints replay idempotently, so these
// responses and network errors are retried. 400/401/403/404/422 are returned as-is.
// Pass `init` as an async function to remint a short-lived OIDC token per attempt.
const RETRYABLE = new Set([502, 503, 504]);
const NULL_BODY_STATUSES = new Set([101, 204, 205, 304]);
const DEFAULT_DELAYS_MS = [3_000, 5_000, 10_000, 20_000, 30_000, 60_000, 60_000, 60_000, 60_000];

async function retryFetch(url, init = {}, { timeoutMs = 30_000, delaysMs = DEFAULT_DELAYS_MS, log = console.log } = {}) {
  for (let attempt = 0; ; attempt++) {
    let failure;
    let method = typeof init === "function" ? "GET" : (init.method ?? "GET");
    try {
      const requestInit = typeof init === "function" ? await init() : { ...init };
      method = requestInit.method ?? "GET";
      const response = await fetch(url, { ...requestInit, signal: AbortSignal.timeout(timeoutMs) });
      if (RETRYABLE.has(response.status) && attempt < delaysMs.length) {
        await response.body?.cancel().catch(() => {});
        failure = `HTTP ${response.status}`;
      } else {
        const body = await response.arrayBuffer();
        return new Response(body.byteLength === 0 && NULL_BODY_STATUSES.has(response.status) ? null : body, {
          status: response.status,
          statusText: response.statusText,
          headers: response.headers,
        });
      }
    } catch (error) {
      if (attempt >= delaysMs.length) throw error;
      failure = error.message;
    }
    log(`${method} ${url} failed (${failure}); retrying in ${delaysMs[attempt] / 1000}s`);
    await new Promise(resolve => setTimeout(resolve, delaysMs[attempt]));
  }
}

retryFetch.DEFAULT_DELAYS_MS = DEFAULT_DELAYS_MS;
retryFetch.RETRYABLE = RETRYABLE;
module.exports = retryFetch;
