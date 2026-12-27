import { parentPort, workerData } from "node:worker_threads";
import { AutoPublicationConflict, createAutoPublicationPreview, type AutoPublishActor } from "./autoPublisher";

const { actor, cap, maintenance } = workerData as { actor: AutoPublishActor; cap: number; maintenance: boolean };
try {
  const preview = createAutoPublicationPreview(actor, cap, maintenance);
  parentPort!.postMessage({ preview });
} catch (error) {
  const status = error instanceof AutoPublicationConflict ? 409 : error instanceof RangeError ? 400 : 500;
  console.error(JSON.stringify({ event: "catalogue.preview_error", run: actor.runId, status,
    code: error instanceof Error && "code" in error ? error.code : undefined }));
  parentPort!.postMessage({ status });
}
