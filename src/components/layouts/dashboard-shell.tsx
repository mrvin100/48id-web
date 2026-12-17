'use client'

import { ReactNode, useSyncExternalStore } from 'react'
import { useTheme } from 'next-themes'
import { Sun, Moon, Monitor } from 'lucide-react'
import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/app-sidebar'
import { Button } from '@/components/ui/button'
import { OperatorAccountSwitcher } from '@/components/modules/operator'

interface DashboardShellProps {
  children: ReactNode
  portalTitle?: string
}

const subscribeNoop = () => () => {}

/**
 * True once the component runs in the browser. The theme is only known there
 * (next-themes reads it from localStorage), so the server and the first client
 * render both use the neutral system icon, and React hydrates without mismatch.
 */
function useIsClient() {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  )
}

export function ThemeToggle() {
  const { theme: storedTheme, setTheme } = useTheme()
  const theme = useIsClient() ? storedTheme : undefined

  const nextTheme =
    theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light'
  const Icon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor
  const label =
    theme === 'light'
      ? 'Switch to dark mode'
      : theme === 'dark'
        ? 'Switch to system theme'
        : 'Switch to light mode'

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(nextTheme)}
      aria-label={label}
      title={label}
      className="h-8 w-8"
    >
      <Icon className="h-4 w-4" />
    </Button>
  )
}

export function DashboardShell({
  children,
  portalTitle = '48ID Portal',
}: Readonly<DashboardShellProps>) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <div className="bg-sidebar-border h-4 w-px" />
          <div className="flex flex-1 items-center gap-2">
            <h1 className="text-lg font-semibold">{portalTitle}</h1>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <OperatorAccountSwitcher />
            <ThemeToggle />
          </div>
        </header>
        <main className="flex-1 overflow-auto p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}
