import { after } from 'next/server'
import {
  APIError,
  type CollectionAfterChangeHook,
  type CollectionBeforeChangeHook,
  type PayloadHandler,
  type PayloadRequest,
} from 'payload'

import { hasPermission, resolvePrincipal } from '@/access/rbac'
import { deliver, postAddress } from '@/linkedin/deliver'
import type { LinkedinDelivery, LinkedinPost } from '@/payload-types'

/** An attempt still sending after this long was cut off, for example by a restart. */
const STALE_MS = 10 * 60_000
const CONTEXT_KEY = 'linkedinShare'

export type ShareRequest = {
  account: number
  visibility: 'PUBLIC' | 'CONNECTIONS'
  /** The editor looked on LinkedIn and the unclear post is not there. */
  confirmedMissing?: boolean
}

export type ShareState = {
  accounts: { id: number; name: string; expiresAt: string }[]
  deliveries: {
    id: number
    account: number | null
    accountName: string
    status: LinkedinDelivery['status']
    visibility: LinkedinDelivery['visibility']
    url: string | null
    error: string | null
  }[]
}

/** The message reaches the editor; the save is rolled back. */
const refuse = (message: string, status: number) => new APIError(message, status, null, true)

function readShare(value: unknown): ShareRequest | null {
  if (value === undefined || value === null) return null
  const { account, visibility, confirmedMissing } = value as Partial<ShareRequest>
  if (
    typeof account !== 'number' ||
    !Number.isInteger(account) ||
    (visibility !== 'PUBLIC' && visibility !== 'CONNECTIONS')
  ) {
    throw refuse('Choose a LinkedIn profile and who can see the post.', 400)
  }
  return { account, visibility, confirmedMissing: confirmedMissing === true }
}

function currentStatus(delivery: LinkedinDelivery): LinkedinDelivery['status'] {
  const stale = Date.now() - new Date(delivery.createdAt).getTime() > STALE_MS
  return delivery.status === 'sending' && stale ? 'check' : delivery.status
}

async function ownAccounts(req: PayloadRequest) {
  const principal = await resolvePrincipal(req)
  if (!principal) return []
  const { docs } = await req.payload.find({
    collection: 'linkedin-accounts',
    where: { owner: { equals: principal.user.id } },
    depth: 0,
    pagination: false,
    sort: 'name',
    showHiddenFields: true,
    req,
  })
  return docs
}

/** The form sends `share` with the save. It is a request, not content, so it is never stored. */
export const takeShareRequest: CollectionBeforeChangeHook = ({ data, context }) => {
  context[CONTEXT_KEY] = readShare(data.share)
  delete data.share
  return data
}

export const sharePost: CollectionAfterChangeHook<LinkedinPost> = async ({ doc, req, context }) => {
  const share = context[CONTEXT_KEY] as ShareRequest | null | undefined
  context[CONTEXT_KEY] = null
  if (!share) return doc
  if (doc.kind !== 'written') throw refuse('This post is already on LinkedIn.', 400)

  const account = (await ownAccounts(req)).find(({ id }) => id === share.account)
  if (!account) throw refuse('You can only post to a LinkedIn profile you connected.', 403)
  if (new Date(account.expiresAt).getTime() <= Date.now()) {
    throw refuse('The LinkedIn connection has expired. Connect the profile again.', 400)
  }

  const { docs } = await req.payload.find({
    collection: 'linkedin-deliveries',
    where: { post: { equals: doc.id }, memberId: { equals: account.memberId } },
    sort: '-attempt',
    limit: 1,
    depth: 0,
    req,
  })
  const last = docs[0]
  const status = last && currentStatus(last)
  if (status === 'published') throw refuse('This post is already on that LinkedIn profile.', 409)
  if (status === 'sending') throw refuse('This post is already being sent to LinkedIn.', 409)
  if (status === 'check' && !share.confirmedMissing) {
    throw refuse('Look on LinkedIn first: the last send may have worked.', 409)
  }

  const attempt = (last?.attempt ?? 0) + 1
  let delivery: LinkedinDelivery
  try {
    delivery = await req.payload.create({
      collection: 'linkedin-deliveries',
      data: {
        key: `${doc.id}:${account.memberId}:${attempt}`,
        post: doc.id,
        memberId: account.memberId,
        accountName: account.name,
        attempt,
        visibility: share.visibility,
        status: 'sending',
      },
      depth: 0,
      req,
    })
  } catch (err) {
    // Usually the unique key: another save started the same attempt a moment earlier.
    req.payload.logger.error({ err, post: doc.id }, 'LinkedIn send not started')
    throw refuse('The post was not sent. It may already be on its way; reload the page.', 409)
  }

  // Runs once the response is sent, when the save and this attempt are committed.
  after(() => deliver(req.payload, delivery.id))
  return doc
}

/** Own profiles, plus the latest attempt per profile when `?post=` is given. */
export const shareStateHandler: PayloadHandler = async (req) => {
  if (!(await hasPermission(req, 'linkedin-posts', 'read'))) {
    return Response.json({ error: 'You cannot read LinkedIn posts.' }, { status: 403 })
  }
  const accounts = await ownAccounts(req)
  const postId = Number(req.searchParams.get('post'))
  const attempts =
    Number.isInteger(postId) && postId > 0
      ? (
          await req.payload.find({
            collection: 'linkedin-deliveries',
            where: { post: { equals: postId } },
            sort: '-attempt',
            pagination: false,
            depth: 0,
            req,
          })
        ).docs
      : []
  const latest = attempts.filter(
    (row, index) => attempts.findIndex((other) => other.memberId === row.memberId) === index,
  )

  const state: ShareState = {
    accounts: accounts.map(({ id, name, expiresAt }) => ({ id, name, expiresAt })),
    deliveries: latest.map((row) => ({
      id: row.id,
      account: accounts.find((account) => account.memberId === row.memberId)?.id ?? null,
      accountName: row.accountName,
      status: currentStatus(row),
      visibility: row.visibility,
      url: row.urn ? postAddress(row.urn) : null,
      error: row.error ?? null,
    })),
  }
  return Response.json(state, { headers: { 'Cache-Control': 'private, no-store' } })
}
