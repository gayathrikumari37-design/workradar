import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode } from 'react'
import { SIGNALS, Signal, SignalType, Source } from './data'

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
const HOUR = 3600000
export const ATTENTION_TYPES: SignalType[] = ['stale_pr', 'escalation', 'urgent_email', 'overdue']

export const fmtWhen = (t: number) => new Date(t).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })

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
  const nextToast = useRef(0)
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>())
  const later = useCallback((fn: () => void, ms: number) => {
    const t = setTimeout(() => { timers.current.delete(t); fn() }, ms); timers.current.add(t)
  }, [])
  useEffect(() => { const ts = timers.current; return () => ts.forEach(clearTimeout) }, [])

  const toast = useCallback((msg: string) => {
    const id = nextToast.current++; setToasts(t => [...t, { id, msg }]); later(() => setToasts(t => t.filter(x => x.id !== id)), 2800)
  }, [later])
  const refresh = useCallback(() => {
    setSyncing(true); later(() => { setSyncing(false); setLastSynced(Date.now()); setNow(Date.now()); toast('Signals refreshed from 4 sources') }, 900)
  }, [toast, later])

  const isActive = useCallback((s: Signal) => {
    const st = states[s.id] || {}
    return !st.done && !st.dismissed && !(st.snoozedUntil && st.snoozedUntil > now)
  }, [states, now])

  const score = useCallback((s: Signal) => {
    const f = states[s.id]?.feedback
    return s.base + (f === 'up' ? 6 : f === 'down' ? -15 : 0) + Math.min(s.hoursAgo, 48) / 12
  }, [states])

  const ranked = useMemo(() => [...SIGNALS].sort((a, b) => score(b) - score(a)), [score])

  const actions = useMemo(() => ({
    markDone: (id: string, done = true) => { patch(id, { done }); toast(done ? 'Marked done' : 'Reopened') },
    snooze: (id: string, h: number) => { patch(id, { snoozedUntil: Date.now() + h * HOUR }); toast(`Snoozed for ${h}h`) },
    unsnooze: (id: string) => { patch(id, { snoozedUntil: undefined }); toast('Snooze removed') },
    assign: (id: string, pid: string | undefined) => { patch(id, { assignee: pid }); toast(pid ? 'Assigned' : 'Unassigned') },
    addNote: (id: string, text: string) => setStates(s => ({ ...s, [id]: { ...s[id], notes: [...(s[id]?.notes || []), { text, at: Date.now() }] } })),
    feedback: (id: string, f: 'up' | 'down') => { setStates(s => ({ ...s, [id]: { ...s[id], feedback: s[id]?.feedback === f ? undefined : f } })); toast('Thanks — ranking updated') },
    dismiss: (id: string) => { patch(id, { dismissed: true }); toast('Signal dismissed') },
    resetDemo: () => { setStates({}); toast('Demo data reset') },
  }), [patch, toast])

  const value = useMemo<Ctx>(() => ({
    states, now, sourceFilter, setSourceFilter, personFilter, setPersonFilter, lastSynced, syncing, refresh,
    ...actions, isActive, score, ranked, toasts, toast,
  }), [states, now, sourceFilter, personFilter, lastSynced, syncing, refresh, actions, isActive, score, ranked, toasts, toast])
  return <C.Provider value={value}>{children}</C.Provider>
}

export function ago(h: number) {
  if (h < 1) return `${Math.max(1, Math.round(h * 60))}m ago`
  if (h < 24) return `${Math.round(h)}h ago`
  return `${Math.round(h / 24)}d ago`
}
