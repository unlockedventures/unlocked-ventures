export type LinkedinSettings = {
  clientId: string
  clientSecret: string
  redirectUri: string
}

/** Null when a value is missing or unusable, so the rest of the site runs without LinkedIn. */
export function linkedinSettings(): LinkedinSettings | null {
  const clientId = process.env.LINKEDIN_CLIENT_ID?.trim()
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET?.trim()
  const redirectUri = process.env.LINKEDIN_REDIRECT_URI?.trim()
  if (!clientId || !clientSecret || !redirectUri || !URL.canParse(redirectUri) || !tokenKey()) {
    return null
  }
  return { clientId, clientSecret, redirectUri }
}

/** 32-byte key written as 64 hexadecimal characters. */
export function tokenKey(): Buffer | null {
  const value = process.env.LINKEDIN_TOKEN_KEY?.trim() ?? ''
  return /^[0-9a-f]{64}$/i.test(value) ? Buffer.from(value, 'hex') : null
}
