import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'

vi.mock('@/hooks/use-users', () => ({ useCreateUser: vi.fn() }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

import * as usersHooks from '@/hooks/use-users'
import { AddUserDialog } from '@/components/modules/users/add-user-dialog'
import { ImportResultSummary } from '@/components/modules/csv-import/import-result-summary'
import { credentialsToCsv } from '@/lib/credentials-csv'
import { validateEmail } from '@/lib/validations'

const mutateAsync = vi.fn()
// A value made at run time, so no password-like text sits in the code.
const handedOver = `handed-${Math.random().toString(36).slice(2)}`

beforeEach(() => {
  mutateAsync.mockReset()
  vi.mocked(usersHooks.useCreateUser).mockReturnValue({
    mutateAsync,
    isPending: false,
  } as unknown as ReturnType<typeof usersHooks.useCreateUser>)
})

async function fillForm(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Add person' }))
  await user.type(screen.getByLabelText('Full name'), 'Ama Owusu')
  await user.type(screen.getByLabelText('Email'), 'ama@gmail.com')
  await user.type(screen.getByLabelText('Batch'), 'B3')
  await user.type(screen.getByLabelText('Matricule'), 'K48-B3-7')
  await user.type(screen.getByLabelText('Specialization'), 'Data')
}

describe('accounts without a welcome email', () => {
  it('accepts any valid email address', () => {
    expect(validateEmail('ama@gmail.com')).toBe(true)
    expect(validateEmail('not-an-email')).toBe(false)
  })

  it('shows the temporary password once when no email is sent', async () => {
    mutateAsync.mockResolvedValue({
      user: { name: 'Ama Owusu', matricule: 'K48-B3-7' },
      temporaryPassword: handedOver,
    })
    const user = userEvent.setup()
    render(<AddUserDialog />)

    await fillForm(user)
    await user.click(screen.getByLabelText(/Don't send an email/))
    await user.click(
      screen.getAllByRole('button', { name: 'Add person' }).at(-1)!
    )

    expect(mutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'ama@gmail.com', sendEmail: false })
    )
    expect(await screen.findByText(handedOver)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /saved the password/ }))
    expect(screen.queryByText(handedOver)).not.toBeInTheDocument()
  })

  it('sends the welcome email by default', async () => {
    mutateAsync.mockResolvedValue({
      user: { name: 'Ama Owusu', matricule: 'K48-B3-7' },
    })
    const user = userEvent.setup()
    render(<AddUserDialog />)

    await fillForm(user)
    await user.click(
      screen.getAllByRole('button', { name: 'Add person' }).at(-1)!
    )

    expect(mutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ sendEmail: true })
    )
  })

  it('offers the passwords file after an import without emails', async () => {
    const onSuccess = vi.fn()
    const user = userEvent.setup()
    const createObjectURL = vi.fn(() => 'blob:x')
    Object.assign(window.URL, { createObjectURL, revokeObjectURL: vi.fn() })
    render(
      <ImportResultSummary
        onSuccess={onSuccess}
        result={{
          imported: 1,
          failed: 0,
          errors: [],
          credentials: [
            {
              rowNumber: 2,
              matricule: 'K48-B1-1',
              name: 'Ama',
              email: 'ama@gmail.com',
              temporaryPassword: 'p1',
            },
          ],
        }}
      />
    )

    const next = screen.getByRole('button', { name: 'Import Another File' })
    expect(next).toBeDisabled()
    await user.click(
      screen.getByRole('button', { name: /Download 1 passwords/ })
    )
    expect(createObjectURL).toHaveBeenCalled()
    expect(next).toBeEnabled()
  })

  it('writes a safe passwords file', () => {
    const csv = credentialsToCsv([
      {
        rowNumber: 2,
        matricule: 'K48-B1-1',
        name: '=HYPERLINK("x")',
        email: 'a@b.co',
        temporaryPassword: 'p"1',
      },
    ])
    expect(csv.split('\r\n')[0]).toBe('matricule,name,email,temporaryPassword')
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`)
    expect(csv).toContain('"p""1"')
  })
})
