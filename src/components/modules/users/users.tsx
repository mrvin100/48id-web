'use client'

/**
 * Users Module Component
 *
 * User management interface for the 48ID Admin Portal.
 * Provides user listing, search, and management capabilities.
 *
 * Requirements: WEB-04-01, WEB-04-02
 */

import { useEffect, useState } from 'react'
import { PageHeader } from '@/components/global'
import { DataTable, type UserListFilters } from './data-table'
import { columns } from './columns'
import { UserDetailSheet } from './user-detail-sheet'
import { AddUserDialog } from './add-user-dialog'
import { useUserManagement } from '@/hooks/use-users'
import { User } from '@/types/auth.types'

export function UsersModule() {
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [filters, setFilters] = useState<UserListFilters>({
    search: '',
    status: '',
    role: '',
    batch: '',
  })
  // Typing in search or batch waits 300 ms before asking the backend.
  const [typed, setTyped] = useState({ search: '', batch: '' })
  useEffect(() => {
    const id = setTimeout(
      () => setTyped({ search: filters.search.trim(), batch: filters.batch }),
      300
    )
    return () => clearTimeout(id)
  }, [filters.search, filters.batch])
  const { users, totalUsers, totalPages, isLoading, isError, error } =
    useUserManagement({
      page,
      size: pageSize,
      status: filters.status || undefined,
      role: filters.role || undefined,
      batch: typed.batch || undefined,
      search: typed.search || undefined,
    })

  const handleViewDetails = (user: User) => {
    setSelectedUser(user)
    setSheetOpen(true)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _handleEditUser = (user: User) => {
    setSelectedUser(user)
    setSheetOpen(true)
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Users"
          description="Manage user accounts and permissions"
        />
        <div className="flex h-64 items-center justify-center">
          <div className="text-muted-foreground">Loading users...</div>
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Users"
          description="Manage user accounts and permissions"
        />
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <div className="text-destructive mb-2">Error loading users</div>
            <div className="text-muted-foreground text-sm">
              {error?.message || 'Failed to load users'}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description={`Manage user accounts and permissions • ${totalUsers} total users`}
      >
        <AddUserDialog />
      </PageHeader>

      <DataTable
        columns={columns({ onViewDetails: handleViewDetails })}
        data={users}
        onRowClick={handleViewDetails}
        pageIndex={page}
        pageSize={pageSize}
        pageCount={totalPages}
        onPageChange={setPage}
        onPageSizeChange={size => {
          setPageSize(size)
          setPage(0)
        }}
        filters={filters}
        onFiltersChange={next => {
          setFilters(next)
          setPage(0)
        }}
      />

      <UserDetailSheet
        user={selectedUser}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
      />
    </div>
  )
}
