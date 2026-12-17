import { describe, expect, it } from 'vitest'
import { loginSchema } from '@/lib/validations'

describe('loginSchema', () => {
  it('accepts a student matricule', () => {
    const result = loginSchema.safeParse({
      matricule: 'K48-B1-12',
      password: 'secret',
    })
    expect(result.success).toBe(true)
  })

  it('accepts the identifier of the first admin', () => {
    const result = loginSchema.safeParse({
      matricule: 'ADMIN-001',
      password: 'admin123',
    })
    expect(result.success).toBe(true)
  })

  it('trims spaces around the matricule', () => {
    const result = loginSchema.parse({
      matricule: '  K48-B1-12 ',
      password: 'secret',
    })
    expect(result.matricule).toBe('K48-B1-12')
  })

  it('refuses an empty matricule', () => {
    const result = loginSchema.safeParse({ matricule: '   ', password: 'x' })
    expect(result.success).toBe(false)
  })

  it('refuses a matricule longer than the backend allows', () => {
    const result = loginSchema.safeParse({
      matricule: 'A'.repeat(51),
      password: 'x',
    })
    expect(result.success).toBe(false)
  })

  it('refuses an empty password', () => {
    const result = loginSchema.safeParse({
      matricule: 'ADMIN-001',
      password: '',
    })
    expect(result.success).toBe(false)
  })
})
