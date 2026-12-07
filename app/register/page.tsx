import type { Metadata } from 'next'
import { AuthPage } from '@/components/auth-page'
import { authReturnPath } from '@/lib/customer-auth'

export const metadata: Metadata = {
  title: 'Buat Akun Shoplite',
  description: 'Buat akun Shoplite dengan email dan kata sandi atau daftar dengan Google.',
}

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  return <AuthPage mode="register" googleClientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim()} returnPath={authReturnPath((await searchParams).next)} />
}
