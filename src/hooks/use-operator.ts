/**
 * Operator Hooks — all account-scoped per backend contract.
 */

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { operatorApi, type SignInAppInput } from '@/lib/api/operator'
import { operatorKeys } from '@/lib/query-keys'

export function useOperatorAccounts() {
  return useQuery({
    queryKey: operatorKeys.accounts(),
    queryFn: operatorApi.getAccounts,
    staleTime: 2 * 60 * 1000,
  })
}

export function useCreateOperatorAccount() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: operatorApi.createAccount,
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: operatorKeys.accounts() }),
  })
}

export function useDeleteOperatorAccount() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (accountId: string) => operatorApi.deleteAccount(accountId),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: operatorKeys.accounts() }),
  })
}

export function useOperatorMembers(accountId: string) {
  return useQuery({
    queryKey: operatorKeys.members(accountId),
    queryFn: () => operatorApi.getMembers(accountId),
    staleTime: 60 * 1000,
    enabled: !!accountId,
  })
}

export function useInviteOperatorMember(accountId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (matricule: string) =>
      operatorApi.inviteMember(accountId, matricule),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: operatorKeys.members(accountId) })
      qc.invalidateQueries({ queryKey: operatorKeys.accounts() })
    },
  })
}

export function useRemoveOperatorMember(accountId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (memberId: string) =>
      operatorApi.removeMember(accountId, memberId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: operatorKeys.members(accountId) })
      qc.invalidateQueries({ queryKey: operatorKeys.accounts() })
    },
  })
}

export function useAcceptOperatorInvite() {
  return useMutation({
    mutationFn: (token: string) => operatorApi.acceptOperatorInvite(token),
  })
}

export function useOperatorUsers(
  accountId: string,
  params?: { page?: number; size?: number }
) {
  return useQuery({
    queryKey: operatorKeys.users(accountId),
    queryFn: () => operatorApi.getUsers(accountId, params),
    staleTime: 2 * 60 * 1000,
    enabled: !!accountId,
  })
}

export function useOperatorAuditLog(
  accountId: string,
  params?: Parameters<typeof operatorApi.getAuditLog>[1]
) {
  return useQuery({
    queryKey: [...operatorKeys.auditLog(accountId), params],
    placeholderData: keepPreviousData,
    queryFn: () => operatorApi.getAuditLog(accountId, params),
    staleTime: 2 * 60 * 1000,
    enabled: !!accountId,
  })
}

export const OPERATOR_TRAFFIC_PAGE_SIZE = 20

export function useOperatorTraffic(
  accountId: string,
  page = 0,
  size = OPERATOR_TRAFFIC_PAGE_SIZE
) {
  return useQuery({
    queryKey: operatorKeys.trafficPage(accountId, page, size),
    queryFn: () => operatorApi.getTraffic(accountId, { page, size }),
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
    refetchIntervalInBackground: true,
    enabled: !!accountId,
  })
}

export function useOperatorApiKey(accountId: string) {
  return useQuery({
    queryKey: operatorKeys.apiKey(accountId),
    queryFn: () => operatorApi.getApiKey(accountId),
    staleTime: 5 * 60 * 1000,
    enabled: !!accountId,
  })
}

export function useCreateApiKey(accountId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { applicationName: string; description?: string }) =>
      operatorApi.createApiKey(accountId, body),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: operatorKeys.apiKey(accountId) }),
  })
}

export function useRotateApiKey(accountId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => operatorApi.rotateApiKey(accountId),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: operatorKeys.apiKey(accountId) }),
  })
}

export function useDeleteApiKey(accountId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => operatorApi.deleteApiKey(accountId),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: operatorKeys.apiKey(accountId) }),
  })
}

// ── Sign-in apps ───────────────────────────────────────────────────────────

export function useSignInApps(accountId: string) {
  return useQuery({
    queryKey: operatorKeys.signInApps(accountId),
    queryFn: () => operatorApi.getSignInApps(accountId),
    enabled: !!accountId,
  })
}

function useSignInAppMutation<TVariables, TResult>(
  accountId: string,
  mutationFn: (variables: TVariables) => Promise<TResult>
) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: operatorKeys.signInApps(accountId) }),
  })
}

export function useCreateSignInApp(accountId: string) {
  return useSignInAppMutation(accountId, (body: SignInAppInput) =>
    operatorApi.createSignInApp(accountId, body)
  )
}

export function useUpdateSignInApp(accountId: string) {
  return useSignInAppMutation(
    accountId,
    ({ appId, body }: { appId: string; body: SignInAppInput }) =>
      operatorApi.updateSignInApp(accountId, appId, body)
  )
}

export function useRotateSignInAppSecret(accountId: string) {
  return useSignInAppMutation(accountId, (appId: string) =>
    operatorApi.rotateSignInAppSecret(accountId, appId)
  )
}

export function useSetSignInAppEnabled(accountId: string) {
  return useSignInAppMutation(
    accountId,
    ({ appId, enabled }: { appId: string; enabled: boolean }) =>
      operatorApi.setSignInAppEnabled(accountId, appId, enabled)
  )
}

export function useDeleteSignInApp(accountId: string) {
  return useSignInAppMutation(accountId, (appId: string) =>
    operatorApi.deleteSignInApp(accountId, appId)
  )
}
