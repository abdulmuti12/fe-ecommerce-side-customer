import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { AccountSidebar } from '@/components/account-sidebar'

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="account-page account-hub">
      <Link href="/" className="auth-back"><ArrowLeft size={15} /> Kembali ke beranda</Link>
      <h1>Akun saya</h1>
      <div className="account-layout">
        <AccountSidebar />
        <div className="account-content">{children}</div>
      </div>
    </main>
  )
}
