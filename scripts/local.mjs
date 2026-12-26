// MARSA SMART sur cet ordinateur : le site, l'administration et une base PostgreSQL locale (PGlite).
// Mêmes tables et mêmes règles d'accès que Supabase. Écoute uniquement sur cet ordinateur.
import { execFile } from 'node:child_process'
import { createHash, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SITE = path.join(ROOT, 'dist-poste')
const DATA = process.env.MARSA_DONNEES || path.join(ROOT, '.local', 'base')
const PORT = Number(process.env.MARSA_PORT) || 4180
const EMAIL = 'admin@marsa.local'
const HOUR = 3600
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml', ico: 'image/x-icon', woff2: 'font/woff2', mp4: 'video/mp4', pdf: 'application/pdf', txt: 'text/plain' }

const sha = (s) => createHash('sha256').update(s).digest('hex')
const hash = (p, salt = randomBytes(16).toString('hex')) => `${salt}:${scryptSync(p, salt, 64).toString('hex')}`
const same = (p, h) => timingSafeEqual(Buffer.from(hash(p, h.split(':')[0])), Buffer.from(h))
const newPassword = () => Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[randomInt(31)]).join('')).join('-')

let db
async function openDb() {
  mkdirSync(DATA, { recursive: true })
  db = new PGlite(DATA)
  const ready = (await db.query(`select to_regclass('public.settings') is not null as ok`)).rows[0].ok
  if (!ready) {
    await db.exec(`
      do $$ begin create role anon; exception when duplicate_object then null; end $$;
      do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
      create schema if not exists auth;
      create table if not exists auth.users (id uuid primary key default gen_random_uuid(), email text unique, pw text not null);
      create table if not exists auth.tokens (token text primary key, uid uuid not null references auth.users (id), kind text not null, expires timestamptz not null);
      create or replace function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('request.uid', true), '')::uuid $f$;
      grant usage on schema auth, public to anon, authenticated;
      grant execute on function auth.uid() to anon, authenticated;`)
    await db.exec(readFileSync(path.join(ROOT, 'supabase/migrations/0001_marsa_smart.sql'), 'utf8'))
  }
  const exists = (await db.query('select 1 from auth.users where email = $1', [EMAIL])).rows.length
  if (exists && !process.argv.includes('--nouveau-mot-de-passe')) return null
  const password = newPassword()
  if (exists) await db.query('update auth.users set pw = $1 where email = $2', [hash(password), EMAIL])
  else {
    await db.query('insert into auth.users (email, pw) values ($1, $2)', [EMAIL, hash(password)])
    await db.query(`update public.profiles set role = 'super_admin' where email = $1`, [EMAIL])
  }
  await db.query('delete from auth.tokens')
  return password
}

/** Exécute une requête avec le rôle Postgres et l'identité de l'appelant : les règles RLS s'appliquent. */
const as = (uid, sql, params = []) => db.transaction(async (tx) => {
  await tx.query(`select set_config('request.uid', $1, true)`, [uid ?? ''])
  await tx.exec(`set local role ${uid ? 'authenticated' : 'anon'}`)
  return (await tx.query(sql, params)).rows
})

