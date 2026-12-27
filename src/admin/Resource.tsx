import { Archive, ArchiveRestore, Pencil, Plus } from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { explain, sb, type Row } from './client'
import { useAdmin } from './AdminApp'
import { Done, fromInput, Head, Loading, Problem, Table, toInput, useRows } from './ui'

export interface Field {
  key: string; label: string; kind?: 'text' | 'number' | 'area' | 'date' | 'select' | 'check'
  options?: { value: string; label: string }[]; required?: boolean; hint?: string; step?: string; pattern?: string; upper?: boolean
}
interface Props {
  table: string; order: string; ascending?: boolean; title: string; text: string; noun: string; feminine?: boolean
  fields: Field[]; blank: () => Record<string, unknown>
  head: string[]; cells: (r: Row) => ReactNode[]
  archive?: 'archived' | 'active'; extra?: (r: Row, reload: () => Promise<void>, fail: (m: string) => void) => ReactNode; name: (r: Row) => string
}

/** Liste, création, modification et archivage. La base reste seule juge des droits. */
export function Resource(p: Props) {
  const { canWrite } = useAdmin()
  const { rows, error, reload } = useRows(p.table, p.order, p.ascending)
  const [edit, setEdit] = useState<Record<string, unknown> | null>(null)
  const [showOld, setShowOld] = useState(false)
  const [fail, setFail] = useState('')
  const [done, setDone] = useState('')
  const [find, setFind] = useState('')
  const isOld = (r: Row) => (p.archive === 'active' ? !r.active : p.archive === 'archived' ? r.archived : false)
  const ok = (m: string) => { setDone(m); setFail('') }
  const e = p.feminine ? 'e' : ''

  const toggle = async (r: Row) => {
    const old = isOld(r)
    const { error } = await sb.from(p.table).update(p.archive === 'active' ? { active: old } : { archived: !old }).eq('id', r.id).select('id').single()
    if (error) return setFail(explain(error))
    ok(`${p.name(r)} : ${old ? 'réactivé' : 'archivé'}${e}.`); await reload()
  }

  if (edit) return <Form {...p} value={edit} onCancel={() => setEdit(null)} onSaved={async () => { setEdit(null); ok('Enregistré.'); await reload() }} />
  const q = find.trim().toLowerCase()
  const listed = rows?.filter((r) => showOld || !isOld(r)) ?? []
  const shown = q ? listed.filter((r) => Object.values(r).some((x) => typeof x === 'string' && x.toLowerCase().includes(q))) : listed
  const old = rows?.filter(isOld).length ?? 0
  return (
    <>
      <Head title={p.title} text={p.text}>
        {old > 0 && <button className="btn btn-line" aria-pressed={showOld} onClick={() => setShowOld(!showOld)}>{showOld ? 'Masquer les archives' : `Voir les archives (${old})`}</button>}
        {canWrite && <button className="btn btn-main" onClick={() => { setDone(''); setFail(''); setEdit(p.blank()) }}><Plus size={18} aria-hidden />Ajouter {p.noun}</button>}
      </Head>
      <Problem>{fail || error}</Problem><Done>{done}</Done>
      {listed.length > 5 && <label className="mb-4 block max-w-sm"><span className="mb-1 block text-sm font-semibold">Filtrer la liste</span><input type="search" className="field" value={find} onChange={(ev) => setFind(ev.target.value)} /></label>}
      {!rows ? !error && <Loading /> : <Table head={[...p.head, '']} empty={q ? 'Aucune ligne ne correspond à ce filtre.' : 'Rien ici pour l’instant.'}>{shown.map((r) => (
        <tr key={r.id} className={isOld(r) ? 'opacity-65' : ''}>{p.cells(r).map((c, i) => <td key={i}>{c}</td>)}
          <td><div className="flex flex-wrap justify-end gap-2">{p.extra?.(r, reload, setFail)}
            {canWrite && <button className="btn btn-line" onClick={() => { setDone(''); setFail(''); setEdit(r) }}><Pencil size={16} aria-hidden />Modifier<span className="sr-only"> {p.name(r)}</span></button>}
            {canWrite && p.archive && <button className="btn btn-line" onClick={() => toggle(r)}>{isOld(r) ? <ArchiveRestore size={16} aria-hidden /> : <Archive size={16} aria-hidden />}{isOld(r) ? 'Réactiver' : 'Archiver'}<span className="sr-only"> {p.name(r)}</span></button>}
          </div></td></tr>))}</Table>}
    </>
  )
}

