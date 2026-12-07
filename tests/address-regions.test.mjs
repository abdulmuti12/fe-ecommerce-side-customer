import assert from 'node:assert/strict'
import test from 'node:test'
import { normalizePostalCode, regionOptions, selectRegion } from '../lib/address-regions.mjs'

test('supports Emsifa internal IDs wider than 32 bits and legacy numeric strings', () => {
  assert.deepEqual(regionOptions([
    { subdis_id: 13273011001, subdis_name: 'Sukarasa', code: '32.73.01.1001' },
    { subdis_id: '100', subdis_name: ' Wilayah lama ' },
    { subdis_id: '32.73.01.1001', subdis_name: 'Kode bertitik' },
    { subdis_id: 0, subdis_name: 'ID tidak valid' },
    { subdis_id: true, subdis_name: 'Boolean' },
    { subdis_id: 9007199254740992, subdis_name: 'ID tidak presisi' },
    { subdis_id: 101, subdis_name: '' },
    null,
  ], 'subdis_id', 'subdis_name'), [{ id: 13273011001, name: 'Sukarasa' }, { id: 100, name: 'Wilayah lama' }])
})

test('changing a parent clears dependent selections and clearing the province clears all', () => {
  const province = { id: 32, name: 'Jawa Barat' }
  const city = { id: 3273, name: 'Bandung' }
  const district = { id: 327301, name: 'Sukasari' }
  const otherCity = { id: 3277, name: 'Cimahi' }
  assert.deepEqual(selectRegion([province, city, district], 1, otherCity), [province, otherCity])
  assert.deepEqual(selectRegion([province, city, district], 2, undefined), [province, city])
  assert.deepEqual(selectRegion([province, city], 0, undefined), [])
})

test('preserves leading zeros and treats missing and invalid postal lookups as manual input', () => {
  for (const [value, expected] of [['40152', '40152'], ['01234', '01234'], [1234, '01234'], [null, ''],
    ['', ''], ['00000', ''], ['1234', ''], ['4015X', ''], [123456, ''], [40152.5, '']]) {
    assert.equal(normalizePostalCode(value), expected)
  }
})
