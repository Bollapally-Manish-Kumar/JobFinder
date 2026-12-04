/**
 * URL scheme validation: only absolute http(s) URLs are accepted.
 */
export function isHttpUrl(value, maxLen = 2048) {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (!v || v.length > maxLen) return false;
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Returns a trimmed http(s) URL or null. Bare domains get https:// prepended. */
export function normalizeHttpUrl(value, maxLen = 200) {
  if (typeof value !== 'string') return null;
  let v = value.trim();
  if (!v) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) v = 'https://' + v;
  return isHttpUrl(v, maxLen) ? v : null;
}
