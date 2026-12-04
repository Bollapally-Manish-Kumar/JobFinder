/** Returns the URL only if it is an absolute http(s) URL; otherwise '#'. */
export function safeUrl(value) {
  if (typeof value !== 'string') return '#';
  const v = value.trim();
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:' ? v : '#';
  } catch {
    return '#';
  }
}
