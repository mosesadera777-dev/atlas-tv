import type { NextConfig } from "next";
import { BASE_PATH } from "./src/config/site";

const nextConfig: NextConfig = {
  output: "export",
  basePath: BASE_PATH,
  images: { unoptimized: true },
  env: { BUILD_YEAR: String(new Date().getUTCFullYear()) },
};

export default nextConfig;
