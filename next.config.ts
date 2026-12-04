import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: "/logo.png", destination: "/nyota-logo-cream.png" }];
  },
  images: {
    formats: ["image/webp"],
    qualities: [75, 85],
    minimumCacheTTL: 86400,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "nyotasprings.com",
        pathname: "/wp-content/uploads/**",
      },
    ],
  },
};

export default nextConfig;
