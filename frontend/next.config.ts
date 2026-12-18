import type { NextConfig } from "next";

const backendOrigin = process.env.SWITCHBOARD_BACKEND_URL?.replace(/\/+$/, "");

const nextConfig: NextConfig = {
  async rewrites() {
    if (!backendOrigin) {
      return [];
    }

    return [
      {
        source: "/switchboard/api/:path*",
        destination: `${backendOrigin}/switchboard/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
