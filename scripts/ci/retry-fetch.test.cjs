const { describe, it, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const retryFetch = require("./retry-fetch.cjs");

describe("retryFetch", () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
    mock.timers.reset();
  });

  it("uses a five-to-six-minute backoff schedule", () => {
    const delays = retryFetch.DEFAULT_DELAYS_MS;
    assert.deepEqual(delays, [3_000, 5_000, 10_000, 20_000, 30_000, 60_000, 60_000, 60_000, 60_000]);
    assert.equal(delays.reduce((sum, ms) => sum + ms, 0), 308_000);
  });

  for (const status of [400, 401, 403, 404, 422]) {
    it(`does not retry HTTP ${status}`, async () => {
      let calls = 0;
      globalThis.fetch = async () => {
        calls += 1;
        return new Response("", { status });
      };
      const response = await retryFetch("https://example.test/", {}, { delaysMs: [50, 50] });
      assert.equal(response.status, status);
      assert.equal(calls, 1);
    });
  }

  it("retries 502/503/504 and returns the first success", async () => {
    const statuses = [502, 503, 504, 200];
    let calls = 0;
    globalThis.fetch = async () => {
      const status = statuses[calls++];
      return new Response("", { status });
    };
    const response = await retryFetch("https://example.test/api", { method: "POST" }, { delaysMs: [5, 5, 5] });
    assert.equal(response.status, 200);
    assert.equal(calls, 4);
  });

  it("returns the last retryable status after the schedule is exhausted", async () => {
    let calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      return new Response("", { status: 502 });
    };
    const response = await retryFetch("https://example.test/", {}, { delaysMs: [5, 5] });
    assert.equal(response.status, 502);
    assert.equal(calls, 3);
  });

  it("retries network errors and remints init on each attempt", async () => {
    let calls = 0;
    const tokens = [];
    globalThis.fetch = async (_url, init) => {
      calls += 1;
      tokens.push(init.headers.Authorization);
      if (calls < 3) throw new Error("fetch failed");
      return new Response("", { status: 200 });
    };
    const response = await retryFetch("https://example.test/", async () => ({
      headers: { Authorization: `Bearer ${calls + 1}` },
    }), { delaysMs: [5, 5] });
    assert.equal(response.status, 200);
    assert.equal(calls, 3);
    assert.deepEqual(tokens, ["Bearer 1", "Bearer 2", "Bearer 3"]);
  });

  it("throws the last network error after the schedule is exhausted", async () => {
    globalThis.fetch = async () => {
      throw new Error("socket hang up");
    };
    await assert.rejects(
      () => retryFetch("https://example.test/", {}, { delaysMs: [5] }),
      /socket hang up/,
    );
  });

  it("retries when reading the response body times out and returns a detached body", async () => {
    let calls = 0;
    globalThis.fetch = async (_url, init) => {
      calls += 1;
      if (calls === 1) {
        const stream = new ReadableStream({
          start(controller) {
            const keepAlive = setTimeout(() => {}, 5_000);
            init.signal.addEventListener("abort", () => {
              clearTimeout(keepAlive);
              controller.error(init.signal.reason);
            });
          },
        });
        return new Response(stream, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "Content-Type": "application/json" } });
    };
    const response = await retryFetch("https://example.test/preview", { method: "POST" }, {
      timeoutMs: 25,
      delaysMs: [5, 5],
      log: () => {},
    });
    assert.equal(calls, 2);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
  });

  it("retries transient init errors such as OIDC token fetches", async () => {
    let initCalls = 0;
    globalThis.fetch = async () => new Response(JSON.stringify({ ok: true }), { status: 200 });
    const response = await retryFetch("https://example.test/", async () => {
      initCalls += 1;
      if (initCalls === 1) throw new Error("OIDC timeout");
      return { method: "POST", headers: { Authorization: "Bearer ok" } };
    }, { delaysMs: [5], log: () => {} });
    assert.equal(initCalls, 2);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
  });

  it("handles 204 no-content responses without throwing", async () => {
    globalThis.fetch = async () => new Response(null, { status: 204 });
    const response = await retryFetch("https://example.test/", {}, { delaysMs: [5] });
    assert.equal(response.status, 204);
    assert.equal(await response.text(), "");
  });
});
