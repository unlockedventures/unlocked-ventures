import type { Payload } from 'payload'

import {
  createPost,
  LinkedinRejected,
  LinkedinUnclear,
  memberUrn,
  uploadImage,
  type LinkedinContent,
} from '@/linkedin/api'
import { toCommentary } from '@/linkedin/commentary'
import { pictureForLinkedin } from '@/linkedin/picture'
import { decryptToken } from '@/linkedin/token-crypto'
import type { LinkedinDelivery, LinkedinPost, Media } from '@/payload-types'

/** Pictures must be ready within this time, well before an attempt counts as abandoned. */
const PREPARE_MS = 5 * 60_000

export const postAddress = (urn: string) => `https://www.linkedin.com/feed/update/${urn}/`

async function prepareContent(
  payload: Payload,
  post: LinkedinPost,
  token: string,
  owner: string,
): Promise<LinkedinContent> {
  const signal = AbortSignal.timeout(PREPARE_MS)
  const send = async (media: number | Media) => {
    if (typeof media === 'number' || !media.filename) {
      throw new LinkedinRejected('A picture of this post is missing from the library.')
    }
    const file = await pictureForLinkedin(payload, media.filename)
    const id = await uploadImage({ token, owner, file, signal })
    return { id, altText: media.alt?.slice(0, 4086) || undefined }
  }

  if (post.attachment === 'images') {
    const images = []
    for (const image of post.images ?? []) images.push(await send(image))
    if (images.length === 0) throw new LinkedinRejected('This post has no pictures.')
    return { type: 'images', images }
  }
  if (post.attachment === 'article' && post.articleUrl && post.articleTitle) {
    return {
      type: 'article',
      source: post.articleUrl.trim(),
      title: post.articleTitle.trim(),
      description: post.articleDescription?.trim() || undefined,
      thumbnail: post.articleImage ? (await send(post.articleImage)).id : undefined,
    }
  }
  return { type: 'none' }
}

async function send(payload: Payload, delivery: LinkedinDelivery, post: LinkedinPost) {
  const { docs } = await payload.find({
    collection: 'linkedin-accounts',
    where: { memberId: { equals: delivery.memberId } },
    limit: 1,
    depth: 0,
    showHiddenFields: true,
  })
  if (!docs[0]) throw new LinkedinRejected('This LinkedIn profile was disconnected.')

  const token = decryptToken(docs[0].accessToken, delivery.memberId)
  const author = memberUrn(delivery.memberId)
  const content = await prepareContent(payload, post, token, author)
  return createPost({
    token,
    author,
    commentary: toCommentary((post.text ?? '').trim()),
    visibility: delivery.visibility,
    content,
  })
}

/** Sends one recorded attempt. Never throws; the result is stored on the attempt. */
export async function deliver(payload: Payload, deliveryId: number): Promise<void> {
  try {
    // Missing when the save that recorded this attempt was rolled back.
    const delivery = await payload.findByID({
      collection: 'linkedin-deliveries',
      id: deliveryId,
      depth: 0,
      disableErrors: true,
    })
    if (!delivery || delivery.status !== 'sending' || typeof delivery.post !== 'number') return
    const post = await payload.findByID({
      collection: 'linkedin-posts',
      id: delivery.post,
      depth: 1,
      disableErrors: true,
    })
    if (!post) return

    const record = (data: Partial<LinkedinDelivery>) =>
      payload.update({ collection: 'linkedin-deliveries', id: deliveryId, data, depth: 0 })

    let urn: string
    try {
      urn = await send(payload, delivery, post)
    } catch (err) {
      payload.logger.error({ err, delivery: deliveryId }, 'LinkedIn send failed')
      const known = err instanceof LinkedinRejected || err instanceof LinkedinUnclear
      await record({
        // Anything else failed before the post was created, so it is safe to send again.
        status: err instanceof LinkedinUnclear ? 'check' : 'failed',
        error: known ? err.message : 'The post could not be prepared for LinkedIn. Try again.',
      })
      return
    }

    await record({ status: 'published', urn })
    if (delivery.visibility === 'PUBLIC' && !post.linkedinUrl) {
      await payload.update({
        collection: 'linkedin-posts',
        id: post.id,
        data: { linkedinUrl: postAddress(urn) },
        depth: 0,
      })
    }
  } catch (err) {
    // The attempt stays "sending" and turns into "check needed" on its own.
    payload.logger.error({ err, delivery: deliveryId }, 'LinkedIn send could not be recorded')
  }
}
