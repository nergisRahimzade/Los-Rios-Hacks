import type { NextConfig } from "next";

/**
 * Security headers on every response. The Content-Security-Policy only limits framing, <base>,
 * plugins and form targets: the home page runs inline scripts, so scripts aren't limited here.
 */
const securityHeaders = [
  // No other site can show our pages in a frame (clickjacking on the admin and portal pages).
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  },
  // Browsers only reach the site over HTTPS for the next two years.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  // Files are read as the type we send, never guessed (a resume can't run as a page).
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other sites see only our address, never a page's path or query.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Doesn't tell visitors which framework runs the site.
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  partialPrefetching: true,
  // The portal's first address. Keeps old links and emails working.
  redirects: () => [{ source: "/portal", destination: "/hacker-portal", permanent: true }],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
