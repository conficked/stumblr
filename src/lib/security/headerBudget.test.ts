/** @vitest-environment node */
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import nextConfig from "../../../next.config";
import { proxy } from "../../proxy";

// Render's router rejects (502) responses with oversized headers; stay far below its ~16 KB limit.
const HEADER_BUDGET_BYTES = 8 * 1024;
const CSP_BUDGET_BYTES = 1024;
const PATHS = ["/", "/api/catalogue", "/_next/static/chunks/app.js", "/favicon.ico", "/healthz", "/fixtures/interactive.html"];

const originalEnv = { ...process.env };
beforeEach(() => {
  process.env.STUMBLR_ACCESS_MODE = "public";
});
afterEach(() => {
  process.env = { ...originalEnv };
});

async function combinedHeaders(path: string) {
  const merged = new Map<string, string>();
  for (const rule of (await nextConfig.headers?.()) ?? []) {
    // Only the two `source` shapes in next.config.ts are used here, so a plain regex translation is enough.
    const pattern = rule.source === "/fixtures/:path*" ? /^\/fixtures(\/.*)?$/ : new RegExp(`^${rule.source}$`);
    if (pattern.test(path)) for (const { key, value } of rule.headers) merged.set(key.toLowerCase(), `${key}: ${value}`);
  }
  const response = proxy(new NextRequest(`https://stumblr.dev${path}`));
  response.headers.forEach((value, key) => merged.set(key, `${key}: ${value}`));
  return [...merged.values()];
}

const bytes = (lines: string[]) => lines.reduce((total, line) => total + Buffer.byteLength(`${line}\r\n`), 0);

describe("response header budget", () => {
  test.each(PATHS)("stays under the budget: %s", async (path) => {
    const lines = await combinedHeaders(path);
    expect(bytes(lines)).toBeLessThan(HEADER_BUDGET_BYTES);
  });

  test.each(PATHS)("never carries a catalogue-wide origin list: %s", async (path) => {
    const csp = (await combinedHeaders(path)).find((line) => line.toLowerCase().startsWith("content-security-policy:"));
    if (!csp) return;
    expect(Buffer.byteLength(csp)).toBeLessThan(CSP_BUDGET_BYTES);
    const frameSrc = /frame-src ([^;]*)/.exec(csp)?.[1] ?? "";
    expect(frameSrc.match(/https:\/\/\S+/g) ?? []).toEqual([]);
  });

  test("the combined set still includes the compact CSP where it is expected", async () => {
    for (const path of ["/", "/api/catalogue", "/favicon.ico", "/fixtures/interactive.html"]) {
      const csp = (await combinedHeaders(path)).find((line) => line.toLowerCase().startsWith("content-security-policy:"));
      expect(csp, path).toContain("frame-src 'self' https:;");
    }
  });
});
