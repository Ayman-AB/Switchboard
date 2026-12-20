import type { NextConfig } from "next";

const backendApiUrl = (process.env.BACKEND_URL ?? "http://localhost:8080/switchboard/api").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/switchboard/api/:path*",
        destination: `${backendApiUrl}/:path*`,
      },
    ];
  },
};

export default nextConfig;
