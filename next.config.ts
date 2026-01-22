import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Disable static optimization since we use client-side database
  output: 'standalone',
}

export default nextConfig

