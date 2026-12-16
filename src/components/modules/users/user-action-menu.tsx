'use client'

/**
 * User Action Menu Component
 *
 * Row-level action dropdown menu for user operations.
 * Admin actions: password reset, suspend or reactivate, unlock after failed
 * logins, and switching between the STUDENT and ADMIN roles. Soft delete is not
 * offered separately: on the backend it is the same as suspending.
 *
 * Note: View Details and Edit Profile are accessed by clicking the row
 * Requirements: WEB-04-05
 */

import { useState } from 'react'
import {
  MoreHorizontal,
  KeyRound,
  Lock,
  LockOpen,
  ShieldCheck,
} from 'lucide-react'
import { User } from '@/types/auth.types'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { toast } from 'sonner'
import { readBffError } from '@/lib/bff/errors'
import {
  useForcePasswordReset,
  useChangeUserStatus,
  useChangeUserRole,
  useUnlockUser,
} from '@/hooks/use-users'
import { useAuthStore } from '@/stores/auth-store'
import { hasAdminRole } from '@/lib/role-utils'

interface UserActionMenuProps {
  user: User
}

export function UserActionMenu({ user }: UserActionMenuProps) {
  const [showPasswordResetDialog, setShowPasswordResetDialog] = useState(false)
  const [showSuspendDialog, setShowSuspendDialog] = useState(false)

  const [showRoleDialog, setShowRoleDialog] = useState(false)
  const [showUnlockDialog, setShowUnlockDialog] = useState(false)

  const forcePasswordReset = useForcePasswordReset()
  const changeStatus = useChangeUserStatus()
  const changeRole = useChangeUserRole()
  const unlock = useUnlockUser()
  const currentUserId = useAuthStore(state => state.user?.id)

  const isAdmin = hasAdminRole(user.roles)
  const targetRole = isAdmin ? 'STUDENT' : 'ADMIN'
  // Admins cannot change their own role, and a suspended user cannot be promoted.
  const canChangeRole =
    user.id !== currentUserId && (isAdmin || user.status !== 'SUSPENDED')

  const handleRoleChange = async () => {
    try {
      await changeRole.mutateAsync({ id: user.id, data: { role: targetRole } })
      toast.success(
        `${user.name} is now ${targetRole === 'ADMIN' ? 'an admin' : 'a student'}`
      )
    } catch (error) {
      toast.error(await readBffError(error, 'Failed to change the role'))
    } finally {
      setShowRoleDialog(false)
    }
  }

  const handleUnlock = async () => {
    try {
      await unlock.mutateAsync(user.id)
      toast.success(`${user.name} can sign in again`)
    } catch (error) {
      toast.error(await readBffError(error, 'Failed to unlock the account'))
    } finally {
      setShowUnlockDialog(false)
    }
  }

  const handlePasswordReset = async () => {
    try {
      await forcePasswordReset.mutateAsync(user.id)
      toast.success('Password reset email sent successfully')
      setShowPasswordResetDialog(false)
    } catch (error) {
      toast.error(
        await readBffError(error, 'Failed to send password reset email')
      )
      setShowPasswordResetDialog(false)
    }
  }

  const handleSuspend = async () => {
    try {
      await changeStatus.mutateAsync({
        id: user.id,
        data: { status: user.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED' },
      })
      toast.success(
        `User ${user.status === 'SUSPENDED' ? 'reactivated' : 'suspended'} successfully`
      )
      setShowSuspendDialog(false)
    } catch (error) {
      // e.g. "Cannot change status from PENDING_ACTIVATION to ACTIVE" (409)
      toast.error(await readBffError(error, 'Failed to update user status'))
      setShowSuspendDialog(false)
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Open menu</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Admin Actions</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={e => {
              e.stopPropagation()
              setShowPasswordResetDialog(true)
            }}
            disabled={forcePasswordReset.isPending}
          >
            <KeyRound className="mr-2 h-4 w-4" />
            Force password reset
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={e => {
              e.stopPropagation()
              setShowSuspendDialog(true)
            }}
            className={
              user.status === 'SUSPENDED'
                ? 'text-green-600'
                : 'text-destructive'
            }
            disabled={changeStatus.isPending}
          >
            <Lock className="mr-2 h-4 w-4" />
            {user.status === 'SUSPENDED' ? 'Reactivate' : 'Suspend'} account
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={e => {
              e.stopPropagation()
              setShowUnlockDialog(true)
            }}
            disabled={unlock.isPending}
          >
            <LockOpen className="mr-2 h-4 w-4" />
            Unlock after failed logins
          </DropdownMenuItem>
          {canChangeRole && (
            <DropdownMenuItem
              onClick={e => {
                e.stopPropagation()
                setShowRoleDialog(true)
              }}
              disabled={changeRole.isPending}
            >
              <ShieldCheck className="mr-2 h-4 w-4" />
              {isAdmin ? 'Make student' : 'Make admin'}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Password Reset Confirmation Dialog */}
      <AlertDialog
        open={showPasswordResetDialog}
        onOpenChange={open => {
          if (!open) {
            setShowPasswordResetDialog(false)
          }
        }}
      >
        <AlertDialogContent onClick={e => e.stopPropagation()}>
          <AlertDialogHeader>
            <AlertDialogTitle>Force Password Reset</AlertDialogTitle>
            <AlertDialogDescription>
              This will send a password reset email to {user.email}. The user
              will be required to set a new password on their next login.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={e => e.stopPropagation()}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={e => {
                e.stopPropagation()
                handlePasswordReset()
              }}
              disabled={forcePasswordReset.isPending}
            >
              {forcePasswordReset.isPending ? 'Sending...' : 'Send Reset Email'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Suspend/Reactivate Confirmation Dialog */}
      <AlertDialog
        open={showSuspendDialog}
        onOpenChange={open => {
          if (!open) {
            setShowSuspendDialog(false)
          }
        }}
      >
        <AlertDialogContent onClick={e => e.stopPropagation()}>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {user.status === 'SUSPENDED' ? 'Reactivate' : 'Suspend'} Account
            </AlertDialogTitle>
            <AlertDialogDescription>
              {user.status === 'SUSPENDED'
                ? `This will reactivate ${user.name}'s account and restore their access.`
                : `This will immediately suspend ${user.name}'s account and revoke all active sessions. The user will not be able to log in.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={e => e.stopPropagation()}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={e => {
                e.stopPropagation()
                handleSuspend()
              }}
              disabled={changeStatus.isPending}
              className={
                user.status === 'SUSPENDED'
                  ? 'bg-green-600 hover:bg-green-700'
                  : 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
              }
            >
              {changeStatus.isPending
                ? 'Processing...'
                : user.status === 'SUSPENDED'
                  ? 'Reactivate'
                  : 'Suspend'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Unlock Confirmation Dialog */}
      <AlertDialog
        open={showUnlockDialog}
        onOpenChange={open => !open && setShowUnlockDialog(false)}
      >
        <AlertDialogContent onClick={e => e.stopPropagation()}>
          <AlertDialogHeader>
            <AlertDialogTitle>Unlock Account</AlertDialogTitle>
            <AlertDialogDescription>
              This clears the failed login attempts of {user.name} and lifts the
              15 minute lockout, so they can sign in right away.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={e => e.stopPropagation()}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={e => {
                e.stopPropagation()
                handleUnlock()
              }}
              disabled={unlock.isPending}
            >
              {unlock.isPending ? 'Unlocking...' : 'Unlock'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Role Change Confirmation Dialog */}
      <AlertDialog
        open={showRoleDialog}
        onOpenChange={open => !open && setShowRoleDialog(false)}
      >
        <AlertDialogContent onClick={e => e.stopPropagation()}>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isAdmin ? 'Make Student' : 'Make Admin'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isAdmin
                ? `${user.name} will lose access to the admin portal and keep student access.`
                : `${user.name} will get full admin access: users, audit log, API keys and CSV import.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={e => e.stopPropagation()}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={e => {
                e.stopPropagation()
                handleRoleChange()
              }}
              disabled={changeRole.isPending}
            >
              {changeRole.isPending
                ? 'Saving...'
                : isAdmin
                  ? 'Make student'
                  : 'Make admin'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
