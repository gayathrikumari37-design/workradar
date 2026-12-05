import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react'
import { SIGNALS, Signal, Source } from './data'

export interface Note { text: string; at: number }
export interface SignalState { done?: boolean; snoozedUntil?: number; assignee?: string; notes?: Note[]; feedback?: 'up' | 'down'; dismissed?: boolean }
type StateMap = Record<string, SignalState>
export interface Toast { id: number; msg: string }

interface Ctx {
  states: StateMap
  now: number
  sourceFilter: Source | 'all'
  setSourceFilter: (s: Source | 'all') => void
  personFilter: string
  setPersonFilter: (p: string) => void
  lastSynced: number
  syncing: boolean
  refresh: () => void
  markDone: (id: string, done?: boolean) => void
  snooze: (id: string, hours: number) => void
  unsnooze: (id: string) => void
  assign: (id: string, personId: string | undefined) => void
  addNote: (id: string, text: string) => void
  feedback: (id: string, f: 'up' | 'down') => void
  dismiss: (id: string) => void
  isActive: (s: Signal) => boolean
  score: (s: Signal) => number
  ranked: Signal[]
  toasts: Toast[]
  toast: (msg: string) => void
  resetDemo: () => void
}
const C = createContext<Ctx>(null!)
export const useStore = () => useContext(C)
const KEY = 'workradar.v1'

export function Provider({ children }: { children: ReactNode }) {
  const [states, setStates] = useState<StateMap>(() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} } })
  const [now, setNow] = useState(Date.now())
  const [sourceFilter, setSourceFilter] = useState<Source | 'all'>('all')
  const [personFilter, setPersonFilter] = useState('all')
  const [lastSynced, setLastSynced] = useState(Date.now() - 4 * 60000)
  const [syncing, setSyncing] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(states)) } catch {} }, [states])
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t) }, [])

  const patch = useCallback((id: string, p: Partial<SignalState>) => setStates(s => ({ ...s, [id]: { ...s[id], ...p } })), [])
  const toast = useCallback((msg: string) => {
    const id = Math.random(); setToasts(t => [...t, { id, msg }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 2800)
  }, [])
  const refresh = useCallback(() => {
    setSyncing(true); setTimeout(() => { setSyncing(false); setLastSynced(Date.now()); setNow(Date.now()); toast('Signals refreshed from 4 sources') }, 900)
  }, [toast])

  const isActive = useCallback((s: Signal) => {
    const st = states[s.id] || {}
    return !st.done && !st.dismissed && !(st.snoozedUntil && st.snoozedUntil > now)
  }, [states, now])

  const score = useCallback((s: Signal) => {
    const f = states[s.id]?.feedback
    return s.base + (f === 'up' ? 6 : f === 'down' ? -15 : 0) + Math.min(s.hoursAgo, 48) / 12
  }, [states])

  const ranked = useMemo(() => [...SIGNALS].sort((a, b) => score(b) - score(a)), [score])

  const value: Ctx = {
    states, now, sourceFilter, setSourceFilter, personFilter, setPersonFilter, lastSynced, syncing, refresh,
    markDone: (id, done = true) => { patch(id, { done }); toast(done ? 'Marked done' : 'Reopened') },
    snooze: (id, h) => { patch(id, { snoozedUntil: Date.now() + h * 3600000 }); toast(`Snoozed for ${h}h`) },
    unsnooze: id => { patch(id, { snoozedUntil: undefined }); toast('Snooze removed') },
    assign: (id, pid) => { patch(id, { assignee: pid }); toast(pid ? 'Assigned' : 'Unassigned') },
    addNote: (id, text) => setStates(s => ({ ...s, [id]: { ...s[id], notes: [...(s[id]?.notes || []), { text, at: Date.now() }] } })),
    feedback: (id, f) => { patch(id, { feedback: states[id]?.feedback === f ? undefined : f }); toast('Thanks — ranking updated') },
    dismiss: id => { patch(id, { dismissed: true }); toast('Signal dismissed') },
    isActive, score, ranked, toasts, toast,
    resetDemo: () => { setStates({}); toast('Demo data reset') },
  }
  return <C.Provider value={value}>{children}</C.Provider>
}

export function ago(h: number) {
  if (h < 1) return `${Math.max(1, Math.round(h * 60))}m ago`
  if (h < 24) return `${Math.round(h)}h ago`
  return `${Math.round(h / 24)}d ago`
}
