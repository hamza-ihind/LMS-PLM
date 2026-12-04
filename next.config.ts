import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Almost every page depends on the signed-in user, so we render on request
  // instead of using Cache Components' static shells.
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
