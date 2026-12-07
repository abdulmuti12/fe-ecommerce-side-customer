'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { normalizePostalCode, regionOptions, selectRegion } from '@/lib/address-regions.mjs'

export type CustomerAddress = {
  id: number
  recipient_name?: string | null
  phone: string
  address_line: string
  address_detail?: string | null
  postal_code: string
  province?: string | null
  province_name?: string | null
  city?: string | null
  city_name?: string | null
  district?: string | null
  district_name?: string | null
  subdistrict_name?: string | null
  is_default: boolean | number | string
} & Partial<Record<'province_id' | 'city_id' | 'district_id' | 'subdistrict_id', number | string | null>>

type Region = { id: number; name: string }
const regionLevels = [
  { label: 'Provinsi', endpoint: 'get-province', id: 'prov_id', name: 'prov_name', field: 'province' },
  { label: 'Kota atau kabupaten', endpoint: 'get-city', id: 'city_id', name: 'city_name', field: 'city' },
  { label: 'Kecamatan', endpoint: 'get-districts', id: 'dis_id', name: 'dis_name', field: 'district' },
  { label: 'Kelurahan atau desa', endpoint: 'get-subdistrict', id: 'subdis_id', name: 'subdis_name', field: 'subdistrict' },
] as const

class AccountRequestError extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}

