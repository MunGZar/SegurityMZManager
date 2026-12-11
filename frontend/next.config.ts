import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.VERCEL ? {} : { output: "standalone" }),
  allowedDevOrigins: ["192.168.100.55", "localhost"],
  async rewrites() {
    const apiTarget = process.env.BACKEND_INTERNAL_URL || "http://127.0.0.1:3001";
    if (!process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_URL.startsWith("/")) {
      return [
        {
          source: "/api/:path*",
          destination: `${apiTarget}/api/:path*`,
        },
      ];
    }
    return [];
  },
};

export default nextConfig;