function Form({ table, fields, noun, value, onCancel, onSaved }: Props & { value: Record<string, unknown>; onCancel: () => void; onSaved: () => void }) {
  const [v, setV] = useState(value)
  const [fail, setFail] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { void window.scrollTo({ top: 0 }) }, [])
  const put = (k: string, x: unknown) => setV((o) => ({ ...o, [k]: x }))
  const save = async (ev: FormEvent) => {
    ev.preventDefault(); setBusy(true)
    const row = Object.fromEntries(fields.map((f) => [f.key, v[f.key] === '' || v[f.key] === undefined ? (f.kind === 'check' ? false : null) : typeof v[f.key] === 'string' && f.kind !== 'date' ? (v[f.key] as string).trim() : v[f.key]]))
    const q = value.id ? sb.from(table).update(row).eq('id', value.id as string) : sb.from(table).insert({ ...Object.fromEntries(Object.entries(value).filter(([k]) => !(k in row))), ...row })
    const { error } = await q.select('id').single()
    setBusy(false)
    if (error) setFail(explain(error)); else onSaved()
  }
  return (
    <form onSubmit={save} className="max-w-4xl">
      <Head title={value.id ? `Modifier ${noun.replace(/^une? /, (m) => (m === 'une ' ? 'la ' : 'le '))}` : `Ajouter ${noun}`} />
      <Problem>{fail}</Problem>
      <div className="paper-edge grid gap-x-6 gap-y-5 rounded-[6px] bg-panel p-5 sm:grid-cols-2 md:p-7">
        {fields.map((f) => {
          const val = (v[f.key] ?? '') as string
          const id = `f-${f.key}`
          const base = { id, className: 'field', required: f.required, 'aria-describedby': f.hint ? `${id}-h` : undefined }
          if (f.kind === 'check') return <label key={f.key} className="flex items-start gap-3 sm:col-span-2"><input type="checkbox" className="mt-1 size-5 accent-[#0369a1]" checked={!!v[f.key]} onChange={(e) => put(f.key, e.target.checked)} /><span><b>{f.label}</b>{f.hint && <span className="block text-sm text-soft">{f.hint}</span>}</span></label>
          return (
            <div key={f.key} className={f.kind === 'area' ? 'sm:col-span-2' : ''}>
              <label htmlFor={id} className="mb-1 block font-semibold">{f.label}{!f.required && <span className="font-normal text-soft"> (facultatif)</span>}</label>
              {f.kind === 'select' ? <select {...base} value={val} onChange={(e) => put(f.key, e.target.value)}><option value="">{f.required ? 'Choisir' : 'Aucun'}</option>{f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                : f.kind === 'area' ? <textarea {...base} rows={3} value={val} onChange={(e) => put(f.key, e.target.value)} />
                : f.kind === 'date' ? <input {...base} type="datetime-local" value={toInput(val)} onChange={(e) => put(f.key, fromInput(e.target.value))} />
                : <input {...base} type={f.kind === 'number' ? 'number' : 'text'} step={f.step ?? 'any'} pattern={f.pattern} value={val} onChange={(e) => put(f.key, f.upper ? e.target.value.toUpperCase() : e.target.value)} />}
              {f.hint && <p id={`${id}-h`} className="mt-1 text-sm text-soft">{f.hint}</p>}
            </div>
          )
        })}
      </div>
      <div className="mt-8 flex gap-3"><button className="btn btn-main" disabled={busy}>{busy ? 'Enregistrement' : 'Enregistrer'}</button><button type="button" className="btn btn-line" onClick={onCancel}>Annuler</button></div>
    </form>
  )
}
