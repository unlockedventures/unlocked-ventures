'use client'

import { useRowLabel } from '@payloadcms/ui'

import { homeSectionLabel, type HomeSectionRow } from '@/lib/home-sections'

export function HomeSectionRowLabel() {
  const { data, rowNumber } = useRowLabel<HomeSectionRow>()
  const position = String((rowNumber ?? 0) + 1).padStart(2, '0')
  const label = homeSectionLabel(data?.section) ?? 'Choose a section'
  const hidden = data?.enabled === false ? ' (hidden)' : ''
  return <span>{`${position}. ${label}${hidden}`}</span>
}
