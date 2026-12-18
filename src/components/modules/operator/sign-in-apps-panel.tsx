'use client'

import { useState } from 'react'
import { Check, Copy, KeyRound, LogIn, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/global'
import {
  useSignInApps,
  useCreateSignInApp,
  useUpdateSignInApp,
  useRotateSignInAppSecret,
  useSetSignInAppEnabled,
  useDeleteSignInApp,
} from '@/hooks/use-operator'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import type { SignInApp, SignInAppInput } from '@/lib/api/operator'
import { readBffError } from '@/lib/bff/errors'

/** The most apps and callback URIs 48ID accepts for one operator account. */
export const MAX_SIGN_IN_APPS = 5
export const MAX_REDIRECT_URIS = 5

/** One URI per line, blank lines dropped, duplicates removed. */
export function parseUriList(value: string): string[] {
  return Array.from(
    new Set(
      value
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(Boolean)
    )
  )
}

/**
 * The rule 48ID applies to callback URIs, checked here first so the owner gets
 * the message next to the field: https only, except http on localhost.
 */
export function redirectUriProblem(uri: string): string | null {
  let url: URL
  try {
    url = new URL(uri)
  } catch {
    return `${uri} is not a full URL`
  }
  if (url.hash || uri.includes('#')) return `${uri} must not contain #`
  if (url.username || url.password) return `${uri} must not contain a user name`
  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1'
  if (url.protocol === 'https:') return null
  if (url.protocol === 'http:' && local) return null
  return `${uri} must use https (http is only allowed for localhost)`
}

type Secret = { clientId: string; clientSecret: string; title: string }

export function SignInAppsPanel({
  accountId,
  isOwner,
}: {
  accountId: string
  isOwner: boolean
}) {
  const { data: apps, isLoading, error } = useSignInApps(accountId)
  const [editing, setEditing] = useState<SignInApp | 'new' | null>(null)
  const [secret, setSecret] = useState<Secret | null>(null)
  const canAdd = isOwner && (apps?.length ?? 0) < MAX_SIGN_IN_APPS

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          title="Sign-in Apps"
          description="Apps that sign people in with their 48ID account"
        />
        {canAdd && (
          <Button onClick={() => setEditing('new')}>
            <Plus className="mr-2 h-4 w-4" />
            Add app
          </Button>
        )}
      </div>

      <p className="text-muted-foreground max-w-3xl text-sm">
        Each app gets a client ID and a secret for OpenID Connect (authorization
        code with PKCE, scopes <code>openid profile email</code>). People see a
        consent screen the first time they sign in to your app. Changes apply at
        once, with no redeploy of 48ID.
      </p>

      {secret && <SecretCard secret={secret} onDone={() => setSecret(null)} />}

      {editing && (
        <SignInAppDialog
          accountId={accountId}
          app={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onCreated={created =>
            setSecret({
              clientId: created.app.clientId,
              clientSecret: created.clientSecret,
              title: `${created.app.name} is ready`,
            })
          }
        />
      )}

      {isLoading ? (
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-4 w-64" />
            <Skeleton className="h-4 w-48" />
          </CardContent>
        </Card>
      ) : error ? (
        <Card>
          <CardContent className="text-muted-foreground py-8 text-center text-sm">
            The sign-in apps could not be loaded. Try again in a moment.
          </CardContent>
        </Card>
      ) : !apps || apps.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <LogIn className="text-muted-foreground h-10 w-10 opacity-40" />
            <div className="text-center">
              <p className="text-sm font-medium">No sign-in app yet</p>
              <p className="text-muted-foreground mt-1 text-xs">
                {isOwner
                  ? 'Add an app to let people sign in to it with 48ID.'
                  : 'The account owner has not added a sign-in app yet.'}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {apps.map(app => (
            <SignInAppCard
              key={app.id}
              accountId={accountId}
              app={app}
              isOwner={isOwner}
              onEdit={() => setEditing(app)}
              onRotated={rotated =>
                setSecret({
                  clientId: rotated.clientId,
                  clientSecret: rotated.clientSecret,
                  title: `New secret for ${app.name}`,
                })
              }
            />
          ))}
          {isOwner && !canAdd && (
            <p className="text-muted-foreground text-xs">
              An operator account can have up to {MAX_SIGN_IN_APPS} sign-in
              apps.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <Button
      variant="ghost"
      size="sm"
      className="shrink-0"
      aria-label={label}
      onClick={async () => {
        await navigator.clipboard.writeText(value)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }}
    >
      {copied ? (
        <Check className="h-4 w-4 text-green-600" />
      ) : (
        <Copy className="h-4 w-4" />
      )}
    </Button>
  )
}

function SecretCard({
  secret,
  onDone,
}: {
  secret: Secret
  onDone: () => void
}) {
  return (
    <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
          <KeyRound className="h-4 w-4" />
          {secret.title}: copy the secret now, it won&apos;t be shown again
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {[
          { label: 'Client ID', value: secret.clientId },
          { label: 'Client secret', value: secret.clientSecret },
        ].map(row => (
          <div key={row.label} className="grid gap-1">
            <span className="text-muted-foreground text-xs">{row.label}</span>
            <div className="flex items-center gap-2 rounded-md border bg-white p-3 font-mono text-sm dark:bg-black">
              <span className="flex-1 break-all">{row.value}</span>
              <CopyButton value={row.value} label={`Copy ${row.label}`} />
            </div>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={onDone}>
          I&apos;ve saved the secret
        </Button>
      </CardContent>
    </Card>
  )
}

function SignInAppCard({
  accountId,
  app,
  isOwner,
  onEdit,
  onRotated,
}: {
  accountId: string
  app: SignInApp
  isOwner: boolean
  onEdit: () => void
  onRotated: (rotated: { clientId: string; clientSecret: string }) => void
}) {
  const rotate = useRotateSignInAppSecret(accountId)
  const setEnabled = useSetSignInAppEnabled(accountId)
  const remove = useDeleteSignInApp(accountId)

  const handleRotate = async () => {
    try {
      onRotated(await rotate.mutateAsync(app.id))
      toast.success('New secret created. The old one no longer works.')
    } catch (error) {
      toast.error(await readBffError(error, 'Could not rotate the secret'))
    }
  }

  const handleToggle = async () => {
    try {
      await setEnabled.mutateAsync({ appId: app.id, enabled: !app.enabled })
      toast.success(app.enabled ? `${app.name} is off` : `${app.name} is on`)
    } catch (error) {
      toast.error(await readBffError(error, 'Could not change the app'))
    }
  }

  const handleDelete = async () => {
    try {
      await remove.mutateAsync(app.id)
      toast.success(`${app.name} was deleted`)
    } catch (error) {
      toast.error(await readBffError(error, 'Could not delete the app'))
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <LogIn className="h-4 w-4" />
          {app.name}
        </CardTitle>
        <Badge variant={app.enabled ? 'default' : 'secondary'}>
          {app.enabled ? 'On' : 'Off'}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[10rem_1fr]">
          <dt className="text-muted-foreground">Client ID</dt>
          <dd className="flex items-center gap-1 font-mono break-all">
            {app.clientId}
            <CopyButton value={app.clientId} label="Copy client ID" />
          </dd>
          <dt className="text-muted-foreground">Callback URLs</dt>
          <dd className="space-y-1 font-mono text-xs break-all">
            {app.redirectUris.map(uri => (
              <div key={uri}>{uri}</div>
            ))}
          </dd>
          {app.postLogoutRedirectUris.length > 0 && (
            <>
              <dt className="text-muted-foreground">After sign-out</dt>
              <dd className="space-y-1 font-mono text-xs break-all">
                {app.postLogoutRedirectUris.map(uri => (
                  <div key={uri}>{uri}</div>
                ))}
              </dd>
            </>
          )}
          <dt className="text-muted-foreground">Created</dt>
          <dd>{new Date(app.createdAt).toLocaleString()}</dd>
          {app.secretRotatedAt && (
            <>
              <dt className="text-muted-foreground">Secret changed</dt>
              <dd>{new Date(app.secretRotatedAt).toLocaleString()}</dd>
            </>
          )}
        </dl>

        {isOwner && (
          <div className="flex flex-wrap gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={onEdit}>
              Edit
            </Button>
            <ConfirmButton
              label="Rotate secret"
              busyLabel="Rotating…"
              busy={rotate.isPending}
              title={`Create a new secret for ${app.name}?`}
              description="The current secret stops working at once. Update your app with the new secret right after."
              confirmLabel="Rotate"
              onConfirm={handleRotate}
            />
            <ConfirmButton
              label={app.enabled ? 'Turn off' : 'Turn on'}
              busyLabel="Saving…"
              busy={setEnabled.isPending}
              title={
                app.enabled
                  ? `Turn off ${app.name}?`
                  : `Turn ${app.name} back on?`
              }
              description={
                app.enabled
                  ? 'Nobody can sign in to this app until you turn it back on, and people already signed in will have to sign in again.'
                  : 'People can sign in to this app again.'
              }
              confirmLabel={app.enabled ? 'Turn off' : 'Turn on'}
              onConfirm={handleToggle}
            />
            <ConfirmButton
              label="Delete"
              busyLabel="Deleting…"
              busy={remove.isPending}
              destructive
              title={`Delete ${app.name}?`}
              description="The app stops working for good, and the consents people gave it are removed. This cannot be undone."
              confirmLabel="Delete"
              onConfirm={handleDelete}
            />
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function ConfirmButton({
  label,
  busyLabel,
  busy,
  destructive,
  title,
  description,
  confirmLabel,
  onConfirm,
}: {
  label: string
  busyLabel: string
  busy: boolean
  destructive?: boolean
  title: string
  description: string
  confirmLabel: string
  onConfirm: () => void
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant={destructive ? 'destructive' : 'outline'}
          size="sm"
          disabled={busy}
        >
          {busy ? busyLabel : label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className={
              destructive
                ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
                : undefined
            }
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function SignInAppDialog({
  accountId,
  app,
  onClose,
  onCreated,
}: {
  accountId: string
  app: SignInApp | null
  onClose: () => void
  onCreated: (created: { app: SignInApp; clientSecret: string }) => void
}) {
  const create = useCreateSignInApp(accountId)
  const update = useUpdateSignInApp(accountId)
  const [problem, setProblem] = useState<string | null>(null)
  const pending = create.isPending || update.isPending

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const body: SignInAppInput = {
      name: String(form.get('name') ?? '').trim(),
      redirectUris: parseUriList(String(form.get('redirectUris') ?? '')),
      postLogoutRedirectUris: parseUriList(
        String(form.get('postLogoutRedirectUris') ?? '')
      ),
    }

    if (body.redirectUris.length === 0) {
      setProblem('Add at least one callback URL.')
      return
    }
    if (
      body.redirectUris.length > MAX_REDIRECT_URIS ||
      body.postLogoutRedirectUris.length > MAX_REDIRECT_URIS
    ) {
      setProblem(`Use at most ${MAX_REDIRECT_URIS} URLs in each list.`)
      return
    }
    const firstProblem = [...body.redirectUris, ...body.postLogoutRedirectUris]
      .map(redirectUriProblem)
      .find(Boolean)
    if (firstProblem) {
      setProblem(firstProblem)
      return
    }
    setProblem(null)

    try {
      if (app) {
        await update.mutateAsync({ appId: app.id, body })
        toast.success(`${body.name} was saved`)
      } else {
        onCreated(await create.mutateAsync(body))
      }
      onClose()
    } catch (error) {
      setProblem(await readBffError(error, 'Could not save the app'))
    }
  }

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {app ? `Edit ${app.name}` : 'Add a sign-in app'}
            </DialogTitle>
            <DialogDescription>
              {app
                ? 'Removing a callback URL cancels the sign-ins in progress for it.'
                : 'The name is shown to people on the 48ID sign-in and consent screens.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="sign-in-app-name">App name</Label>
              <Input
                id="sign-in-app-name"
                name="name"
                defaultValue={app?.name}
                placeholder="e.g., Robotics Club"
                required
                minLength={2}
                maxLength={60}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="sign-in-app-redirects">
                Callback URLs, one per line
              </Label>
              <Textarea
                id="sign-in-app-redirects"
                name="redirectUris"
                defaultValue={app?.redirectUris.join('\n')}
                placeholder="https://your-app.example/api/auth/callback"
                rows={3}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="sign-in-app-logout">
                URLs after sign-out (optional)
              </Label>
              <Textarea
                id="sign-in-app-logout"
                name="postLogoutRedirectUris"
                defaultValue={app?.postLogoutRedirectUris.join('\n')}
                placeholder="https://your-app.example/"
                rows={2}
              />
            </div>
            <p className="text-muted-foreground text-xs">
              Use https. Plain http works only for localhost, for testing.
            </p>
            {problem && (
              <p role="alert" className="text-destructive text-sm">
                {problem}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? 'Saving…' : app ? 'Save' : 'Add app'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
