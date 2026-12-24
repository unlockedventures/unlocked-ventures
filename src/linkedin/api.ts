import type { LinkedinSettings } from '@/linkedin/settings'

const API = 'https://api.linkedin.com'
const OAUTH = 'https://www.linkedin.com/oauth/v2'
/** LinkedIn retires a version about a year after release. */
const API_VERSION = '202611'
const TIMEOUT_MS = 30_000

export const LINKEDIN_SCOPES = ['openid', 'profile', 'w_member_social']

export type LinkedinVisibility = 'PUBLIC' | 'CONNECTIONS'
export type LinkedinImage = { id: string; altText?: string }
export type LinkedinContent =
  | { type: 'none' }
  | { type: 'images'; images: LinkedinImage[] }
  | {
      type: 'article'
      source: string
      title: string
      description?: string
      thumbnail?: string
    }

/** LinkedIn answered and refused, so nothing was posted. The message is safe to show to editors. */
export class LinkedinRejected extends Error {}

/** No usable answer: the post may or may not exist on LinkedIn. */
export class LinkedinUnclear extends Error {}

async function rejection(response: Response): Promise<LinkedinRejected> {
  if (response.status === 401) {
    return new LinkedinRejected('LinkedIn no longer accepts this connection. Connect it again.')
  }
  if (response.status === 429) {
    return new LinkedinRejected('LinkedIn’s daily limit is reached. Try again tomorrow.')
  }
  const body = (await response.json().catch(() => null)) as { message?: unknown } | null
  const reason = typeof body?.message === 'string' ? `: ${body.message.slice(0, 300)}` : '.'
  return new LinkedinRejected(`LinkedIn refused this (${response.status})${reason}`)
}

function withDeadline(signal?: AbortSignal) {
  const timeout = AbortSignal.timeout(TIMEOUT_MS)
  return signal ? AbortSignal.any([signal, timeout]) : timeout
}

const restHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
  'Linkedin-Version': API_VERSION,
  'X-Restli-Protocol-Version': '2.0.0',
})

export function authorizationUrl(settings: LinkedinSettings, state: string): string {
  const url = new URL(`${OAUTH}/authorization`)
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: settings.clientId,
    redirect_uri: settings.redirectUri,
    state,
    scope: LINKEDIN_SCOPES.join(' '),
  })
    .toString()
    .replace(/\+/g, '%20')
  return url.toString()
}

export async function exchangeCode(settings: LinkedinSettings, code: string) {
  const response = await fetch(`${OAUTH}/accessToken`, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: settings.clientId,
      client_secret: settings.clientSecret,
      redirect_uri: settings.redirectUri,
    }),
    signal: withDeadline(),
  })
  if (!response.ok) throw new Error(`LinkedIn token request failed (${response.status}).`)
  const body = (await response.json()) as {
    access_token?: string
    expires_in?: number
    scope?: string
  }
  if (!body.access_token || !body.expires_in) throw new Error('LinkedIn sent no access token.')
  return {
    accessToken: body.access_token,
    expiresAt: new Date(Date.now() + body.expires_in * 1000).toISOString(),
    // LinkedIn separates scopes with commas or spaces.
    canPost: (body.scope ?? '').split(/[\s,]+/).includes('w_member_social'),
  }
}

export async function fetchMember(token: string) {
  const response = await fetch(`${API}/v2/userinfo`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: withDeadline(),
  })
  if (!response.ok) throw new Error(`LinkedIn profile request failed (${response.status}).`)
  const body = (await response.json()) as { sub?: string; name?: string }
  if (!body.sub) throw new Error('LinkedIn sent no member ID.')
  return { memberId: body.sub, name: body.name?.trim() || 'LinkedIn profile' }
}

export const memberUrn = (memberId: string) => `urn:li:person:${memberId}`

/** Returns the image URN to use in a post. */
export async function uploadImage(args: {
  token: string
  owner: string
  file: Buffer
  signal: AbortSignal
}): Promise<string> {
  const start = await fetch(`${API}/rest/images?action=initializeUpload`, {
    method: 'POST',
    headers: restHeaders(args.token),
    body: JSON.stringify({ initializeUploadRequest: { owner: args.owner } }),
    signal: withDeadline(args.signal),
  })
  if (!start.ok) throw await rejection(start)
  const { value } = (await start.json()) as { value?: { uploadUrl?: string; image?: string } }
  if (!value?.uploadUrl || !value.image) throw new Error('LinkedIn sent no upload address.')

  const upload = await fetch(value.uploadUrl, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${args.token}`, 'Content-Type': 'application/octet-stream' },
    body: new Uint8Array(args.file),
    signal: withDeadline(args.signal),
  })
  if (!upload.ok) throw await rejection(upload)
  return value.image
}

function contentBody(content: LinkedinContent) {
  if (content.type === 'article') {
    const { source, title, description, thumbnail } = content
    return { content: { article: { source, title, description, thumbnail } } }
  }
  if (content.type === 'images') {
    const { images } = content
    // LinkedIn takes a single image as media; multiImage needs at least two.
    return { content: images.length === 1 ? { media: images[0] } : { multiImage: { images } } }
  }
  return {}
}

/** Returns the URN of the new post. */
export async function createPost(args: {
  token: string
  author: string
  commentary: string
  visibility: LinkedinVisibility
  content: LinkedinContent
}): Promise<string> {
  let response: Response
  try {
    response = await fetch(`${API}/rest/posts`, {
      method: 'POST',
      headers: restHeaders(args.token),
      body: JSON.stringify({
        author: args.author,
        commentary: args.commentary,
        visibility: args.visibility,
        distribution: {
          feedDistribution: 'MAIN_FEED',
          targetEntities: [],
          thirdPartyDistributionChannels: [],
        },
        ...contentBody(args.content),
        lifecycleState: 'PUBLISHED',
        isReshareDisabledByAuthor: false,
      }),
      signal: withDeadline(),
    })
  } catch {
    throw new LinkedinUnclear('LinkedIn did not answer.')
  }
  if (response.status >= 400 && response.status < 500 && response.status !== 408) {
    throw await rejection(response)
  }
  const urn = response.headers.get('x-restli-id')
  if (!response.ok || !urn) {
    throw new LinkedinUnclear(`LinkedIn’s answer was not clear (${response.status}).`)
  }
  return urn
}
