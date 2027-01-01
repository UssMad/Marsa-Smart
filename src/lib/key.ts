/** Vrai pour une clé Supabase qui contourne les règles d'accès : elle ne doit jamais arriver dans le site. */
export function isSecretKey(key: string): boolean {
  const k = key.trim()
  if (/^(sb_secret_|sbp_)/.test(k)) return true
  try { return JSON.parse(atob(k.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role' } catch { return false }
}
