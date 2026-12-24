import { describe, expect, it } from 'vitest'

import { isWebAddress, parseLinkedinPost } from '@/lib/linkedin'

const id = '7123456789012345678'
const site = 'https://www.linkedin.com'

describe('parseLinkedinPost', () => {
  it.each([
    [`${site}/posts/acme_big-news-activity-${id}-aB3d?utm_source=share&rcm=x`, 'activity'],
    [`${site}/posts/acme_news-share-${id}-aB3d/`, 'share'],
    [`https://bd.linkedin.com/posts/acme_news-ugcPost-${id}-aB3d`, 'ugcPost'],
    [`${site}/feed/update/urn:li:activity:${id}/`, 'activity'],
    [`${site}/feed/update/urn%3Ali%3Ashare%3A${id}`, 'share'],
    [
      `<iframe src="${site}/embed/feed/update/urn:li:share:${id}?collapsed=1" height="500"></iframe>`,
      'share',
    ],
  ])('reads %s', (input, type) => {
    expect(parseLinkedinPost(input)).toEqual({
      url: `${site}/feed/update/urn:li:${type}:${id}/`,
      embedSrc: `${site}/embed/feed/update/urn:li:${type}:${id}`,
    })
  })

  it.each([
    '',
    'not a link',
    'https://example.com/x',
    `https://evil-linkedin.com/feed/update/urn:li:share:${id}`,
    `https://linkedin.com.evil.com/feed/update/urn:li:share:${id}`,
    `javascript://www.linkedin.com/feed/update/urn:li:share:${id}`,
    `${site}/company/unlocked-ventures`,
    `${site}/posts/%E0%A4%A`,
  ])('rejects %s', (input) => {
    expect(parseLinkedinPost(input)).toBeNull()
  })
})

it('accepts only http and https article addresses', () => {
  expect(isWebAddress('https://example.com/a')).toBe(true)
  expect(isWebAddress('javascript:alert(1)')).toBe(false)
  expect(isWebAddress('example.com')).toBe(false)
})
