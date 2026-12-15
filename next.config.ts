import type { NextConfig } from "next";

const security = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
];

const nextConfig: NextConfig = {
  agentRules: false,
  devIndicators: false,
  poweredByHeader: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [
      { source: "/:path*", headers: security },
      // Other sites, such as a hackathon feedback page, may show Dawat in a frame. Signed-in pages may not.
      ...["/account", "/guests", "/sign-in"].map(source => ({ source, headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }] })),
      // Guest letters run in a sandbox with no origin, so their fonts need CORS.
      { source: "/fonts/:path*", headers: [
        { key: "Access-Control-Allow-Origin", value: "*" },
        { key: "Cache-Control", value: "public, max-age=2592000" },
      ] },
      { source: "/library/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }] },
    ];
  },
};

export default nextConfig;
