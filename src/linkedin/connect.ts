import { randomBytes, timingSafeEqual } from 'node:crypto'

import { parseCookies, type PayloadHandler, type PayloadRequest } from 'payload'

import { hasPermission, resolvePrincipal } from '@/access/rbac'
import { authorizationUrl, exchangeCode, fetchMember } from '@/linkedin/api'
import { linkedinSettings, type LinkedinSettings } from '@/linkedin/settings'
import { encryptToken } from '@/linkedin/token-crypto'

const STATE_COOKIE = 'uv-linkedin-state'

export type ConnectResult = 'connected' | 'cancelled' | 'denied' | 'failed' | 'not-configured'

function stateCookie(settings: LinkedinSettings, value: string, maxAge: number) {
  const { protocol, pathname } = new URL(settings.redirectUri)
  return [
    `${STATE_COOKIE}=${value}`,
    `Path=${pathname}`,
    `Max-Age=${maxAge}`,
    'HttpOnly',
    'SameSite=Lax',
    ...(protocol === 'https:' ? ['Secure'] : []),
  ].join('; ')
}

function redirect(location: string, cookie?: string) {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store' })
  if (cookie) headers.append('Set-Cookie', cookie)
  return new Response(null, { status: 302, headers })
}

function backToAccounts(req: PayloadRequest, result: ConnectResult, cookie?: string) {
  const { admin } = req.payload.config.routes
  return redirect(`${admin}/collections/linkedin-accounts?linkedin=${result}`, cookie)
}

async function mayConnect(req: PayloadRequest) {
  return (
    (await hasPermission(req, 'linkedin-posts', 'create')) ||
    (await hasPermission(req, 'linkedin-posts', 'update'))
  )
}

function sameState(expected: string | undefined, received: string | null) {
  if (!expected || !received) return false
  const [a, b] = [Buffer.from(expected), Buffer.from(received)]
  return a.length === b.length && timingSafeEqual(a, b)
}

export const connectHandler: PayloadHandler = async (req) => {
  if (!(await mayConnect(req))) return backToAccounts(req, 'denied')
  const settings = linkedinSettings()
  if (!settings) return backToAccounts(req, 'not-configured')

  const state = randomBytes(32).toString('base64url')
  return redirect(authorizationUrl(settings, state), stateCookie(settings, state, 600))
}

export const callbackHandler: PayloadHandler = async (req) => {
  const settings = linkedinSettings()
  if (!settings) return backToAccounts(req, 'not-configured')
  const clear = stateCookie(settings, '', 0)
  const principal = await resolvePrincipal(req)
  if (!principal || !(await mayConnect(req))) return backToAccounts(req, 'denied', clear)

  if (!sameState(parseCookies(req.headers).get(STATE_COOKIE), req.searchParams.get('state'))) {
    return backToAccounts(req, 'failed', clear)
  }
  const code = req.searchParams.get('code')
  if (!code) {
    const cancelled = req.searchParams.get('error')?.startsWith('user_cancelled')
    return backToAccounts(req, cancelled ? 'cancelled' : 'failed', clear)
  }

  try {
    const { accessToken, expiresAt, canPost } = await exchangeCode(settings, code)
    if (!canPost) throw new Error('LinkedIn did not grant w_member_social.')
    const { memberId, name } = await fetchMember(accessToken)

    // Signing in to LinkedIn proves whose profile it is, so the latest sign-in owns the row.
    const data = {
      memberId,
      name,
      expiresAt,
      owner: Number(principal.user.id),
      accessToken: encryptToken(accessToken, memberId),
    }
    const { docs } = await req.payload.find({
      collection: 'linkedin-accounts',
      where: { memberId: { equals: memberId } },
      limit: 1,
      depth: 0,
      req,
    })
    if (docs[0]) {
      await req.payload.update({ collection: 'linkedin-accounts', id: docs[0].id, data, req })
    } else {
      await req.payload.create({ collection: 'linkedin-accounts', data, req })
    }
    return backToAccounts(req, 'connected', clear)
  } catch (err) {
    req.payload.logger.error({ err }, 'LinkedIn connection failed')
    return backToAccounts(req, 'failed', clear)
  }
}
