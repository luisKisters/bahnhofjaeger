import { randomUUID } from "node:crypto";
import type { NextConfig } from "next";
import withSerwist from "@serwist/next";

const nextConfig: NextConfig = {
  /* config options here */
  headers: async () => {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
};

// Every page is stored on the first visit. Otherwise only pages that were already
// opened online would work without a network.
const pages = ["/", "/karte", "/rangliste", "/privacy", "/start"];

const serwistConfig = withSerwist({
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
  // The app works offline. A reload when the network returns would only delete a search.
  reloadOnOnline: false,
  // Only what the app needs offline, not the raw data and the screenshots.
  globPublicPatterns: ["data/station-data.csv", "icons/**/*", "manifest.json", "favicon.ico"],
  // A new revision per build, because the HTML points to the files of exactly this build.
  manifestTransforms: [
    (entries) => ({
      manifest: [
        ...entries,
        ...pages.map((url) => ({ url, revision: randomUUID(), size: 0 })),
      ],
      warnings: [],
    }),
  ],
})(nextConfig);

export default serwistConfig;
