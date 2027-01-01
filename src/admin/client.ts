import { createClient } from '@supabase/supabase-js'
import { SUPABASE_KEY, SUPABASE_URL, supabaseReady } from '../data/backend'

/** Arrivée par le lien « Mot de passe oublié ». À lire avant createClient, qui efface l'adresse. */
export const RECOVERY = /[#&]type=recovery(&|$)/.test(location.hash)

export const sb = createClient(supabaseReady ? SUPABASE_URL : 'https://non-configure.invalid', SUPABASE_KEY || 'non-configure', { auth: { storageKey: 'marsa-admin' } })

/** Base de cet ordinateur (npm run local), et non Supabase. */
export const LOCAL = /^http:\/\/localhost[:/]/.test(SUPABASE_URL)

export type Role = 'super_admin' | 'operator' | 'analyst' | 'visitor'
export interface Profile { id: string; email: string; full_name: string | null; role: Role; active: boolean }
export type Row = Record<string, any> & { id: string }

export const ROLES: Record<Role, string> = { super_admin: 'Super Admin', operator: 'Opérateur', analyst: 'Analyste', visitor: 'Sans accès' }

/** Traduit une erreur de la base en consigne utile. */
export function explain(e: { code?: string; message?: string } | null): string {
  switch (e?.code) {
    case '23505': return 'Cette valeur existe déjà. Choisissez un autre code, une autre adresse de sonde ou un autre champ.'
    case '23514': return 'Une valeur n’est pas acceptée. Vérifiez le format du code, l’ordre des dates et les limites des nombres.'
    case '23502': return 'Un champ obligatoire est vide.'
    case '23503': return 'L’élément lié n’existe plus. Rechargez la page.'
    case '42501': case 'PGRST116': return 'Votre rôle ne permet pas cette action.'
    case 'P0001': return e.message ?? 'Action refusée.'
  }
  if (/fetch|network/i.test(e?.message ?? '')) return 'La base ne répond pas. Vérifiez la connexion, puis réessayez.'
  return `L’opération a échoué : ${e?.message ?? 'erreur inconnue'}`
}

export async function readAll(table: string, order: string, ascending = true): Promise<Row[]> {
  const { data, error } = await sb.from(table).select('*').order(order, { ascending }).limit(1000)
  if (error) throw error
  return data as Row[]
}
