import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

import { tokenKey } from '@/linkedin/settings'

const VERSION = 'v1'

function requireKey() {
  const key = tokenKey()
  if (!key) throw new Error('LINKEDIN_TOKEN_KEY must be 64 hexadecimal characters.')
  return key
}

/** The member ID is authenticated too, so a token copied onto another row does not decrypt. */
export function encryptToken(token: string, memberId: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', requireKey(), iv)
  cipher.setAAD(Buffer.from(memberId))
  const data = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()])
  return [
    VERSION,
    ...[iv, cipher.getAuthTag(), data].map((part) => part.toString('base64url')),
  ].join('.')
}

export function decryptToken(value: string, memberId: string): string {
  const [version, iv, tag, data] = value.split('.')
  if (version !== VERSION || !iv || !tag || !data) throw new Error('Unknown token format.')
  const decipher = createDecipheriv('aes-256-gcm', requireKey(), Buffer.from(iv, 'base64url'), {
    authTagLength: 16,
  })
  decipher.setAAD(Buffer.from(memberId))
  decipher.setAuthTag(Buffer.from(tag, 'base64url'))
  return Buffer.concat([
    decipher.update(Buffer.from(data, 'base64url')),
    decipher.final(),
  ]).toString('utf8')
}
