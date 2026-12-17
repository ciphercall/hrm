/**
 * Sector display helpers.
 *
 * `sectorCode` is the integer, system-managed sector identifier shared across
 * the ERP projects. HRM assigns it when a sector is created; every other
 * surface only displays it. Rows may expose it in several shapes:
 *
 *   { sectorCode: 501 }
 *   { sector: { sectorCode: 501 } }
 *   { runningSectorCode: 501 }
 *
 * Older API payloads may send the code as a numeric string, so every read goes
 * through a `Number` guard. When no code is available we render `—` and never
 * fall back to the local row id.
 */

export const NO_SECTOR_CODE = '—';

/** Coerce a raw code value into an integer, or `null` when unavailable. */
export function toSectorCode(value) {
  if (value === null || value === undefined || value === '') return null;
  const code = Number(value);
  return Number.isFinite(code) ? code : null;
}

/** Resolve the integer sector code from a flattened or nested row. */
export function sectorCodeOf(row) {
  if (row === null || row === undefined) return null;
  if (typeof row !== 'object') return toSectorCode(row);

  const candidates = [
    row.sectorCode,
    row.sector_code,
    row.runningSectorCode,
    row.running_sector_code,
    row.sector?.sectorCode,
    row.sector?.sector_code,
    row.providerConsumerRecord?.provider?.sectorCode,
  ];

  for (const candidate of candidates) {
    const code = toSectorCode(candidate);
    if (code !== null) return code;
  }

  return null;
}

/** Render a sector code for display, `—` when the row has none. */
export function sectorCodeText(row) {
  const code = sectorCodeOf(row);
  return code === null ? NO_SECTOR_CODE : String(code);
}

/** Resolve the sector display name from a flattened or nested row. */
export function sectorNameOf(row) {
  if (row === null || row === undefined) return '';
  if (typeof row !== 'object') return String(row);

  const candidates = [
    row.sector?.name,
    row.sectorName,
    row.sector_name,
    row.name,
    row.messName,
    row.sector?.messName,
  ];

  for (const candidate of candidates) {
    if (candidate !== null && candidate !== undefined && String(candidate).trim() !== '') {
      return String(candidate).trim();
    }
  }

  return '';
}

/** Compose `Name (code)`; `—` when the row carries no sector information. */
export function sectorLabelOf(row) {
  const name = sectorNameOf(row);
  const code = sectorCodeOf(row);

  if (!name) return code === null ? NO_SECTOR_CODE : `Sector #${code}`;
  return code === null ? name : `${name} (${code})`;
}

/**
 * Join several sectors for multi-sector rows.
 * Accepts sector objects, names, ids-with-codes or plain strings.
 */
export function sectorNamesWithCodes(list, separator = ' · ') {
  if (!Array.isArray(list) || list.length === 0) return NO_SECTOR_CODE;
  const labels = list
    .map(item => {
      if (typeof item === 'string') return item.trim();
      // A bare id cannot be rendered as a label - never fall back to row ids.
      if (typeof item === 'number') return '';
      return sectorLabelOf(item);
    })
    .filter(label => label && label !== NO_SECTOR_CODE);
  return labels.length ? labels.join(separator) : NO_SECTOR_CODE;
}

export default {
  NO_SECTOR_CODE,
  toSectorCode,
  sectorCodeOf,
  sectorCodeText,
  sectorNameOf,
  sectorLabelOf,
  sectorNamesWithCodes,
};