async function accountRequest<T>(endpoint: string, body?: Record<string, unknown>, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/api/account/${endpoint}`, {
    signal,
    ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  })
  const result = await response.json() as { success?: boolean; data: T; message?: string }
  if (!response.ok || !result.success) {
    throw new AccountRequestError(result.message || 'Permintaan belum berhasil.', response.status)
  }
  return result.data
}

function RegionSelect({ index, parentID, selected, onSelect }: {
  index: number; parentID?: number; selected?: Region; onSelect: (region?: Region) => void
}) {
  const level = regionLevels[index]
  const [options, setOptions] = useState<Region[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'expired'>('loading')
  const [retry, setRetry] = useState(0)
  const enabled = index === 0 || parentID !== undefined

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    setStatus('loading')
    const body = index === 0 ? undefined : { [regionLevels[index - 1].id]: parentID }
    accountRequest<Record<string, unknown>[] | null>(level.endpoint, body, controller.signal).then(rows => {
      if (controller.signal.aborted) return
      setOptions(regionOptions(rows, level.id, level.name))
      setStatus('ready')
    }).catch(error => {
      if (!controller.signal.aborted) setStatus(error instanceof AccountRequestError && error.status === 401 ? 'expired' : 'error')
    })
    return () => controller.abort()
  }, [enabled, index, level, parentID, retry])

  const emptyLabel = !enabled ? `Pilih ${regionLevels[index - 1].label.toLowerCase()} terlebih dahulu` :
    status === 'loading' ? 'Memuat wilayah...' : options.length ? `Pilih ${level.label.toLowerCase()}` : 'Wilayah belum tersedia'
  const choices = selected && !options.some(region => region.id === selected.id) ? [selected, ...options] : options

  return (
    <div>
      <label className="checkout-field">{level.label}
        <select required value={selected?.id ?? ''} disabled={!enabled || status !== 'ready' || !choices.length}
          onChange={event => onSelect(choices.find(region => region.id === Number(event.target.value)))}>
          <option value="">{emptyLabel}</option>
          {choices.map(region => <option key={region.id} value={region.id}>{region.name}</option>)}
        </select>
      </label>
      {index === 0 && status === 'ready' && options.length === 0 && (
        <p className="account-region-note" role="status">Data wilayah belum tersedia. Alamat baru bisa diisi saat <Link className="account-retry" href="/product">checkout produk</Link>.</p>
      )}
      {enabled && status === 'error' && <button type="button" className="account-text-button" onClick={() => setRetry(retry + 1)}>Muat ulang wilayah</button>}
      {enabled && status === 'expired' && <Link className="account-retry" href="/login?next=%2Faccount%2Faddress">Masuk kembali</Link>}
    </div>
  )
}

function addressRegionLabel(address: CustomerAddress) {
  return [address.subdistrict_name, address.district_name || address.district, address.city_name || address.city,
    address.province_name || address.province, address.postal_code].filter(Boolean).join(', ')
}

function primaryAddress(address?: CustomerAddress) {
  return address?.is_default === true || String(address?.is_default) === '1'
}

function AddressForm({ address, busy, save, cancel }: {
  address?: CustomerAddress; busy: boolean; save: (address: Record<string, unknown>) => Promise<void>; cancel: () => void
}) {
  const form = useRef<HTMLFormElement>(null)
  const [changeRegion, setChangeRegion] = useState(!address)
  const [regions, setRegions] = useState<Region[]>([])
  const [manualPostalCode, setManualPostalCode] = useState('')
  const [lookup, setLookup] = useState<{ key: string; code: string; failed?: boolean }>()
  const ready = regions.length === regionLevels.length
  const regionKey = changeRegion && ready ? regions.map(region => region.id).join(':') : ''
  const matchingLookup = lookup?.key === regionKey ? lookup : undefined
  const waitingForPostal = Boolean(regionKey) && !matchingLookup
  const postalCode = matchingLookup?.code || manualPostalCode

  useEffect(() => { form.current?.focus() }, [])

  function toggleRegion() {
    const saved: Region[] = []
    if (address && !changeRegion) {
      for (const { field } of regionLevels) {
        const [region] = regionOptions([address], `${field}_id`, `${field}_name`)
        if (!region) break
        saved.push(region)
      }
    }
    setRegions(saved)
    setManualPostalCode(saved.length === regionLevels.length ? normalizePostalCode(address?.postal_code) : '')
    setLookup(undefined)
    setChangeRegion(!changeRegion)
  }

  useEffect(() => {
    if (!regionKey) return
    const control = new AbortController()
    const body = Object.fromEntries(regions.map((region, index) => [regionLevels[index].id, region.id]))
    accountRequest<{ postal_code?: string | number } | null>('get-postal-code', body, control.signal)
      .then(data => {
        if (!control.signal.aborted) setLookup({ key: regionKey, code: normalizePostalCode(data?.postal_code) })
      }).catch(() => {
        if (!control.signal.aborted) setLookup({ key: regionKey, code: '', failed: true })
      })
    return () => control.abort()
  }, [regions, regionKey])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || (changeRegion && (!ready || waitingForPostal))) return
    const inputs = new FormData(event.currentTarget)
    const fields = Object.fromEntries(['recipient_name', 'phone', 'address_line', 'address_detail']
      .map(field => [field, String(inputs.get(field) ?? '').trim()]))
    const location = changeRegion ? {
      ...Object.fromEntries(regions.map((region, index) => [`${regionLevels[index].field}_id`, region.id])),
      postal_code: postalCode,
    } : {}
    void save({ ...fields, ...location, is_default: inputs.has('is_default') })
  }

  return (
    <form className="account-address-form" ref={form} tabIndex={-1} onSubmit={submit}>
      <fieldset disabled={busy}>
        <legend>{address ? 'Edit alamat' : 'Alamat baru'}</legend>
        <div className="checkout-address">
          <label className="checkout-field">Nama penerima<input name="recipient_name" defaultValue={address?.recipient_name ?? ''} autoComplete="shipping name" required maxLength={100} /></label>
          <label className="checkout-field">Nomor telepon<input name="phone" defaultValue={address?.phone} type="tel" autoComplete="shipping tel" required minLength={7} maxLength={24} /></label>
          <label className="checkout-field checkout-street">Alamat lengkap<textarea name="address_line" defaultValue={address?.address_line} autoComplete="shipping street-address" required rows={3} maxLength={500} /></label>
          <label className="checkout-field checkout-street">Detail alamat (opsional)<input name="address_detail" defaultValue={address?.address_detail ?? ''} maxLength={200} /></label>
          {address && <div className="checkout-street">
            {!changeRegion && <p>{addressRegionLabel(address)}</p>}
            <button className="account-text-button" type="button" aria-expanded={changeRegion} onClick={toggleRegion}>
              {changeRegion ? 'Gunakan wilayah tersimpan' : 'Ganti wilayah'}
            </button>
          </div>}
          {changeRegion && regionLevels.map((level, index) => <RegionSelect key={`${level.id}-${regions[index - 1]?.id ?? ''}`}
            index={index} parentID={regions[index - 1]?.id} selected={regions[index]} onSelect={region => {
              setRegions(selectRegion(regions, index, region))
              setManualPostalCode('')
              setLookup(undefined)
            }} />)}
          {changeRegion && <div>
            <label className="checkout-field">Kode pos<input name="postal_code" autoComplete="shipping postal-code" inputMode="numeric" required maxLength={5}
              pattern="[0-9]{5}" value={postalCode} disabled={!ready || waitingForPostal} readOnly={Boolean(matchingLookup?.code)}
              onChange={event => setManualPostalCode(event.target.value)} /></label>
            {waitingForPostal && <p className="account-region-note" role="status">Memuat kode pos...</p>}
            {matchingLookup && !matchingLookup.code && (
              <p className="account-region-note" role="status">{matchingLookup.failed ? 'Kode pos belum dapat dimuat. ' : ''}Masukkan kode pos 5 digit.</p>
            )}
          </div>}
        </div>
        <label className="account-default"><input name="is_default" type="checkbox" defaultChecked={primaryAddress(address)} /> Jadikan alamat utama</label>
        <div className="account-controls">
          <button className="outline-button" type="submit" disabled={busy || (changeRegion && (!ready || waitingForPostal))}>
            {busy ? 'Menyimpan...' : address ? 'Simpan perubahan' : 'Simpan alamat'}
          </button>
          <button className="outline-button" type="button" onClick={cancel}>Batal</button>
        </div>
      </fieldset>
    </form>
  )
}

export function AccountAddresses({ addresses }: { addresses: CustomerAddress[] }) {
  const router = useRouter()
  const [activeForm, setActiveForm] = useState<number | 'new' | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [expired, setExpired] = useState(false)
  const mutation = useRef(false)
  const editing = addresses.find(address => address.id === activeForm)

  function openForm(next: typeof activeForm) {
    setActiveForm(next)
    setError('')
    setNotice('')
    setExpired(false)
  }

  async function mutate(endpoint: 'create-address' | 'update-address' | 'delete-address', body: Record<string, unknown>) {
    if (mutation.current) return
    mutation.current = true
    setBusy(true)
    setError('')
    setNotice('')
    setExpired(false)
    try {
      await accountRequest(endpoint, body)
      if (endpoint !== 'delete-address' || body.id === activeForm) setActiveForm(null)
      setNotice(endpoint === 'create-address' ? 'Alamat tersimpan.' : endpoint === 'update-address' ? 'Alamat diperbarui.' : 'Alamat dihapus.')
      router.refresh()
    } catch (error) {
      if (error instanceof AccountRequestError) {
        setExpired(error.status === 401)
        setError(error.message)
      } else {
        setError('Perubahan alamat belum dapat disimpan. Silakan coba lagi.')
      }
    } finally {
      mutation.current = false
      setBusy(false)
    }
  }

  return (
    <>
      <button className="outline-button account-add-address" type="button" aria-expanded={activeForm === 'new'} disabled={busy} onClick={() => openForm(activeForm === 'new' ? null : 'new')}>
        {activeForm === 'new' ? 'Tutup formulir' : 'Tambah alamat'}
      </button>
      {(activeForm === 'new' || editing) && <AddressForm key={activeForm} address={editing} busy={busy} cancel={() => openForm(null)}
        save={body => editing ? mutate('update-address', { ...body, id: editing.id }) : mutate('create-address', body)} />}
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error} {expired && <Link href="/login?next=%2Faccount%2Faddress" className="account-retry">Masuk kembali</Link>}</p>}
      {addresses.length ? <ul className="account-records">
        {addresses.map(address => {
          const region = addressRegionLabel(address)
          return <li key={address.id}>
            <div className="account-record-heading"><h3>{address.recipient_name || 'Alamat tersimpan'}</h3>
              {primaryAddress(address) && <span>Alamat utama</span>}
            </div>
            <p>{address.phone}</p>
            <p>{address.address_line}{address.address_detail && <> · {address.address_detail}</>}</p>
            {region && <p>{region}</p>}
            <div className="account-controls">
              <button className="outline-button" type="button" aria-expanded={activeForm === address.id} disabled={busy} onClick={() => openForm(address.id)}>Edit alamat</button>
              <button className="outline-button" type="button" disabled={busy} onClick={() => {
                if (window.confirm('Hapus alamat pengiriman ini?')) void mutate('delete-address', { id: address.id })
              }}>Hapus alamat</button>
            </div>
          </li>
        })}
      </ul> : <p>Belum ada alamat tersimpan.</p>}
    </>
  )
}
