import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { explain, readAll, type Row } from './client'

export function useRows(table: string, order: string, ascending = true) {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState('')
  const reload = useCallback(async () => {
    try { setRows(await readAll(table, order, ascending)); setError('') } catch (e) { setError(explain(e as Error)) }
  }, [table, order, ascending])
  useEffect(() => { void reload() }, [reload])
  return { rows, error, reload }
}

export const Head = ({ title, text, children }: { title: string; text?: string; children?: ReactNode }) => (
  <header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-4xl">{title}</h1>{text && <p className="mt-2 max-w-[70ch] text-soft">{text}</p>}</div><div className="flex flex-wrap gap-2">{children}</div></header>
)
export const Problem = ({ children }: { children: ReactNode }) => children ? <p role="alert" className="my-4 border-2 border-crit px-4 py-3 font-semibold text-crit">{children}</p> : null
export const Done = ({ children }: { children: ReactNode }) => <p role="status" className={children ? 'my-4 border-2 border-ok px-4 py-3 font-semibold text-ok' : 'sr-only'}>{children}</p>
export const Loading = () => <p role="status" className="py-8 text-soft">Chargement</p>

export const Tag = ({ tone, children }: { tone: 'ok' | 'warn' | 'bad' | 'mute'; children: ReactNode }) =>
  <span className={`font-semibold whitespace-nowrap ${{ ok: 'text-ok', warn: 'text-watch', bad: 'text-crit', mute: 'text-soft' }[tone]}`}>{children}</span>

export function Table({ head, children, empty }: { head: string[]; children: ReactNode[]; empty: string }) {
  if (!children.length) return <p className="border border-dashed border-line px-5 py-10 text-center text-soft">{empty}</p>
  return <div className="relative overflow-x-auto border border-line bg-panel"><table className="w-full text-left text-[0.95rem] [&_td]:px-4 [&_td]:py-3 [&_td]:align-top [&_th]:px-4 [&_th]:py-3"><thead><tr className="border-b-2 border-ink">{head.map((h) => <th key={h} scope="col" className="whitespace-nowrap">{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead><tbody className="divide-y divide-line">{children}</tbody></table></div>
}

export const toInput = (iso: string | null | undefined) => { if (!iso) return ''; const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16) }
export const fromInput = (v: string) => (v ? new Date(v).toISOString() : null)
