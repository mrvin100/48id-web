'use client'

/**
 * Add one person without a CSV file, as a student or an admin.
 *
 * 48ID applies the rules of a CSV row (valid email, batch such as B3, matricule
 * matching the batch) and sends the welcome email with a temporary password.
 * When the admin ticks "don't send an email", 48ID returns that password once
 * and the dialog shows it to copy.
 */

import { useState, type FormEvent } from 'react'
import { Check, Copy, KeyRound, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useCreateUser } from '@/hooks/use-users'
import type { CreateUserData } from '@/lib/api/users'

const EMPTY: CreateUserData = {
  matricule: '',
  email: '',
  name: '',
  phone: '',
  batch: '',
  specialization: '',
  role: 'STUDENT',
  sendEmail: true,
}

/** Plain words for the codes 48ID answers with. */
const ERROR_MESSAGES: Record<string, string> = {
  INVALID_EMAIL_FORMAT: 'The email address is not valid.',
  INVALID_BATCH_FORMAT: 'The batch must look like B3.',
  INVALID_MATRICULE_FORMAT:
    'The matricule must match the batch, like K48-B3-12 for batch B3.',
  MATRICULE_ALREADY_EXISTS: 'Someone already has this matricule.',
  EMAIL_ALREADY_IN_USE: 'Someone already uses this email.',
  VALIDATION_ERROR: 'Fill in every required field.',
}

/** The message to show for a failed creation, from the BFF error body. */
export async function createUserErrorMessage(error: unknown): Promise<string> {
  const response = (error as { response?: Response })?.response
  const body = response
    ? ((await response
        .clone()
        .json()
        .catch(() => ({}))) as { code?: string; error?: string })
    : {}
  const code = body.code ?? body.error?.split(':')[0]?.trim()
  return (
    (code && ERROR_MESSAGES[code]) ?? body.error ?? 'Could not add this person.'
  )
}

export function AddUserDialog() {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<CreateUserData>(EMPTY)
  const [error, setError] = useState<string | null>(null)
  const [handOver, setHandOver] = useState<{
    name: string
    matricule: string
    password: string
  } | null>(null)
  const [copied, setCopied] = useState(false)
  const createUser = useCreateUser()

  const close = () => {
    setOpen(false)
    setError(null)
    setHandOver(null)
    setCopied(false)
  }

  const set = (field: keyof CreateUserData) => (value: string) =>
    setForm(current => ({ ...current, [field]: value }))

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    const data: CreateUserData = {
      ...form,
      matricule: form.matricule.trim().toUpperCase(),
      email: form.email.trim().toLowerCase(),
      batch: form.batch.trim().toUpperCase(),
      phone: form.phone?.trim() || undefined,
    }
    try {
      const { user, temporaryPassword } = await createUser.mutateAsync(data)
      const asAdmin = data.role === 'ADMIN' ? ' as an admin' : ''
      setForm(EMPTY)
      if (temporaryPassword) {
        // Keep the dialog open on the password, shown only this once.
        setHandOver({
          name: user.name,
          matricule: user.matricule,
          password: temporaryPassword,
        })
        toast.success(`${user.name} was added${asAdmin}. No email was sent.`)
        return
      }
      toast.success(
        `${user.name} was added${asAdmin}. A welcome email with a temporary password is on its way.`
      )
      setOpen(false)
    } catch (err) {
      setError(await createUserErrorMessage(err))
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={next => {
        if (next) setOpen(true)
        else close()
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlus className="mr-2 h-4 w-4" aria-hidden="true" />
          Add person
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        {handOver ? (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                First-sign-in password for {handOver.name}
              </DialogTitle>
              <DialogDescription>
                Copy it now and give it to them: 48ID shows it only once. They
                sign in with matricule {handOver.matricule} and change it at
                their first sign-in.
              </DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-2 rounded-md border p-3 font-mono text-sm">
              <span className="flex-1 break-all">{handOver.password}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label="Copy the password"
                onClick={async () => {
                  await navigator.clipboard.writeText(handOver.password)
                  setCopied(true)
                }}
              >
                {copied ? (
                  <Check className="h-4 w-4 text-green-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
            <DialogFooter>
              <Button type="button" onClick={close}>
                I&apos;ve saved the password
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Add a person</DialogTitle>
              <DialogDescription>
                They get a temporary password by email, or from you if you tick
                the box below, and change it at their first sign-in.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="add-user-name">Full name</Label>
                <Input
                  id="add-user-name"
                  required
                  value={form.name}
                  onChange={e => set('name')(e.target.value)}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="add-user-email">Email</Label>
                <Input
                  id="add-user-email"
                  type="email"
                  required
                  placeholder="firstname.lastname@example.com"
                  value={form.email}
                  onChange={e => set('email')(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="add-user-batch">Batch</Label>
                <Input
                  id="add-user-batch"
                  required
                  placeholder="B3"
                  value={form.batch}
                  onChange={e => set('batch')(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="add-user-matricule">Matricule</Label>
                <Input
                  id="add-user-matricule"
                  required
                  placeholder="K48-B3-12"
                  value={form.matricule}
                  onChange={e => set('matricule')(e.target.value)}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="add-user-specialization">Specialization</Label>
                <Input
                  id="add-user-specialization"
                  required
                  placeholder="Software Engineering"
                  value={form.specialization}
                  onChange={e => set('specialization')(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="add-user-phone">Phone (optional)</Label>
                <Input
                  id="add-user-phone"
                  type="tel"
                  value={form.phone}
                  onChange={e => set('phone')(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="add-user-role">Role</Label>
                <Select
                  value={form.role}
                  onValueChange={value => set('role')(value)}
                >
                  <SelectTrigger id="add-user-role" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="STUDENT">Student</SelectItem>
                    <SelectItem value="ADMIN">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Checkbox
                id="add-user-no-email"
                checked={form.sendEmail === false}
                onCheckedChange={checked =>
                  setForm(current => ({
                    ...current,
                    sendEmail: checked !== true,
                  }))
                }
              />
              <Label htmlFor="add-user-no-email" className="leading-snug">
                Don&apos;t send an email. Show me the password to give them
                myself.
              </Label>
            </div>

            {form.role === 'ADMIN' && (
              <p className="text-muted-foreground text-sm">
                Admins manage users, the audit log, API keys and CSV import.
              </p>
            )}
            {error && (
              <p role="alert" className="text-destructive text-sm">
                {error}
              </p>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>
                Cancel
              </Button>
              <Button type="submit" disabled={createUser.isPending}>
                {createUser.isPending ? 'Adding…' : 'Add person'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
