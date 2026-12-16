export function isTrustedClientOrigin(origin: string | undefined, configured = process.env.CLIENT_ORIGIN) {
  if (!origin) return false
  const allowlist = (configured || 'http://localhost:5000').split(',').map(value => value.trim()).filter(Boolean)
  if (allowlist.includes(origin)) return true
  try {
    const url = new URL(origin)
    if (url.origin !== origin || url.protocol !== 'http:' || url.port !== '5000') return false
    const octets = url.hostname.split('.').map(value => Number(value))
    if (octets.length !== 4 || octets.some(value => !Number.isInteger(value) || value < 0 || value > 255)) return false
    const [first, second] = octets
    return first === 10 || (first === 172 && second >= 16 && second <= 31) || (first === 192 && second === 168)
  } catch {
    return false
  }
}
