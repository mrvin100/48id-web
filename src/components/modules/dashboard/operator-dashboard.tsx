'use client'

import { PageHeader } from '@/components/global'
import { getDashboardTitle } from '@/lib/role-utils'
import { UserRole } from '@/types/auth.types'
import { useOperatorUsers, useOperatorTraffic } from '@/hooks/use-operator'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, Activity, Key } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'

export function OperatorDashboardModule({ accountId }: { accountId: string }) {
  const { data: usersData, isLoading: usersLoading } =
    useOperatorUsers(accountId)
  const { data: trafficData, isLoading: trafficLoading } = useOperatorTraffic(
    accountId,
    0,
    1
  )
  const isLoading = usersLoading || trafficLoading

  return (
    <div className="space-y-6">
      <PageHeader
        title={getDashboardTitle(UserRole.OPERATOR)}
        description="Overview of your operator account"
      />
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Users of Your App
            </CardTitle>
            <Users className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl font-bold">
                {usersData?.totalElements ?? 0}
              </div>
            )}
            <p className="text-muted-foreground mt-1 text-xs">
              People your application looked up in 48ID with its API key
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">API Key Calls</CardTitle>
            <Key className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl font-bold">
                {trafficData?.apiKeyCalls?.totalElements ?? 0}
              </div>
            )}
            <p className="text-muted-foreground mt-1 text-xs">
              Calls your application made to 48ID with this account&apos;s key
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Team Changes</CardTitle>
            <Activity className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-2xl font-bold">
                {trafficData?.memberActions?.totalElements ?? 0}
              </div>
            )}
            <p className="text-muted-foreground mt-1 text-xs">
              Changes members made to the API key or the team
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
