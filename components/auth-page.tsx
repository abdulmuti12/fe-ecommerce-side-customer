'use client'

import Script from 'next/script'
import Link from 'next/link'
import { useCallback, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react'

type AuthMode = 'login' | 'register'
type AuthResult = { success?: boolean; message?: string; errors?: Record<string, string[]> }
type AuthEndpoint = 'register' | 'login-customer' | 'social-register-auth' | 'social-login'
type GoogleCredentialResponse = { credential: string }
type GoogleButtonOptions = { theme?: 'outline' | 'filled_blue' | 'filled_black'; size?: 'large' | 'medium' | 'small'; text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'; shape?: 'rectangular' | 'pill' | 'circle' | 'square'; logo_alignment?: 'left' | 'center'; width?: number }
declare global {
  interface Window {
    google?: { accounts: { id: { initialize: (options: { client_id: string; callback: (response: GoogleCredentialResponse) => void; ux_mode?: 'popup' | 'redirect' }) => void; renderButton: (parent: HTMLElement, options: GoogleButtonOptions) => void } } }
  }
}

const connectionError = 'Layanan akun belum dapat dijangkau. Silakan coba lagi.'

export function AuthPage({ mode, googleClientId, returnPath }: { mode: AuthMode; googleClientId?: string; returnPath?: string }) {
  const googleButtonRef = useRef<HTMLDivElement>(null)
  const requestInProgress = useRef(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [googleError, setGoogleError] = useState('')
  const isRegister = mode === 'register'

  const authenticate = useCallback(async (endpoint: AuthEndpoint, body: Record<string, string>, reportError: (message: string) => void) => {
    if (requestInProgress.current) return
    requestInProgress.current = true
    setBusy(true)
    setError('')
    setGoogleError('')
    try {
      const response = await fetch(`/api/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const result = await response.json() as AuthResult
      if (response.ok && result.success) {
        window.location.replace(returnPath || '/account')
        return
      }

      let message = Object.values(result.errors ?? {}).flat()[0] || result.message || 'Autentikasi belum berhasil. Silakan coba lagi.'
      if (endpoint === 'login-customer' && response.status === 401) {
        message = 'Email atau kata sandi tidak sesuai.'
      } else if (endpoint === 'register' && response.status === 422 && !result.errors) {
        message = 'Periksa nama, email, nomor telepon, dan konfirmasi kata sandi.'
      }
      reportError(message)
    } catch {
      reportError(connectionError)
    }
    requestInProgress.current = false
    setBusy(false)
  }, [returnPath])

  const initializeGoogle = useCallback(() => {
    const google = window.google?.accounts.id
    const container = googleButtonRef.current
    if (!google || !container || !googleClientId || container.hasChildNodes()) return

    google.initialize({
      client_id: googleClientId,
      callback: ({ credential }) => {
        if (container.isConnected) {
          void authenticate(isRegister ? 'social-register-auth' : 'social-login', { provider: 'google', id_token: credential }, setGoogleError)
        }
      },
      ux_mode: 'popup',
    })
    google.renderButton(container, { theme: 'outline', size: 'large', text: isRegister ? 'signup_with' : 'signin_with', shape: 'rectangular', logo_alignment: 'center', width: Math.min(container.clientWidth || 360, 380) })
  }, [authenticate, googleClientId, isRegister])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (requestInProgress.current) return
    setError('')
    if (isRegister && password !== confirmPassword) {
      setError('Konfirmasi kata sandi belum sama.')
      return
    }

    const credentials = { email: email.trim(), password }
    if (isRegister) {
      void authenticate('register', {
        ...credentials, name: name.trim(), phone_number: phone.trim(), confirm_password: confirmPassword,
      }, setError)
    } else {
      void authenticate('login-customer', credentials, setError)
    }
  }

  return (
    <main className="auth-page">
      {googleClientId && <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={initializeGoogle}
        onReady={initializeGoogle}
        onError={() => setGoogleError('Layanan Google tidak dapat dimuat. Silakan coba lagi.')}
      />}
      <aside className="auth-editorial">
        <Link href="/" className="auth-brand" aria-label="Shoplite beranda">shoplite<span>.</span></Link>
        <div className="auth-editorial-copy"><p className="eyebrow">RUANG PILIHAN, CERITA ANDA</p><h1>Selamat datang<br />di ruang yang<br /><em>lebih berarti.</em></h1><p>Temukan benda-benda pilihan untuk membuat ruang terasa seperti rumah.</p></div>
        <span className="auth-editorial-caption">SHOPLITE — OBJEK UNTUK HIDUP SEHARI-HARI</span>
      </aside>
      <section className="auth-panel">
        <Link href="/" className="auth-back"><ArrowLeft size={15} /> Kembali ke beranda</Link>
        <div className="auth-form-wrap">
          <p className="eyebrow">AKUN SHOPLITE</p>
          <h2>{isRegister ? 'Buat akun.' : 'Selamat datang kembali.'}</h2>
          <p className="auth-subtitle">{isRegister ? 'Daftar untuk mendapatkan pengalaman belanja yang lebih personal.' : 'Masuk untuk melanjutkan ke akun Shoplite Anda.'}</p>

          <div className="auth-google-area">
            {googleClientId ? <div ref={googleButtonRef} className="auth-google-button" inert={busy} /> : <p className="auth-subtitle">Autentikasi dengan Google belum tersedia.</p>}
            {googleError && <p className="auth-error" role="alert">{googleError}</p>}
          </div>
          <div className="auth-divider"><span>atau dengan email</span></div>

          <form className="auth-form" onSubmit={submit}>
            {isRegister && <>
              <label htmlFor="auth-name">Nama lengkap</label>
              <input id="auth-name" name="name" type="text" autoComplete="name" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="Nama Anda" />
              <label htmlFor="auth-phone">Nomor telepon</label>
              <input id="auth-phone" name="phone" type="tel" autoComplete="tel" required maxLength={15} value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="08xx xxxx xxxx" />
            </>}
            <label htmlFor="auth-email">Alamat email</label>
            <input id="auth-email" name="email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@email.com" />
            <label htmlFor="auth-password">Kata sandi</label>
            <div className="auth-password-field"><input id="auth-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} required minLength={isRegister ? 6 : undefined} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isRegister ? 'Minimal 6 karakter' : 'Kata sandi Anda'} /><button type="button" aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
            {isRegister && <><label htmlFor="auth-confirm-password">Konfirmasi kata sandi</label><input id="auth-confirm-password" name="confirm-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required minLength={6} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Ulangi kata sandi" /></>}
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Memproses...' : isRegister ? 'Buat akun' : 'Masuk'}{!busy && <ArrowRight size={16} />}</button>
          </form>
          <p className="auth-switch">{isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'} <Link href={`${isRegister ? '/login' : '/register'}${returnPath ? `?next=${encodeURIComponent(returnPath)}` : ''}`}>{isRegister ? 'Masuk' : 'Daftar sekarang'}</Link></p>
          <p className="auth-privacy">Dengan melanjutkan, Anda menyetujui ketentuan dan kebijakan privasi Shoplite.</p>
        </div>
        <div className="auth-panel-footer"><span>© 2026 Shoplite</span><Link href="/product">Jelajahi produk <ArrowRight size={13} /></Link></div>
      </section>
    </main>
  )
}
