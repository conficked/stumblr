// The Render origin behind Cloudflare intermittently answers 502/503/504 for a few seconds.
// Every auto-publication endpoint replays idempotently, so these responses and network errors are retried.
const RETRYABLE = new Set([502, 503, 504]);

module.exports = async function retryFetch(url, init = {}, { timeoutMs = 30_000, delaysMs = [3_000, 10_000], log = console.log } = {}) {
  for (let attempt = 0; ; attempt++) {
    let failure;
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
      if (!RETRYABLE.has(response.status) || attempt >= delaysMs.length) return response;
      failure = `HTTP ${response.status}`;
    } catch (error) {
      if (attempt >= delaysMs.length) throw error;
      failure = error.message;
    }
    log(`${init.method ?? 'GET'} ${url} failed (${failure}); retrying in ${delaysMs[attempt] / 1000}s`);
    await new Promise(resolve => setTimeout(resolve, delaysMs[attempt]));
  }
};
