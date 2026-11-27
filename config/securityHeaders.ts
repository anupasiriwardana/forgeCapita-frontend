/* ─────────────────────────────────────────────────────────────────────────
   config/securityHeaders.ts  –  HTTP security headers for next.config.ts
   Plain TS with no client imports: evaluated by Next when it loads the config.

   'unsafe-inline' in script-src: Next injects inline bootstrap scripts that
   carry no nonce unless a nonce-based CSP is set in a proxy, and that forces
   every page to render dynamically. Nonces are possible later hardening.
   'unsafe-eval' is only added in development (React debug tooling).

   Cross-Origin-Opener-Policy is same-origin-allow-popups (not same-origin)
   so wallet popups (Coinbase, WalletConnect) can still talk to the opener.

   connect-src is built from NEXT_PUBLIC_* values at build / dev-server start,
   as origins only (paths of keyed RPC URLs never reach the header).
   INTERNAL_* values are server-to-server and deliberately not included.
   ───────────────────────────────────────────────────────────────────────── */

export interface SecurityHeader {
  key: string;
  value: string;
}

const DEFAULT_EXPRESS_ORIGIN = "http://localhost:3001";
const DEFAULT_PONDER_ORIGIN = "http://localhost:42069";
const DEFAULT_RPC_ORIGINS = [
  "https://sepolia-rollup.arbitrum.io",
  "https://bsc-testnet-rpc.publicnode.com",
];
const WALLET_CONNECT_SOURCES = [
  "https://*.walletconnect.org",
  "wss://*.walletconnect.org",
  "https://*.walletconnect.com",
  "wss://*.walletconnect.com",
  "https://*.reown.com",
  "wss://*.reown.com",
  // WalletConnect / Reown AppKit loads its remote config from api.web3modal.org (seen blocked in the browser).
  "https://*.web3modal.org",
  "https://*.web3modal.com",
  "https://*.coinbase.com",
  "wss://*.coinbase.com",
  "https://enhanced-provider.rainbow.me",
  "https://*.metamask.io",
  "wss://*.metamask.io",
];
const DEV_CONNECT_SOURCES = [
  "http://localhost:*",
  "ws://localhost:*",
  "http://127.0.0.1:*",
  "ws://127.0.0.1:*",
];
const WALLET_FRAME_SOURCES = [
  "https://verify.walletconnect.org",
  "https://verify.walletconnect.com",
  "https://keys.coinbase.com",
];

/** Origin (scheme://host[:port]) of a URL, or null when empty or unparsable. */
function toOrigin(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const origin = new URL(raw.trim()).origin;
    return origin === "null" ? null : origin;
  } catch {
    return null;
  }
}

function connectSources(isDev: boolean): string[] {
  const envOrigins = [
    toOrigin(process.env.NEXT_PUBLIC_EXPRESS_API) ?? DEFAULT_EXPRESS_ORIGIN,
    toOrigin(process.env.NEXT_PUBLIC_PONDER_API) ?? DEFAULT_PONDER_ORIGIN,
    toOrigin(process.env.NEXT_PUBLIC_RPC_URL_421614),
    toOrigin(process.env.NEXT_PUBLIC_RPC_URL_97),
  ].filter((origin): origin is string => origin !== null);
  return [
    "'self'",
    ...envOrigins,
    ...DEFAULT_RPC_ORIGINS,
    ...WALLET_CONNECT_SOURCES,
    ...(isDev ? DEV_CONNECT_SOURCES : []),
  ];
}

/** Content-Security-Policy value; each directive lists unique sources. */
export function buildContentSecurityPolicy(isDev: boolean): string {
  const directives: [string, string[]][] = [
    ["default-src", ["'self'"]],
    ["script-src", ["'self'", "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'"] : [])]],
    ["style-src", ["'self'", "'unsafe-inline'"]],
    ["img-src", ["'self'", "data:", "blob:", "https:"]],
    ["font-src", ["'self'", "data:"]],
    ["connect-src", connectSources(isDev)],
    ["frame-src", WALLET_FRAME_SOURCES],
    ["frame-ancestors", ["'none'"]],
    ["base-uri", ["'self'"]],
    ["form-action", ["'self'"]],
    ["object-src", ["'none'"]],
    ["worker-src", ["'self'", "blob:"]],
  ];
  const parts = directives.map(([name, sources]) => `${name} ${[...new Set(sources)].join(" ")}`);
  if (!isDev) parts.push("upgrade-insecure-requests");
  return parts.join("; ");
}

/** Headers applied to every route. HSTS and upgrade-insecure-requests are production only. */
export function buildSecurityHeaders(isDev: boolean): SecurityHeader[] {
  const headers: SecurityHeader[] = [
    { key: "Content-Security-Policy", value: buildContentSecurityPolicy(isDev) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Frame-Options", value: "DENY" },
    {
      key: "Permissions-Policy",
      value:
        "camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=(), browsing-topics=()",
    },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  ];
  if (!isDev) {
    headers.push({ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" });
  }
  return headers;
}
