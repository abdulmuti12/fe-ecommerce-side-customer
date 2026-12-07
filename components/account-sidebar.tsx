'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MapPin, Package, UserRound } from 'lucide-react'
import { CustomerLogout } from '@/components/customer-logout'

const links = [
  { label: 'Account', href: '/account', icon: UserRound },
  { label: 'Orders', href: '/account/orders', icon: Package },
  { label: 'Address', href: '/account/address', icon: MapPin },
]

export function AccountSidebar() {
  const pathname = usePathname()

  return (
    <aside className="account-sidebar">
      <nav aria-label="Menu akun">
        {links.map(({ label, href, icon: Icon }) => (
          <Link href={href} key={href} aria-current={pathname === href ? 'page' : undefined}>
            <Icon size={16} aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>
      <CustomerLogout />
    </aside>
  )
}