const userOf = async (uid) => {
  const u = (await db.query('select id, email from auth.users where id = $1', [uid])).rows[0]
  return { ...u, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' }
}
async function openSession(uid) {
  const access = `local.${randomBytes(32).toString('hex')}.x`, refresh = randomBytes(32).toString('hex')
  await db.query(`delete from auth.tokens where expires < now()`)
  await db.query(`insert into auth.tokens values ($1, $3, 'access', now() + interval '1 hour'), ($2, $3, 'refresh', now() + interval '7 days')`, [sha(access), sha(refresh), uid])
  return { access_token: access, refresh_token: refresh, token_type: 'bearer', expires_in: HOUR, expires_at: Math.floor(Date.now() / 1000) + HOUR, user: await userOf(uid) }
}
const find = async (token, kind) => (await db.query('select uid from auth.tokens where token = $1 and kind = $2 and expires > now()', [sha(token), kind])).rows[0]?.uid

let failures = 0, blockedUntil = 0
class Refus extends Error { constructor(status, code, message) { super(message); this.status = status; this.code = code } }
const NAME = /^[a-z_]{1,40}$/, TABLES = ['profiles', 'crates', 'sensors', 'sessions', 'lots', 'events', 'alerts', 'settings', 'audit_logs']
const names = (list) => { if (!list.length || !list.every((n) => NAME.test(n))) throw new Refus(400, 'local', 'Colonne invalide'); return list }

async function auth(url, method, body, uid) {
  const what = url.pathname.slice(9)
  if (what === 'token' && method === 'POST') {
    if (url.searchParams.get('grant_type') === 'refresh_token') {
      const owner = await find(String(body.refresh_token ?? ''), 'refresh')
      if (!owner) throw new Refus(400, 'refresh_token_not_found', 'Session terminée')
      await db.query('delete from auth.tokens where token = $1', [sha(String(body.refresh_token))])
      return openSession(owner)
    }
    if (Date.now() < blockedUntil) throw new Refus(429, 'over_request_rate_limit', 'Trop d’essais')
    const u = (await db.query('select id, pw from auth.users where email = $1', [String(body.email ?? '').trim().toLowerCase()])).rows[0]
    if (!u || !same(String(body.password ?? ''), u.pw)) {
      if (++failures >= 6) { failures = 0; blockedUntil = Date.now() + 60_000 }
      throw new Refus(400, 'invalid_credentials', 'Invalid login credentials')
    }
    failures = 0
    return openSession(u.id)
  }
  if (!uid) throw new Refus(401, 'no_authorization', 'Connexion nécessaire')
  if (what === 'logout') { await db.query('delete from auth.tokens where uid = $1', [uid]); return undefined }
  if (what === 'user') {
    if (method === 'PUT') {
      const p = String(body.password ?? '')
      if (p.length < 12) throw new Refus(422, 'weak_password', '12 caractères au minimum.')
      await db.query('update auth.users set pw = $1 where id = $2', [hash(p), uid])
    }
    return userOf(uid)
  }
  throw new Refus(404, 'local', 'Non disponible sur la base locale')
}

async function rest(url, method, body, uid, single) {
  const table = url.pathname.slice(9)
  if (table === 'rpc/log_action' && method === 'POST') { await as(uid, 'select public.log_action($1)', [body.kind]); return undefined }
  if (!TABLES.includes(table)) throw new Refus(404, 'local', 'Table inconnue')
  const select = url.searchParams.get('select') ?? '*'
  const cols = select === '*' ? null : names(select.split(','))
  const id = url.searchParams.get('id')?.replace(/^eq\./, '')
  let rows
  if (method === 'GET') {
    const [order, dir] = (url.searchParams.get('order') ?? '').split('.')
    if (order) names([order])
    rows = (await as(uid, `select coalesce(json_agg(x), '[]') as j from (select ${cols ?? '*'} from public.${table}${id ? ' where id = $1' : ''}${order ? ` order by ${order} ${dir === 'desc' ? 'desc' : 'asc'}` : ''} limit 1000) x`, id ? [id] : []))[0].j
  } else {
    const keys = names(Object.keys(body)), json = JSON.stringify(body)
    const from = `json_populate_record(null::public.${table}, $1::text::json) r`
    if (method === 'POST') rows = await as(uid, `insert into public.${table} (${keys}) select ${keys.map((k) => `r.${k}`)} from ${from} returning ${cols ?? '*'}`, [json])
    else if (method === 'PATCH' && id) rows = await as(uid, `update public.${table} t set ${keys.map((k) => `${k} = r.${k}`)} from ${from} where t.id = $2 returning ${(cols ?? ['id']).map((c) => `t.${c}`)}`, [json, id])
    else throw new Refus(405, 'local', 'Action non disponible')
  }
  if (!single) return rows
  if (rows.length !== 1) throw new Refus(406, 'PGRST116', 'Aucune ligne')
  return rows[0]
}

function file(req, res, pathname) {
  let f = path.join(SITE, decodeURIComponent(pathname))
  if (!f.startsWith(SITE) || !existsSync(f) || statSync(f).isDirectory()) f = path.join(SITE, 'index.html')
  const size = statSync(f).size, head = { 'content-type': TYPES[f.split('.').pop()] ?? 'application/octet-stream', 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff' }
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '')
  const start = range ? +range[1] : 0, end = range?.[2] ? Math.min(+range[2], size - 1) : size - 1
  if (start > end) { res.writeHead(416); return res.end() }
  res.writeHead(range ? 206 : 200, { ...head, 'content-length': end - start + 1, ...(range && { 'content-range': `bytes ${start}-${end}/${size}` }) })
  res.end(readFileSync(f).subarray(start, end + 1))
}

const server = http.createServer(async (req, res) => {
  const send = (status, data) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(data === undefined ? '' : JSON.stringify(data)) }
  try {
    // Un autre site ne doit pas pouvoir se faire passer pour celui-ci.
    if (![`localhost:${PORT}`, `127.0.0.1:${PORT}`].includes(req.headers.host)) return send(403, { message: 'Adresse refusée' })
    const url = new URL(req.url, `http://localhost:${PORT}`)
    if (!/^\/(auth|rest)\/v1\//.test(url.pathname)) return file(req, res, url.pathname)
    let raw = ''
    for await (const c of req) { raw += c; if (raw.length > 1e6) throw new Refus(413, 'local', 'Trop de données') }
    const body = raw ? JSON.parse(raw) : {}
    const bearer = (req.headers.authorization ?? '').replace('Bearer ', '')
    const uid = bearer.startsWith('local.') ? await find(bearer, 'access') : undefined
    if (bearer.startsWith('local.') && !uid) throw new Refus(401, 'PGRST301', 'Session terminée')
    const data = url.pathname.startsWith('/auth') ? await auth(url, req.method, body, uid) : await rest(url, req.method, body, uid, (req.headers.accept ?? '').includes('pgrst.object'))
    send(data === undefined ? 204 : 200, data)
  } catch (e) { send(e.status ?? (e.code === '42501' ? 403 : 400), { code: e.code, message: e.message }) }
})

server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `MARSA SMART est déjà ouvert : http://localhost:${PORT}/admin` : e.message); process.exit(1) })
// Le port d'abord : il empêche deux programmes d'ouvrir la même base.
server.listen(PORT, 'localhost', async () => {
  const password = await openDb().catch((e) => { console.error('La base locale ne s’ouvre pas :', e.message); process.exit(1) })
  const address = `http://localhost:${PORT}/admin`
  console.log(`\n  Administration : ${address}\n  Email          : ${EMAIL}`)
  console.log(password ? `  Mot de passe   : ${password}\n\n  Notez-le : il ne sera plus affiché. Changez-le après la première connexion.` : '  Mot de passe   : celui que vous avez déjà. Oublié ? npm run local -- --nouveau-mot-de-passe')
  console.log('\n  Gardez cette fenêtre ouverte. Ctrl+C pour arrêter.\n')
  if (process.argv.includes('--ouvrir')) execFile(process.platform === 'win32' ? 'explorer.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open', [address], () => {})
})
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, async () => { await db?.close(); process.exit(0) })
