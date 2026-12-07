import type { Metadata } from 'next'
import { AuthPage } from '@/components/auth-page'
import { authReturnPath } from '@/lib/customer-auth'

export const metadata: Metadata = {
  title: 'Masuk ke Shoplite',
  description: 'Masuk ke akun Shoplite dengan email dan kata sandi atau Google.',
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  return <AuthPage mode="login" googleClientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim()} returnPath={authReturnPath((await searchParams).next)} />
}
