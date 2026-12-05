import { expect, test } from "vitest";
import { buildSecurityHeaders } from "./headers";

test("security headers include compact frame-src and restrictive permissions policy", () => {
  const headers = buildSecurityHeaders();
  expect(headers["Content-Security-Policy"]).toContain(
    "frame-src 'self' https:",
  );
  expect(headers["Permissions-Policy"]).toContain("camera=()");
});

test("fixtures can opt in to self frame ancestors for local iframe testing", () => {
  const headers = buildSecurityHeaders({ frameAncestors: "'self'" });
  expect(headers["Content-Security-Policy"]).toContain("frame-ancestors 'self'");
});

test("HSTS is sent for a year including subdomains", () => {
  expect(buildSecurityHeaders()["Strict-Transport-Security"]).toBe("max-age=31536000; includeSubDomains");
});
