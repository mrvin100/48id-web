'use client'

/**
 * Add one person without a CSV file, as a student or an admin.
 *
 * 48ID applies the rules of a CSV row (K48 email, batch such as B3, matricule
 * matching the batch) and sends the welcome email with a temporary password.
 */

import { useState, type FormEvent } from 'react'
import { UserPlus } from 'lucide-react'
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
}

/** Plain words for the codes 48ID answers with. */
const ERROR_MESSAGES: Record<string, string> = {
  INVALID_EMAIL_DOMAIN: 'The email must end with @k48.io.',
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
  const createUser = useCreateUser()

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
      const user = await createUser.mutateAsync(data)
      toast.success(
        `${user.name} was added${data.role === 'ADMIN' ? ' as an admin' : ''}. A welcome email with a temporary password is on its way.`
      )
      setForm(EMPTY)
      setOpen(false)
    } catch (err) {
      setError(await createUserErrorMessage(err))
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={next => {
        setOpen(next)
        if (!next) setError(null)
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlus className="mr-2 h-4 w-4" aria-hidden="true" />
          Add person
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={onSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Add a person</DialogTitle>
            <DialogDescription>
              They receive a welcome email with a temporary password, and change
              it at their first sign-in.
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
              <Label htmlFor="add-user-email">K48 email</Label>
              <Input
                id="add-user-email"
                type="email"
                required
                placeholder="firstname.lastname@k48.io"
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
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createUser.isPending}>
              {createUser.isPending ? 'Adding…' : 'Add person'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
