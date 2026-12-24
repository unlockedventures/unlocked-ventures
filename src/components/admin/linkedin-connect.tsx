'use client'

import { Banner, Button, useAuth, useConfig, useListQuery } from '@payloadcms/ui'
import { useSearchParams } from 'next/navigation'

import { connectionWarning } from '@/lib/linkedin'
import type { ConnectResult } from '@/linkedin/connect'

const messages: Record<ConnectResult, { type: 'success' | 'error'; text: string }> = {
  connected: { type: 'success', text: 'Connected. You can now send posts to this profile.' },
  cancelled: { type: 'error', text: 'Nothing was connected: LinkedIn sign-in was cancelled.' },
  denied: { type: 'error', text: 'You need permission to write LinkedIn posts to connect.' },
  failed: { type: 'error', text: 'LinkedIn could not be connected. Try again.' },
  'not-configured': {
    type: 'error',
    text: 'LinkedIn is not set up on this server. It needs LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET, LINKEDIN_REDIRECT_URI and LINKEDIN_TOKEN_KEY.',
  },
}

export function LinkedinConnect() {
  const { config } = useConfig()
  const { permissions } = useAuth()
  const { data } = useListQuery()
  const result = useSearchParams().get('linkedin')
  const message = result && result in messages ? messages[result as ConnectResult] : null
  const posts = permissions?.collections?.['linkedin-posts']
  const warnings = (data?.docs ?? []).flatMap(({ id, name, expiresAt }) => {
    const warning = connectionWarning(expiresAt)
    return warning ? [{ id, text: `${name}: ${warning}` }] : []
  })

  return (
    <div style={{ marginBottom: '1.5rem' }}>
      {message ? <Banner type={message.type}>{message.text}</Banner> : null}
      {warnings.map(({ id, text }) => (
        <Banner key={id} type="error">
          {text}
        </Banner>
      ))}
      {posts?.create || posts?.update ? (
        <Button el="anchor" url={`${config.routes.api}/linkedin/connect`} margin={false}>
          Connect LinkedIn profile
        </Button>
      ) : null}
    </div>
  )
}
