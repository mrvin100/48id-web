/**
 * Provisioning Hooks
 *
 * TanStack Query hooks for CSV bulk import operations.
 * Provides template download and file upload functionality.
 */

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { provisioningApi } from '@/lib/api/provisioning'
import { usersKeys } from '@/lib/query-keys'
import { CSV_TEMPLATE_FILENAME } from '@/lib/validations'

/**
 * Hook to download CSV import template
 */
export function useDownloadTemplate() {
  return useMutation({
    mutationFn: async () => {
      const blob = await provisioningApi.downloadTemplate()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = CSV_TEMPLATE_FILENAME
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    },
  })
}

/**
 * Hook to import users from CSV file
 */
export function useImportUsers() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ file, sendEmail }: { file: File; sendEmail: boolean }) =>
      provisioningApi.importUsers(file, sendEmail),
    onSuccess: () => {
      // Invalidate users list to refresh after import
      queryClient.invalidateQueries({ queryKey: usersKeys.all })
    },
  })
}

/**
 * Composed hook for provisioning operations
 */
export function useProvisioning() {
  const importMutation = useImportUsers()

  return {
    importUsers: importMutation.mutateAsync,
    isImporting: importMutation.isPending,
    importError: importMutation.error,
    importData: importMutation.data,
  }
}
