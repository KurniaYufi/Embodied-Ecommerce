import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Photos uploaded in the admin panel are stored in Vercel Blob.
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
  experimental: {
    // Product photos and payment proofs. The default is 1MB; Vercel itself stops at 4.5MB.
    serverActions: { bodySizeLimit: "4.5mb" },
  },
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
