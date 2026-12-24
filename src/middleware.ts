import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { PRODUCTION_SITE_URL } from '@/lib/site-url'

const CANONICAL_ORIGIN = PRODUCTION_SITE_URL.replace(/\/$/, '')
const CANONICAL_HOST = new URL(CANONICAL_ORIGIN).host
const WWW_HOST = `www.${CANONICAL_HOST}`

function requestHost(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-host')
  const raw = (forwarded ?? request.headers.get('host') ?? '').split(',')[0]?.trim() ?? ''
  return raw.toLowerCase().replace(/:\d+$/, '')
}

function canonicalUrl(request: NextRequest): URL {
  // Always force apex HTTPS — never preserve http:// or www.
  const destination = new URL(request.nextUrl.pathname + request.nextUrl.search, CANONICAL_ORIGIN)
  return destination
}

function applySecurityHeaders(request: NextRequest, response: NextResponse) {
  response.headers.set('X-Frame-Options', 'SAMEORIGIN')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin')

  const host = requestHost(request)
  if (host === CANONICAL_HOST || host === WWW_HOST) {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload',
    )
  }

  const path = request.nextUrl.pathname
  if (path === '/admin' || path.startsWith('/admin/')) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  }

  // Mild CSP for marketing pages only — Payload admin/API need looser script rules.
  if (!path.startsWith('/admin') && !path.startsWith('/api')) {
    response.headers.set(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob: https:",
        "font-src 'self' data:",
        "connect-src 'self' https:",
        "media-src 'self' blob: https:",
        "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com https://www.linkedin.com",
        "frame-ancestors 'self'",
        "base-uri 'self'",
        "form-action 'self'",
        "object-src 'none'",
      ].join('; '),
    )
  }
}

export function middleware(request: NextRequest) {
  const host = requestHost(request)

  if (host === WWW_HOST) {
    const redirect = NextResponse.redirect(canonicalUrl(request), 308)
    applySecurityHeaders(request, redirect)
    return redirect
  }

  const response = NextResponse.next()
  applySecurityHeaders(request, response)
  return response
}

export const config = {
  matcher: [
    /*
     * Run on all app routes including robots/sitemap so www never serves SEO
     * files on the wrong host. Skip only Next internals and hashed static assets.
     */
    '/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)',
  ],
}
