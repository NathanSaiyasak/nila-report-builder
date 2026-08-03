import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const developmentDistDir = process.env.NEXT_DIST_DIR?.trim();

const nextConfig: NextConfig = {
  ...(developmentDistDir ? { distDir: developmentDistDir } : {}),
  turbopack: {
    root: projectRoot,
  },
};

export default nextConfig;
