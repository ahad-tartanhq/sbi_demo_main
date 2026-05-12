import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  turbopack: {
    root: process.cwd(),
  },
  /** Avoid stale HTML after `next build`: browsers were caching `/` and then ChunkLoadError on old chunk hashes. */
  async headers() {
    return [
      {
        source: "/",
        headers: [{ key: "Cache-Control", value: "no-store, max-age=0, must-revalidate" }],
      },
      {
        source: "/journey/:path*",
        headers: [{ key: "Cache-Control", value: "no-store, max-age=0, must-revalidate" }],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/dashboard", destination: "/", permanent: false },
      { source: "/rm", destination: "/", permanent: false },
      { source: "/employees", destination: "/", permanent: false },
      { source: "/portal", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
