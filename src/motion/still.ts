import { useSyncExternalStore } from 'react'

/** Deux réglages partagés : la pause choisie par le visiteur, et « un film est en lecture ». */
function flag(initial: boolean, onSet?: (v: boolean) => void) {
  let value = initial
  const subs = new Set<() => void>()
  const set = (v: boolean) => { if (v !== value) { value = v; onSet?.(v); subs.forEach((f) => f()) } }
  const use = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => value)
  return { set, use, get: () => value }
}
const mark = (v: boolean) => document.documentElement.toggleAttribute('data-still', v)
const stored = (() => { try { return localStorage.getItem('marsa-pause') === '1' } catch { return false } })()
mark(stored)
export const still = flag(stored, (v) => { mark(v); try { localStorage.setItem('marsa-pause', v ? '1' : '0') } catch { /* sans stockage */ } })
export const filming = flag(false)
