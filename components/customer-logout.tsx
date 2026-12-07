'use client'

import { useState } from 'react'

export function CustomerLogout() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function logout() {
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
      })
      if (response.ok) {
        window.location.replace('/login')
        return
      }
    } catch {
      // Keep the session available so the customer can retry logout.
    }
    setError('Sesi belum dapat diakhiri. Silakan coba lagi.')
    setBusy(false)
  }

  return (
    <div>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <button className="outline-button" type="button" onClick={logout} disabled={busy}>
        {busy ? 'Mengakhiri sesi...' : 'Keluar'}
      </button>
    </div>
  )
}
