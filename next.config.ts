import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pg is only used for local (non-Neon) Postgres during development
  serverExternalPackages: ["pg", "bcryptjs"],
};

export default nextConfig;
