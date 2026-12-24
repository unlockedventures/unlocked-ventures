// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createPost, LinkedinRejected, LinkedinUnclear } from '@/linkedin/api'
import { toCommentary } from '@/linkedin/commentary'
import { linkedinSettings } from '@/linkedin/settings'
import { decryptToken, encryptToken } from '@/linkedin/token-crypto'
import { connectionWarning } from '@/lib/linkedin'

beforeEach(() => vi.stubEnv('LINKEDIN_TOKEN_KEY', 'ab'.repeat(32)))
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('post text', () => {
  it('escapes LinkedIn markup and keeps line breaks', () => {
    expect(toCommentary('Hi (all)\n* a_b @x [y] {z} <q> ~ | \\')).toBe(
      'Hi \\(all\\)\n\\* a\\_b \\@x \\[y\\] \\{z\\} \\<q\\> \\~ \\| \\\\',
    )
  })
  it('keeps hashtags clickable, in Bengali too, but not numbers or address fragments', () => {
    expect(toCommentary('#AI_2026 #বাংলাদেশ #1 https://a.com/p#top')).toBe(
      '{hashtag|\\#|AI\\_2026} {hashtag|\\#|বাংলাদেশ} \\#1 https://a.com/p\\#top',
    )
  })
})

describe('stored tokens', () => {
  it('decrypts only for the same member and unchanged data', () => {
    const stored = encryptToken('secret-token', 'member-1')
    expect(stored).not.toContain('secret-token')
    expect(decryptToken(stored, 'member-1')).toBe('secret-token')
    expect(() => decryptToken(stored, 'member-2')).toThrow()
    expect(() => decryptToken(`${stored.slice(0, -2)}AA`, 'member-1')).toThrow()
  })
  it('treats a malformed key as not configured', () => {
    vi.stubEnv('LINKEDIN_CLIENT_ID', 'id')
    vi.stubEnv('LINKEDIN_CLIENT_SECRET', 'secret')
    vi.stubEnv('LINKEDIN_REDIRECT_URI', 'http://localhost:3000/api/linkedin/callback')
    expect(linkedinSettings()).not.toBeNull()
    vi.stubEnv('LINKEDIN_TOKEN_KEY', 'short')
    expect(linkedinSettings()).toBeNull()
  })
})

describe('LinkedIn answers', () => {
  const send = () =>
    createPost({
      token: 't',
      author: 'urn:li:person:1',
      commentary: 'x',
      visibility: 'PUBLIC',
      content: { type: 'none' },
    })

  it.each([
    ['a refusal', () => Response.json({ message: 'Bad text' }, { status: 422 }), LinkedinRejected],
    ['a server error', () => new Response(null, { status: 502 }), LinkedinUnclear],
    ['success without an ID', () => new Response(null, { status: 201 }), LinkedinUnclear],
    ['a lost connection', () => Promise.reject(new TypeError('fetch failed')), LinkedinUnclear],
  ])('separates %s', async (_, answer, error) => {
    vi.stubGlobal('fetch', vi.fn(answer))
    await expect(send()).rejects.toBeInstanceOf(error)
  })
})

it('warns in the last seven days of a connection', () => {
  const now = Date.parse('2026-12-21T00:00:00Z')
  expect(connectionWarning('2027-01-10T00:00:00Z', now)).toBeNull()
  expect(connectionWarning('2026-12-24T00:00:00Z', now)).toContain('3 days')
  expect(connectionWarning('2026-12-20T00:00:00Z', now)).toContain('expired')
})
