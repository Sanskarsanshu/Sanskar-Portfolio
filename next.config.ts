import type { NextConfig } from "next";

// Security headers applied to every response. Tuned for a public portfolio:
//   - HSTS forces HTTPS on future visits (the reverse proxy / Traefik handles
//     the actual TLS — this locks browsers in once they've seen one response).
//   - DENY framing prevents clickjacking.
//   - nosniff stops MIME-type confusion attacks.
//   - strict-origin-when-cross-origin limits what the Referer leaks.
//   - Permissions-Policy closes browser APIs we don't use so a future
//     dependency update can't silently start using them.
// CSP intentionally omitted for now — it tends to break Next.js inline
// hydration scripts and Tailwind's injected styles without careful tuning.
const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), interest-cohort=(), payment=()",
  },
];

const nextConfig: NextConfig = {
  // Emit `.next/standalone/` only for Docker builds; Vercel uses its native
  // Build Output API and skips unnecessary standalone file duplication.
  ...(process.env.DOCKER_BUILD === "true" ? { output: "standalone" } : {}),
  outputFileTracingRoot: process.cwd(),

  // Prevent large static assets in `public/` (served directly by Vercel CDN)
  // and local nested project directories from bloating Serverless Functions.
  outputFileTracingExcludes: {
    "*": [
      "./public/Backgrounds/**",
      "./public/journey/**",
      "./public/projects/**",
      "./public/certificates/**",
      "./projects/**",
      "./Portfolio Journey/**",
      "./Program Files/**",
    ],
  },

  images: {
    qualities: [75, 90],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "images.higgs.ai" },
      { protocol: "https", hostname: "d8j0ntlcm91z4.cloudfront.net" },
    ],
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        source: "/(certificates|projects|Backgrounds)/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=3600, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },

  async rewrites() {
    return [
      {
        source: "/journey",
        destination: "/journey/index.html",
      },
      {
        source: "/journey/",
        destination: "/journey/index.html",
      },
      // Rewrite hardcoded assets for the 3D journey app
      { source: "/textures/:path*", destination: "/journey/textures/:path*" },
      { source: "/images/:path*", destination: "/journey/images/:path*" },
      { source: "/sounds/:path*", destination: "/journey/sounds/:path*" },
      { source: "/videos/:path*", destination: "/journey/videos/:path*" },
      { source: "/cursors/:path*", destination: "/journey/cursors/:path*" },
      { source: "/poster/:path*", destination: "/journey/poster/:path*" },
      { source: "/fonts/:path*", destination: "/journey/fonts/:path*" },
      { source: "/Awads/:path*", destination: "/journey/Awads/:path*" },
    ];
  },
};

export default nextConfig;
