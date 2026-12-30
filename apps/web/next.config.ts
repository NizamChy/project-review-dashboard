import type { NextConfig } from "next";

// ESLint runs from the root of the repository, for both apps at once.
const nextConfig: NextConfig = { eslint: { ignoreDuringBuilds: true } };

export default nextConfig;
