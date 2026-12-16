import { redirect } from 'next/navigation'
import { ROUTES } from '@/lib/routes'

/**
 * Accounts are now activated by the first successful login (48ID-S5-US-05).
 * Activation links from older welcome emails land here and go straight to login.
 */
export default function ActivateAccountPage() {
  redirect(ROUTES.LOGIN)
}
