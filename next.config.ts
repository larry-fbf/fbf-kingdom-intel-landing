import type { NextConfig } from "next";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // Exact retired public offers only. Keep receipts and callbacks intact.
  async redirects() {
    return ['/vip', '/workbook', '/workbook-thank-you'].map(source => ({
      source, destination: '/dashboard', permanent: false,
    }));
  },
  images: {
    qualities: [60, 75],
  },
  turbopack: {
    root: repoRoot,
  },
};

export default nextConfig;
