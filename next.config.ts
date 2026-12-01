import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Mastra loads native Node.js modules that the bundler cannot bundle, so it
  // is required from node_modules at runtime (Mastra's Next.js guide).
  serverExternalPackages: ["@mastra/core"],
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
