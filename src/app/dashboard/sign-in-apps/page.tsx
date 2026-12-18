import { OperatorSignInAppsPage } from '@/components/modules/operator'
import { AccessDeniedModule } from '@/components/modules/auth'

export default async function SignInAppsPage({
  searchParams,
}: {
  searchParams: Promise<{ accountId?: string; isOwner?: string }>
}) {
  const { accountId, isOwner } = await searchParams

  // Sign-in apps belong to an operator account, picked in operator mode.
  if (!accountId) return <AccessDeniedModule />

  return (
    <OperatorSignInAppsPage
      accountId={accountId}
      isOwner={isOwner === 'true'}
    />
  )
}
