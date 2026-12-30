import type { NextConfig } from "next";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // Retire VIP only. Preserve workbook intake, download and callbacks.
  async redirects() {
    return [{ source: '/vip', destination: '/dashboard', permanent: false }];
  },
  images: {
    qualities: [60, 75],
  },
  turbopack: {
    root: repoRoot,
  },
};

export default nextConfig;
