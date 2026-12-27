/** @vitest-environment node */
// Guards the Render health check: the scheduled catalogue preview must run off
// the HTTP thread, and reads on the HTTP thread must not scan proposal blobs.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build } from "rolldown";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { closeOpsDbForTests, openOpsDb } from "@/lib/db/client";
import { importCandidateBatch } from "./candidateQueue";
import { importQualificationEvidence } from "./qualificationEvidence";
import { classifyCollectorTitle } from "./titleClassification.mjs";
import { sanitizeAutoPublishTitle } from "./autoPublishPolicy";
import { publiclyVisible, snapshotOrder } from "./runtimeStore";

const sha = "d".repeat(40);
let directory: string;
let workerFile: string;

function seed(count: number) {
  const when = new Date(Date.now() - 1_000).toISOString();
  const urls = Array.from({ length: count }, (_, i) => `https://thread-${i}.example/`);
  for (let i = 0; i < count; i += 24) {
    importCandidateBatch(urls.slice(i, i + 24).map((url, j) => {
      const title = `A field guide to chromatic memory ${i + j}`;
      return {
        id: `thread-${i + j}`, canonical_url: url, domain: new URL(url).hostname, source_id: "lobsters-rss",
        source_family: "community-feed", source_url: "https://lobste.rs/rss", topics: ["art"], title_hint: title,
        selection_status: "evaluation_candidate", availability_status: 200, x_frame_options: null, content_security_policy: null,
        title_signals: classifyCollectorTitle(title, sanitizeAutoPublishTitle(title)),
      };
    }));
    importQualificationEvidence({
      run_id: "49", run_attempt: 1, qualifier_version: "browser-qualification-v4",
      observations: urls.slice(i, i + 24).flatMap(url => ["desktop", "mobile"].map(device => ({
        device, canonical_url: url, final_url: url, observed_at: when, document_http_status: 200, render_result: "text_observed",
        functionality_result: "not_demonstrated", meaningful_text_length: 810,
        interaction_evidence: { attempted: false, visible_state_changed: false },
        network_failure_reasons: [], frame_failure_reasons: [], console_failure_reasons: [],
      }))),
    }, { revision: sha, issuedAt: Math.floor(Date.now() / 1_000), runId: "49", runAttempt: 1 });
  }
}

beforeAll(async () => {
  directory = mkdtempSync(join(tmpdir(), "stumblr-preview-thread-"));
  workerFile = join(directory, "preview-worker.cjs");
  // Same bundle the Docker image ships (scripts/build-preview-worker.mjs).
  await build({
    input: resolve("src/lib/catalogue/previewWorker.ts"), platform: "node", logLevel: "silent",
    resolve: { alias: { "@": resolve("src") } }, output: { file: workerFile, format: "cjs" },
  });
  vi.stubEnv("STUMBLR_DB_PATH", join(directory, "ops.sqlite"));
}, 60_000);

afterAll(() => {
  closeOpsDbForTests();
  vi.unstubAllEnvs();
  rmSync(directory, { recursive: true, force: true });
});

test("scheduled previews leave the HTTP event loop free while they run", async () => {
  seed(240);
  vi.stubEnv("STUMBLR_PREVIEW_WORKER", workerFile);
  const { runPreview } = await import("./runPreview");
  const actor = { revision: `${sha}:7001:1`, runId: "7001", runAttempt: 1, event: "schedule" as const, issuedAt: Math.floor(Date.now() / 1_000) };
  let ticks = 0;
  const timer = setInterval(() => { ticks += 1; }, 5);
  try {
    const preview = await runPreview(actor, 20, true);
    expect(preview.counts.considered).toBe(240);
    expect(preview.retention).toBeDefined();
  } finally {
    clearInterval(timer);
  }
  // An inline preview is synchronous, so no tick could fire before it returned.
  expect(ticks).toBeGreaterThan(2);
}, 60_000);

test("worker threads inherit the timing probe without reporting HTTP lag", () => {
  const probe = resolve("scripts/runtime-timing.mjs");
  const busy = join(directory, "busy.cjs");
  writeFileSync(busy, "const t = Date.now(); while (Date.now() - t < 1600) {} require('node:worker_threads').parentPort.postMessage(1);");
  const run = (code: string) => spawnSync(process.execPath, ["--import", probe, "-e", code], { encoding: "utf8", timeout: 20_000 });
  const fromWorker = run(`const w = new (require("node:worker_threads").Worker)(${JSON.stringify(busy)}); w.once("message", () => setTimeout(() => process.exit(0), 300));`);
  expect(fromWorker.status).toBe(0);
  expect(fromWorker.stdout + fromWorker.stderr).not.toContain("http.event_loop_lag");
  const onMain = run(`setTimeout(() => { const t = Date.now(); while (Date.now() - t < 1600) {} setTimeout(() => process.exit(0), 300); }, 50); setInterval(() => {}, 1000);`);
  expect(onMain.stdout + onMain.stderr).toContain("http.event_loop_lag");
}, 30_000);

test("public catalogue reads use indexes instead of scanning proposal blobs", () => {
  const db = openOpsDb();
  const plan = db.prepare(`EXPLAIN QUERY PLAN SELECT rowid, revision, issued_at, payload_json FROM runtime_catalogue_snapshots
    WHERE ${publiclyVisible} ORDER BY ${snapshotOrder} LIMIT 1`).all().map(row => String(row.detail)).join("\n");
  expect(plan).toContain("USING INDEX idx_runtime_catalogue_snapshot_order");
  expect(plan).toContain("USING COVERING INDEX idx_auto_publication_visibility");
  expect(plan).not.toContain("TEMP B-TREE");
});
