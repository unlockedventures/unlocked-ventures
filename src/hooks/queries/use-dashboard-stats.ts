'use client'

import { useAuth } from '@payloadcms/ui'
import { useQuery } from '@tanstack/react-query'

import type { DashboardCollectionSlug } from '@/admin/dashboard-collections'

export type DashboardStats = Partial<Record<DashboardCollectionSlug, number>>

async function fetchDashboardStats(): Promise<DashboardStats> {
  const response = await fetch('/api/dashboard/stats', {
    credentials: 'same-origin',
  })

  if (!response.ok) {
    throw new Error('Failed to fetch dashboard statistics')
  }

  return response.json()
}

export function useDashboardStats() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['dashboard', 'stats', user?.id],
    enabled: Boolean(user),
    queryFn: fetchDashboardStats,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: true,
  })
}
