'use client'

import {
  Banner,
  Button,
  Link,
  useAllFormFields,
  useAuth,
  useConfig,
  useDocumentInfo,
  useForm,
  useFormProcessing,
} from '@payloadcms/ui'
import { useCallback, useEffect, useId, useState } from 'react'

import { connectionWarning } from '@/lib/linkedin'
import type { ShareRequest, ShareState } from '@/linkedin/share'

type Delivery = ShareState['deliveries'][number]

const POLL_MS = 3000
const selectStyle = { minHeight: '2.5rem', padding: '0 0.5rem' }
const statusLabels: Record<Delivery['status'], string> = {
  sending: 'Sending…',
  published: 'Published',
  failed: 'Failed',
  check: 'Check needed',
}

function DeliveryLine({ delivery }: { delivery: Delivery }) {
  return (
    <li style={{ marginBottom: '0.5rem' }}>
      <strong>{statusLabels[delivery.status]}</strong> · {delivery.accountName} ·{' '}
      {delivery.visibility === 'PUBLIC' ? 'Anyone' : 'Connections only'}
      {delivery.url ? (
        <>
          {' · '}
          <a href={delivery.url} target="_blank" rel="noreferrer">
            Open on LinkedIn
          </a>
        </>
      ) : null}
      {delivery.status === 'failed' && delivery.error ? <div>{delivery.error}</div> : null}
      {delivery.status === 'check' ? (
        <div>
          LinkedIn’s answer did not arrive, so the post may be there. Look at the profile first. If
          it is there, paste its address in LinkedIn post address below.
        </div>
      ) : null}
    </li>
  )
}

export function LinkedinShareField() {
  const { id } = useDocumentInfo()
  const { config } = useConfig()
  const { permissions } = useAuth()
  const { submit } = useForm()
  const processing = useFormProcessing()
  const [fields, dispatchFields] = useAllFormFields()
  const [state, setState] = useState<ShareState | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [accountId, setAccountId] = useState<number | null>(null)
  const [visibility, setVisibility] = useState<ShareRequest['visibility']>('PUBLIC')
  const [confirmedMissing, setConfirmedMissing] = useState(false)
  const inputId = useId()
  const grants = permissions?.collections?.['linkedin-posts']
  const canSave = id ? grants?.update : grants?.create

  const load = useCallback(async () => {
    try {
      const query = id ? `?post=${id}` : ''
      const response = await fetch(`${config.routes.api}/linkedin/share${query}`)
      if (!response.ok) throw new Error(String(response.status))
      setState((await response.json()) as ShareState)
      setLoadFailed(false)
    } catch {
      setLoadFailed(true)
    }
  }, [config.routes.api, id])

  useEffect(() => {
    void load()
  }, [load])

  const sending = state?.deliveries.some(({ status }) => status === 'sending') ?? false
  useEffect(() => {
    if (!sending) return
    const timer = setInterval(() => void load(), POLL_MS)
    return () => clearInterval(timer)
  }, [sending, load])

  const [wasSending, setWasSending] = useState(false)
  useEffect(() => {
    if (sending) {
      setWasSending(true)
      return
    }
    if (!wasSending) return
    setWasSending(false)
    const url = state?.deliveries.find(
      (delivery) => delivery.status === 'published' && delivery.visibility === 'PUBLIC',
    )?.url
    if (url && !fields.linkedinUrl?.value) {
      dispatchFields({
        type: 'UPDATE',
        path: 'linkedinUrl',
        value: url,
        initialValue: url,
        valid: true,
      })
    }
  }, [sending, wasSending, state, fields.linkedinUrl?.value, dispatchFields])

  if (!canSave) return null

  const accountsHref = `${config.routes.admin}/collections/linkedin-accounts`
  const account =
    state?.accounts.find((item) => item.id === accountId) ??
    state?.accounts.find((item) => !connectionWarning(item.expiresAt)) ??
    state?.accounts[0]
  const last = state?.deliveries.find((delivery) => delivery.account === account?.id)
  const warning = account ? connectionWarning(account.expiresAt) : null
  const expired = account ? new Date(account.expiresAt).getTime() <= Date.now() : false
  const needsCheck = last?.status === 'check'
  const blocked =
    processing ||
    expired ||
    last?.status === 'sending' ||
    last?.status === 'published' ||
    (needsCheck && !confirmedMissing)

  async function send() {
    if (!account || blocked) return
    const share: ShareRequest = { account: account.id, visibility, confirmedMissing }
    await submit({ overrides: { share } })
    setConfirmedMissing(false)
    await load()
  }

  return (
    <div className="field-type">
      <h3 style={{ marginBottom: '0.5rem' }}>Post to LinkedIn</h3>
      {loadFailed ? (
        <Banner type="error">The LinkedIn status could not be loaded. Reload the page.</Banner>
      ) : null}
      {state?.deliveries.length ? (
        <ul aria-live="polite" style={{ listStyle: 'none', padding: 0 }}>
          {state.deliveries.map((delivery) => (
            <DeliveryLine key={delivery.id} delivery={delivery} />
          ))}
        </ul>
      ) : null}
      {state && !account ? (
        <p>
          No LinkedIn profile is connected. <Link href={accountsHref}>Connect one</Link> to send
          posts from here.
        </p>
      ) : null}
      {account ? (
        <>
          {warning ? (
            <Banner type="error">
              {account.name}: {warning} <Link href={accountsHref}>Open LinkedIn accounts</Link>
            </Banner>
          ) : null}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'end' }}>
            <label htmlFor={`${inputId}-account`}>
              <span style={{ display: 'block' }}>Profile</span>
              <select
                id={`${inputId}-account`}
                style={selectStyle}
                value={account.id}
                onChange={(event) => {
                  setAccountId(Number(event.target.value))
                  setConfirmedMissing(false)
                }}
              >
                {state?.accounts.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor={`${inputId}-visibility`}>
              <span style={{ display: 'block' }}>Who can see it</span>
              <select
                id={`${inputId}-visibility`}
                style={selectStyle}
                value={visibility}
                onChange={(event) => setVisibility(event.target.value as typeof visibility)}
              >
                <option value="PUBLIC">Anyone</option>
                <option value="CONNECTIONS">Connections only</option>
              </select>
            </label>
            <Button type="button" margin={false} disabled={blocked} onClick={() => void send()}>
              {last?.status === 'failed' || needsCheck ? 'Save and send again' : 'Save and post'}
            </Button>
          </div>
          {needsCheck ? (
            <label style={{ display: 'block', marginTop: '0.75rem' }}>
              <input
                type="checkbox"
                checked={confirmedMissing}
                onChange={(event) => setConfirmedMissing(event.target.checked)}
              />{' '}
              I looked on LinkedIn and the post is not there.
            </label>
          ) : null}
          <p style={{ marginTop: '0.75rem' }}>
            Later changes here do not change the post on LinkedIn.
          </p>
        </>
      ) : null}
    </div>
  )
}
