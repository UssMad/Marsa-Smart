import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

export const USERS = { super: '00000000-0000-4000-8000-000000000001', operator: '00000000-0000-4000-8000-000000000002', analyst: '00000000-0000-4000-8000-000000000003', visitor: '00000000-0000-4000-8000-000000000004' }

/** PostgreSQL local avec le minimum de Supabase : schéma auth, rôles, et ses droits par défaut trop larges. */
export async function createDb() {
  const db = new PGlite()
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;`)
  for (const f of readdirSync('supabase/migrations').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'))
  for (const [k, id] of Object.entries(USERS)) await db.query('insert into auth.users values ($1, $2)', [id, `${k}@test.local`])
  await db.exec(`update profiles set role = 'super_admin' where id = '${USERS.super}'; update profiles set role = 'operator' where id = '${USERS.operator}'; update profiles set role = 'analyst' where id = '${USERS.analyst}';`)
  /** Exécute une requête comme le ferait l'API : rôle Postgres et identité de l'appelant. */
  const as = <T = Record<string, unknown>>(who: keyof typeof USERS | 'anon', sql: string, params: unknown[] = []) =>
    db.transaction(async (tx) => {
      await tx.query(`select set_config('request.uid', $1, true)`, [who === 'anon' ? '' : USERS[who]])
      await tx.exec(`set local role ${who === 'anon' ? 'anon' : 'authenticated'}`)
      return (await tx.query<T>(sql, params)).rows
    }) as Promise<T[]>
  return { db, as }
}
