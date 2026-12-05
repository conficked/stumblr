// Compact on purpose: a per-origin list grows with the catalogue and pushed response headers past
// Render's router limit (502s). Catalogue embeds are gated by server-side entry validation
// (framePolicies.ts), a sandboxed iframe and https-only origins, so any https frame is allowed here.
export const FRAME_SRC = "'self' https:";

export function buildSecurityHeaders(opts?: { frameAncestors?: "'none'" | "'self'" }) {
  const frameAncestors = opts?.frameAncestors ?? "'none'";

  return {
    "Content-Security-Policy": [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https:",
      "font-src 'self' data:",
      `frame-src ${FRAME_SRC}`,
      "connect-src 'self' https:",
      "base-uri 'self'",
      "form-action 'none'",
      `frame-ancestors ${frameAncestors}`,
      "object-src 'none'",
    ].join("; "),
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "X-Content-Type-Options": "nosniff",
    "Permissions-Policy":
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=(), accelerometer=()",
  };
}
