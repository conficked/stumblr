// Loaded once by the Docker HTTP process. Never log user paths, queries or headers.
import { channel } from "node:diagnostics_channel";
import { performance } from "node:perf_hooks";
import { isMainThread } from "node:worker_threads";

// Worker threads inherit --import from the HTTP process. A busy preview worker
// must not report its own blocked loop as HTTP lag, so only the main thread
// installs these probes.
if (isMainThread) {
  let last = performance.now();
  setInterval(() => {
    const now = performance.now();
    const lagMs = Math.round(now - last - 1000);
    last = now;
    if (lagMs >= 250) console.warn(JSON.stringify({ event: "http.event_loop_lag", lagMs }));
  }, 1000).unref();

  channel("http.server.request.start").subscribe(({ request, response }) => {
    const start = performance.now();
    const path = request.url.split("?")[0];
    const route = /^\/(?:healthz|api\/catalogue(?:\/(?:candidates|ingest|evidence|auto\/(?:preview|commit|rollback|proof)))?)$/.test(path)
      ? path : "other";
    response.once("close", () => {
      const durationMs = Math.round(performance.now() - start);
      if (durationMs >= 500) console.warn(JSON.stringify({ event: "http.slow", route, durationMs, status: response.statusCode }));
    });
  });
}
