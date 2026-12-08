import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    // The original game is also deployable as plain HTML. On Next.js it uses
    // same-origin App Router multiplayer endpoints, without needing hydration.
    return {
      beforeFiles: [
        // Keep earlier clients working while removing invite parsing from creation.
        { source: "/api/rooms/new", destination: "/api/rooms" },
        { source: "/", destination: "/royal/index.html" },
        ...["royal.css", "royal.js", "roulette-rules.js"].map((file) => ({
          source: `/${file}`,
          destination: `/royal/${file}`,
        })),
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
