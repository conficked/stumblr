import { Worker } from "node:worker_threads";
import { resolve } from "node:path";
import {
  AutoPublicationConflict, createAutoPublicationPreview, type AutoPublishActor, type AutoPublicationPreview,
} from "./autoPublisher";

// Only authenticated requests reach this point. Collapse retries while a run
// is still active and never create an unbounded pool of SQLite writers.
let active: { key: string; promise: Promise<AutoPublicationPreview> } | undefined;

export async function runPreview(actor: AutoPublishActor, cap: number, maintenance: boolean) {
  const file = process.env.STUMBLR_PREVIEW_WORKER;
  if (!file) {
    // Inline previews block /healthz for the whole transaction. Say so loudly
    // if a production image ever loses the worker path.
    if (process.env.NODE_ENV === "production") console.warn(JSON.stringify({ event: "catalogue.preview_inline", run: actor.runId }));
    return createAutoPublicationPreview(actor, cap, maintenance);
  }
  const key = JSON.stringify([actor.revision, actor.event, cap, maintenance]);
  if (active) {
    if (active.key === key) return active.promise;
    throw new AutoPublicationConflict("Preview already running");
  }
  const promise = new Promise<AutoPublicationPreview>((accept, reject) => {
    const worker = new Worker(resolve(file), { workerData: { actor, cap, maintenance } });
    const timeout = setTimeout(() => {
      void worker.terminate();
      reject(new Error("Preview worker timed out"));
    }, 90_000);
    worker.once("error", reject);
    worker.once("exit", code => {
      clearTimeout(timeout);
      reject(new Error("Preview worker exited without a result: " + code));
    });
    worker.once("message", ({ preview, status }) => {
      clearTimeout(timeout);
      if (preview) accept(preview);
      else if (status === 409) reject(new AutoPublicationConflict("Preview conflict"));
      else if (status === 400) reject(new RangeError("Invalid preview"));
      else reject(new Error("Preview failed"));
    });
  });
  active = { key, promise };
  try {
    return await promise;
  } finally {
    active = undefined;
  }
}
