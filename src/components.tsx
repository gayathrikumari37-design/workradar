import { useEffect, useRef, useState, ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Signal, Source, SIGNALS, SOURCE_LABEL, TYPE_LABEL, TEAM, person, initials } from './data'
import { useStore, ago } from './store'

export function Avatar({ id, size = 36 }: { id: string; size?: number }) {
  const p = person(id)
  return <span className="avatar" style={{ width: size, height: size, background: p.color, fontSize: size * 0.38 }} title={p.name}>{initials(p.name)}</span>
}

export function Pop({ label, children, cls = 'btn' }: { label: ReactNode; children: (close: () => void) => ReactNode; cls?: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', h); document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k) }
  }, [])
  return (
    <span className="pop" ref={ref}>
      <button className={cls} onClick={() => setOpen(o => !o)} aria-haspopup="menu" aria-expanded={open}>{label} <span className="caret">▾</span></button>
      {open && <div className="menu" role="menu">{children(() => setOpen(false))}</div>}
    </span>
  )
}

export function SnoozeMenu({ id, cls }: { id: string; cls?: string }) {
  const { snooze } = useStore()
  return <Pop label="Snooze" cls={cls}>{close => [['4 hours', 4], ['Tomorrow morning', 18], ['Next week', 168]].map(([l, h]) =>
    <button key={l as string} role="menuitem" onClick={() => { snooze(id, h as number); close() }}>{l}</button>)}</Pop>
}

export function AssignMenu({ id, cls }: { id: string; cls?: string }) {
  const { states, assign } = useStore()
  const cur = states[id]?.assignee
  return (
    <Pop label={cur ? <>Assigned: {person(cur).name.split(' ')[0]}</> : 'Assign'} cls={cls}>
      {close => <>
        {TEAM.map(p => <button key={p.id} role="menuitem" onClick={() => { assign(id, p.id); close() }}><Avatar id={p.id} size={20} /> {p.name}{cur === p.id && ' ✓'}</button>)}
        {cur && <button role="menuitem" className="danger" onClick={() => { assign(id, undefined); close() }}>Unassign</button>}
      </>}
    </Pop>
  )
}

export function Feedback({ id }: { id: string }) {
  const { states, feedback } = useStore()
  const f = states[id]?.feedback
  return (
    <span className="fb">
      <button className={'icon' + (f === 'up' ? ' on' : '')} aria-label="Helpful" title="Helpful" onClick={() => feedback(id, 'up')}>👍</button>
      <button className={'icon' + (f === 'down' ? ' on' : '')} aria-label="Not helpful" title="Not helpful" onClick={() => feedback(id, 'down')}>👎</button>
    </span>
  )
}

export function Badge({ s }: { s: Signal }) {
  return <span className={`badge b-${s.type}`}>{TYPE_LABEL[s.type]}</span>
}

export function SignalCard({ s, compact }: { s: Signal; compact?: boolean }) {
  const { states, markDone } = useStore()
  const nav = useNavigate()
  const st = states[s.id] || {}
  const p = person(s.personId)
  return (
    <article className={'card sig' + (st.done ? ' is-done' : '')}>
      <div className="sig-head">
        <Avatar id={s.personId} />
        <div className="grow">
          <Link to={`/item/${s.id}`} className="sig-title">{s.title}</Link>
          <div className="meta mono">{SOURCE_LABEL[s.source]} · {s.channel ? s.channel + ' · ' : ''}{s.project} · {p.name}{s.type === 'stale_pr' ? ` · ${s.hoursAgo}h stale` : ` · ${ago(s.hoursAgo)}`}</div>
        </div>
        <Badge s={s} />
      </div>
      <div className="why"><b>Why this surfaced:</b> {s.why}</div>
      {st.assignee && <div className="assigned">Assigned to <b>{person(st.assignee).name}</b></div>}
      <div className="actions">
        <button className="btn primary" onClick={() => nav(`/item/${s.id}`)}>View details</button>
        <a className="btn" href={s.url} target="_blank" rel="noreferrer">↗ Open in {SOURCE_LABEL[s.source]}</a>
        {!compact && <AssignMenu id={s.id} />}
        <button className="btn" onClick={() => markDone(s.id, !st.done)}>{st.done ? 'Reopen' : '✓ Mark done'}</button>
        <SnoozeMenu id={s.id} />
        <span className="grow" />
        <Feedback id={s.id} />
      </div>
    </article>
  )
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return <div className="empty card"><div className="empty-ic">✨</div><h3>{title}</h3><p>{body}</p>{action}</div>
}

export function Filters({ showPeople = false }: { showPeople?: boolean }) {
  const { sourceFilter, setSourceFilter, personFilter, setPersonFilter, isActive } = useStore()
  const active = SIGNALS.filter(isActive)
  const count = (src: string) => src === 'all' ? active.length : active.filter(s => s.source === src).length
  const items: [Source | 'all', string][] = [['all', 'All tools'], ['github', 'GitHub'], ['jira', 'Jira'], ['slack', 'Slack'], ['gmail', 'Gmail']]
  return (
    <div className="chips">
      {items.map(([k, l]) => <button key={k} className={'chip' + (sourceFilter === k ? ' on' : '')} onClick={() => setSourceFilter(k)}>{l} ({count(k)})</button>)}
      {showPeople && (
        <select className="chip sel" value={personFilter} onChange={e => setPersonFilter(e.target.value)} aria-label="Filter by engineer">
          <option value="all">All engineers ({TEAM.length})</option>
          {TEAM.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      )}
    </div>
  )
}
