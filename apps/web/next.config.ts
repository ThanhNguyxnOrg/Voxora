import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@voxora/shared'],
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
