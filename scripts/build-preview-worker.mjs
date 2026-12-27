import { build } from "rolldown";
import { resolve } from "node:path";

await build({
  input: "src/lib/catalogue/previewWorker.ts",
  platform: "node",
  resolve: { alias: { "@": resolve("src") } },
  output: { file: ".next/standalone/preview-worker.cjs", format: "cjs" },
});
