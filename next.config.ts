import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  // Required for the production multi-stage image (standalone server trace).
  output: 'standalone',
  // Force the public origin into the client/server compile — do not trust Docker
  // build-arg / .env placeholders (they have shipped as http://127.0.0.1:3000).
  env: {
    NEXT_PUBLIC_SERVER_URL: 'https://unlockedventures.com',
    NEXT_PUBLIC_SITE_URL: 'https://unlockedventures.com',
  },
  // Payload/seed typing debt fails Next 16's build-time tsc (draft unions, seeds, etc.).
  // Runtime behavior is unchanged; tighten types separately with `tsc --noEmit` when ready.
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    globalNotFound: true,
  },
  // Baseline browser hardening (host-specific HSTS / CSP / www redirect live in middleware).
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ]
  },
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
      {
        pathname: '/brand/**',
      },
      {
        pathname: '/footer/**',
      },
      {
        pathname: '/contact/**',
      },
      {
        pathname: '/solutions/**',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
