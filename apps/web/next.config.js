/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@saas/shared', '@saas/contracts'],

  // Enable standalone output for Docker deployment
  // This creates a self-contained build that doesn't need node_modules
  output: 'standalone',
};

module.exports = nextConfig;
