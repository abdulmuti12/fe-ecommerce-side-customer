/** @typedef {{ id: number, name: string }} Region */

/** @param {unknown} rows @param {string} idField @param {string} nameField @returns {Region[]} */
export function regionOptions(rows, idField, nameField) {
  if (!Array.isArray(rows)) return []
  return rows.flatMap(row => {
    if (!row || typeof row !== 'object') return []
    const rawID = row[idField]
    if (typeof rawID !== 'number' && (typeof rawID !== 'string' || !/^[0-9]+$/.test(rawID))) return []
    const id = Number(rawID)
    const name = typeof row[nameField] === 'string' ? row[nameField].trim() : ''
    return Number.isSafeInteger(id) && id > 0 && name ? [{ id, name }] : []
  })
}

/** @param {Region[]} selected @param {number} level @param {Region | undefined} region */
export function selectRegion(selected, level, region) {
  const parents = selected.slice(0, level)
  return region ? [...parents, region] : parents
}

/** @param {unknown} value */
export function normalizePostalCode(value) {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 99999) {
    return String(value).padStart(5, '0')
  }
  return typeof value === 'string' && /^[0-9]{5}$/.test(value) && value !== '00000' ? value : ''
}
