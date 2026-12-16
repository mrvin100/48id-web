'use client'

/**
 * Forgot Password Module
 *
 * Requests a password reset email. The confirmation is the same whether or
 * not the address is registered, as the backend does (48ID-E08-01).
 */

import Link from 'next/link'
import { useForm } from 'react-hook-form'
import * as z from 'zod'
import { MailCheck } from 'lucide-react'
import { createFormConfig } from '@/lib/form-config'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useForgotPassword } from '@/hooks/use-activation'
import { ROUTES } from '@/lib/routes'

const schema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email'),
})

type FormData = z.infer<typeof schema>

export function ForgotPasswordModule() {
  const { mutate, isPending, isSuccess, isError, error } = useForgotPassword()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>(createFormConfig(schema))

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <CardTitle>Forgot your password?</CardTitle>
        <CardDescription>
          Enter the email of your 48ID account and we will send you a reset
          link.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isSuccess ? (
          <div className="flex flex-col items-center gap-3 text-center">
            <MailCheck className="h-12 w-12 text-green-500" />
            <p className="text-sm">
              If this email is registered, a reset link is on its way. The link
              expires after a short time, so use it soon.
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit(d => mutate(d.email.trim()))}
            className="space-y-4"
          >
            {isError && (
              <Alert variant="destructive">
                <AlertDescription>
                  {(error as Error)?.message ??
                    'Could not send the reset email'}
                </AlertDescription>
              </Alert>
            )}
            <div className="space-y-1">
              <label htmlFor="email" className="text-sm font-medium">
                Email
              </label>
              <Input
                {...register('email')}
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@k48.io"
              />
              {errors.email && (
                <p className="text-destructive text-xs">
                  {errors.email.message}
                </p>
              )}
            </div>
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? 'Sending…' : 'Send reset link'}
            </Button>
          </form>
        )}
        <Button variant="link" className="w-full" asChild>
          <Link href={ROUTES.LOGIN}>Back to sign in</Link>
        </Button>
      </CardContent>
    </Card>
  )
}
