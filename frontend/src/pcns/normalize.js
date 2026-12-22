/**
 * Pure PCNS helpers (no imports, no JSX) so they can be unit-tested with
 * `node --test` without Vite.
 *
 * Inbox rows arrive from the Hub as `{ title: { en, bn }, body: { en, bn } }`.
 * This app has no i18n layer, so the UI prefers `en` and falls back to `bn`.
 */

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const NUMERIC_ID_PATTERN = /^[1-9][0-9]{0,17}$/;

export function validRecordId(value) {
  const id = String(value ?? "");
  return ID_PATTERN.test(id) ? id : null;
}

export function validNotificationId(value) {
  const id = String(value ?? "");
  return ID_PATTERN.test(id) ? id : null;
}

/** Backend integer ids only (used to filter the synthetic `default` company). */
export function isNumericId(value) {
  return NUMERIC_ID_PATTERN.test(String(value ?? ""));
}

/** Normalizes a hub message field into `{ en, bn }` with each side filled. */
export function localize(value) {
  if (value && typeof value === "object") {
    const en = String(value.en ?? value.bn ?? "");
    const bn = String(value.bn ?? value.en ?? "");
    return { en, bn };
  }
  const text = String(value ?? "");
  return { en: text, bn: text };
}

/** English preference with Bangla fallback (no i18n layer in this app). */
export function pickText(value, lang = "en") {
  const { en, bn } = localize(value);
  return lang === "bn" ? bn || en : en || bn;
}

/** Strips the instance app prefix: `hrm.leave.submitted` → `leave.submitted`. */
export function eventSuffix(eventKey) {
  return String(eventKey ?? "").replace(/^[A-Za-z0-9_]+\./, "");
}

/**
 * Only same-origin relative paths are navigated to. Anything else (absolute
 * URLs, protocol-relative `//host`, .. segments) is rejected.
 */
export function safePath(path) {
  if (typeof path !== "string") return null;
  if (!path.startsWith("/") || path.startsWith("//")) return null;
  if (path.includes("..") || /[\r\n\\]/.test(path)) return null;
  return path;
}

export function normalizeInboxItem(row = {}) {
  const recordId = validRecordId(row.record_id);
  return {
    id: String(row.id ?? ""),
    event: row.event_key ?? row.event ?? null,
    title: localize(row.title),
    body: localize(row.body ?? row.message),
    priority: row.priority ?? "normal",
    unread: row.unread ?? !row.read_at,
    createdAt: row.created_at ?? null,
    readAt: row.read_at ?? null,
    routeKey: typeof row.route_key === "string" ? row.route_key : null,
    recordId,
  };
}
