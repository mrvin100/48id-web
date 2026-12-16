'use client'

import { Building2, Check, ChevronsUpDown, GraduationCap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useOperatorAccounts } from '@/hooks/use-operator'
import { useOperatorSwitch } from '@/hooks/use-operator-switch'
import { resolvePrimaryRole } from '@/lib/role-utils'
import { useAuthStore } from '@/stores/auth-store'
import {
  useOperatorContext,
  useOperatorHydrated,
} from '@/stores/operator-store'
import { UserRole } from '@/types/auth.types'

/**
 * Header control to move between the student view and the operator accounts the
 * student belongs to. Only students see it, and only once they belong to at
 * least one active account; pending invitations cannot be entered.
 */
export function OperatorAccountSwitcher() {
  const roles = useAuthStore(state => state.user?.roles)
  const isStudent = resolvePrimaryRole(roles) === UserRole.STUDENT

  if (!isStudent) return null
  return <StudentAccountSwitcher />
}

function StudentAccountSwitcher() {
  const hydrated = useOperatorHydrated()
  const { data: accounts } = useOperatorAccounts()
  const { selectedOperator, isOperatorMode } = useOperatorContext()
  const { switchToAccount, switchToStudentView } = useOperatorSwitch()

  const activeAccounts = (accounts ?? []).filter(
    account => account.memberStatus === 'ACTIVE'
  )
  if (!hydrated || activeAccounts.length === 0) return null

  const currentId = isOperatorMode ? selectedOperator?.id : undefined
  const currentLabel =
    isOperatorMode && selectedOperator ? selectedOperator.name : 'Student view'
  const CurrentIcon = currentId ? Building2 : GraduationCap

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="max-w-[14rem] gap-2"
          aria-label={`Switch account, current: ${currentLabel}`}
        >
          <CurrentIcon className="h-4 w-4 shrink-0" />
          <span className="truncate">{currentLabel}</span>
          <ChevronsUpDown className="text-muted-foreground h-3.5 w-3.5 shrink-0" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuItem
          onSelect={() => {
            if (currentId) switchToStudentView()
          }}
        >
          <GraduationCap className="h-4 w-4" />
          <span className="flex-1">Student view</span>
          {!currentId && <Check className="h-4 w-4" />}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-muted-foreground text-xs">
          Operator accounts
        </DropdownMenuLabel>
        {activeAccounts.map(account => (
          <DropdownMenuItem
            key={account.id}
            onSelect={() => {
              if (account.id !== currentId) void switchToAccount(account)
            }}
          >
            <Building2 className="h-4 w-4" />
            <span className="flex-1 truncate">{account.name}</span>
            <span className="text-muted-foreground text-xs">
              {account.memberRole === 'OWNER' ? 'Owner' : 'Collaborator'}
            </span>
            {account.id === currentId && <Check className="h-4 w-4" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
