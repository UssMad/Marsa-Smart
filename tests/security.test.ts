import { beforeAll, describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { isSecretKey } from '../src/lib/key'
import { createDb, USERS } from './db'

let as: Awaited<ReturnType<typeof createDb>>['as']
let ids: { a: string; b: string; s: string }
beforeAll(async () => {
  ({ as } = await createDb())
  const c = await as<{ id: string; code: string }>('super', 'select id, code from crates order by code')
  const [s] = await as<{ id: string }>('operator', `insert into sessions (name, crate_a, crate_b, status, started_at, notes) values ('Essai', $1, $2, 'running', now(), 'secret') returning id`, [c[0].id, c[1].id])
  ids = { a: c[0].id, b: c[1].id, s: s.id }
  await as('operator', `insert into lots (code, species, crate_id, session_id, notes, destination) values ('LOT-PRIVE', 'Sardine', $1, $2, 'secret', 'Client X')`, [ids.a, ids.s])
}, 60_000)

const denied = /permission denied|row-level security/

describe('visiteur non connecté', () => {
  it('ne voit rien tant que rien n’est publié', async () => {
    for (const t of ['crates(id)', 'sessions(id)', 'lots(id)', 'events(id)', 'sensors(field)']) {
      const [table, col] = t.split(/[()]/)
      expect(await as('anon', `select ${col} from ${table}`), table).toHaveLength(0)
    }
  })
  it('voit le lot publié, sans notes ni destination', async () => {
    await as('operator', `update lots set published = true where code = 'LOT-PRIVE'`)
    expect(await as('anon', 'select code, species from lots')).toEqual([{ code: 'LOT-PRIVE', species: 'Sardine' }])
    for (const c of ['notes', 'destination', '*']) await expect(as('anon', `select ${c} from lots`)).rejects.toThrow(denied)
  })
  it('ne lit pas les adresses de sondes, les comptes, les alertes ni le journal', async () => {
    for (const q of ['select onewire_address from sensors', 'select id from profiles', 'select id from alerts', 'select id from audit_logs']) await expect(as('anon', q), q).rejects.toThrow(denied)
  })
  it('n’écrit nulle part et n’appelle pas les fonctions internes', async () => {
    for (const q of [`insert into crates (code, cooling) values ('X-1', 'ice')`, `update settings set temp_max = 3`, `delete from lots`, `select log_action('login')`]) await expect(as('anon', q), q).rejects.toThrow(denied)
  })
})

describe('compte connecté sans rôle', () => {
  it('ne voit que son profil et ne peut pas se promouvoir', async () => {
    expect(await as('visitor', 'select id from profiles')).toEqual([{ id: USERS.visitor }])
    expect(await as('visitor', 'select id from lots')).toHaveLength(0)
    expect(await as('visitor', `update profiles set role = 'super_admin' returning id`)).toHaveLength(0)
    await expect(as('visitor', `insert into crates (code, cooling) values ('X-2', 'ice')`)).rejects.toThrow(denied)
  })
})

describe('analyste et opérateur', () => {
  it('l’analyste lit mais ne modifie pas', async () => {
    expect((await as('analyst', 'select id from lots')).length).toBe(1)
    expect(await as('analyst', `update lots set species = 'x' returning id`)).toHaveLength(0)
  })
  it('l’opérateur ne touche ni aux seuils, ni aux rôles, ni au journal', async () => {
    expect(await as('operator', 'update settings set temp_max = 3 returning id')).toHaveLength(0)
    expect(await as('operator', `update profiles set role = 'super_admin' returning id`)).toHaveLength(0)
    expect(await as('operator', 'select id from audit_logs')).toHaveLength(0)
  })
})

describe('auteur des événements', () => {
  it('est le compte connecté, et personne ne peut en écrire un autre', async () => {
    const [e] = await as<any>('operator', `insert into events (session_id, type, happened_at) values ($1, 'ice', now()) returning id, created_by`, [ids.s])
    expect(e.created_by).toBe(USERS.operator)
    await as('operator', `update events set comment = 'ok' where id = $1`, [e.id])
    await expect(as('operator', `insert into events (session_id, type, happened_at, created_by) values ($1, 'ice', now(), $2)`, [ids.s, USERS.super])).rejects.toThrow(denied)
    await expect(as('super', `update events set created_by = $2 where id = $1`, [e.id, USERS.analyst])).rejects.toThrow(denied)
  })
})

describe('mise en ligne', () => {
  const headers: { key: string; value: string }[] = JSON.parse(readFileSync('vercel.json', 'utf8')).headers[0].headers
  it('refuse une clé secrète, accepte une clé publique', () => {
    const jwt = (role: string) => `x.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.x`
    for (const k of ['sb_secret_abc', ' sb_secret_abc', jwt('service_role')]) expect(isSecretKey(k), k).toBe(true)
    for (const k of ['sb_publishable_abc', jwt('anon'), 'base-locale', '']) expect(isSecretKey(k), k).toBe(false)
  })
  it('la politique de contenu autorise exactement les scripts écrits dans les pages', () => {
    const csp = headers.find((h) => h.key === 'Content-Security-Policy')!.value
    const wanted = ['index.html', 'public/maquette/index.html'].flatMap((f) => [...readFileSync(f, 'utf8').replace(/\r\n/g, '\n').matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`))
    expect(csp.match(/'sha256-[^']+'/g)!.sort()).toEqual(wanted.sort())
  })
  it('Netlify et Vercel envoient les mêmes en-têtes', () => {
    expect(readFileSync('public/_headers', 'utf8').replace(/\r\n/g, '\n')).toBe(`/*\n${headers.map((h) => `  ${h.key}: ${h.value}\n`).join('')}`)
  })
})

describe('Super Admin et intégrité', () => {
  it('personne n’efface ni ne réécrit le journal', async () => {
    for (const q of ['delete from audit_logs', `update audit_logs set action = 'x'`, `insert into audit_logs (action, resource) values ('a','b')`, 'delete from lots', 'delete from sessions']) await expect(as('super', q), q).rejects.toThrow(denied)
  })
  it('le journal garde auteur, ancienne et nouvelle valeur', async () => {
    await as('super', 'update settings set temp_max = 2.5')
    const [l] = await as<any>('super', `select * from audit_logs where resource = 'settings' and action = 'update'`)
    expect(l).toMatchObject({ actor: USERS.super, old_value: { temp_max: 2 }, new_value: { temp_max: 2.5 } })
  })
  it('garde toujours un Super Admin actif', async () => {
    await expect(as('super', `update profiles set role = 'analyst' where id = $1`, [USERS.super])).rejects.toThrow(/au moins un Super Admin/)
  })
  it('un compte désactivé perd ses droits tout de suite', async () => {
    await as('super', 'update profiles set active = false where id = $1', [USERS.analyst])
    expect(await as('analyst', 'select id from lots')).toHaveLength(0)
  })
  it('refuse deux sessions en cours, des caisses inversées et des dates impossibles', async () => {
    const add = (a: string, b: string, extra = `'running', now(), null`) => as('operator', `insert into sessions (name, crate_a, crate_b, status, started_at, ended_at) values ('X', $1, $2, ${extra})`, [a, b])
    await expect(add(ids.a, ids.b)).rejects.toThrow(/déjà en cours/)
    await expect(add(ids.b, ids.a, `'draft', null, null`)).rejects.toThrow(/plaques/)
    await expect(add(ids.a, ids.b, `'ended', now(), now() - interval '1 hour'`)).rejects.toThrow(/check/)
    await expect(as('operator', `insert into lots (code) values ('LOT-PRIVE')`)).rejects.toThrow(/duplicate/)
  })
})
