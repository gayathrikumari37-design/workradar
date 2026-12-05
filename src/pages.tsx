import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { SIGNALS, TEAM, SOURCE_LABEL, person, sig, Signal } from './data'
import { useStore, ago } from './store'
import { Avatar, Badge, Empty, Feedback, Filters, SignalCard, SnoozeMenu, AssignMenu } from './components'

function useVisible() {
  const { isActive, ranked, sourceFilter, personFilter } = useStore()
  return useMemo(() => ranked.filter(s => !s.activity || s.base > 25 || !s.activity).filter(isActive)
    .filter(s => sourceFilter === 'all' || s.source === sourceFilter)
    .filter(s => personFilter === 'all' || s.personId === personFilter), [ranked, isActive, sourceFilter, personFilter])
}

/** Mock "AI" briefing generated from the live signal set so it reacts to actions. */
function buildBriefing(active: Signal[]) {
  const attention = active.filter(s => ['stale_pr', 'escalation', 'urgent_email', 'overdue'].includes(s.type) && s.base >= 75)
  const blocked = active.filter(s => s.blocker)
  const people = [...new Set(blocked.map(s => s.personId))]
  const top = active.filter(s => !s.activity || s.type !== 'activity')[0]
  const lines = [
    top ? `Your single highest-risk item is “${top.title}” — ${top.why.replace(/\.$/, '').toLowerCase()}.` : 'Nothing is on fire — your queue is clear.',
    people.length ? `${people.length} engineer${people.length > 1 ? 's are' : ' is'} blocked (${people.map(p => person(p).name.split(' ')[0]).join(', ')}); the Monday Checkout v2 cut depends on unblocking PR #1847, ENG-412 and ENG-419 together.` : 'No one is currently blocked.',
    active.some(s => s.id === 'gm-soc2') ? 'You personally owe one deadline today: the SOC2 access-review sign-off by 4:00 PM.' : 'Your personal deadlines are handled.',
  ]
  return { attention, blocked, lines }
}

export function Dashboard() {
  const { isActive, ranked, sourceFilter, personFilter, states, now } = useStore()
  const nav = useNavigate()
  const [loading, setLoading] = useState(false)
  const [gen, setGen] = useState(0)
  const regen = () => { setLoading(true); setTimeout(() => { setLoading(false); setGen(g => g + 1) }, 1100) }
  const passes = (s: Signal) => isActive(s) && (sourceFilter === 'all' || s.source === sourceFilter) && (personFilter === 'all' || s.personId === personFilter)
  const all = ranked.filter(passes)
  const b = buildBriefing(ranked.filter(isActive))
  const attention = all.filter(s => ['stale_pr', 'escalation', 'urgent_email', 'overdue'].includes(s.type)).slice(0, 3)
  const top = all.filter(s => s.type !== 'activity').slice(0, 3)
  const blocked = all.filter(s => s.blocker).slice(0, 4)
  const happened = SIGNALS.filter(s => s.activity && s.hoursAgo <= 24 && passes(s)).sort((a, b) => a.hoursAgo - b.hoursAgo)
  const snoozedCount = SIGNALS.filter(s => (states[s.id]?.snoozedUntil || 0) > now).length

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Morning briefing — Friday, Dec 5</h1>
          <p className="sub">{TEAM.length} engineers across Checkout v2 &amp; Core API · <b>{attention.length} items need attention</b> before noon.</p>
        </div>
        <Filters />
      </header>

      <section className="card ai">
        <div className="ai-head">
          <span className="ai-tag">✦ AI summary</span>
          <span className="mono muted">Based on {all.length} active signals · sources cited below</span>
          <span className="grow" />
          <button className="btn small" onClick={regen} disabled={loading}>{loading ? 'Generating…' : '↻ Regenerate'}</button>
        </div>
        {loading ? <div className="skeleton-lines"><i /><i /><i /></div> :
          <ul key={gen} className="ai-lines">{b.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}
        <div className="ai-src">{b.attention.slice(0, 4).map(s => <Link key={s.id} to={`/item/${s.id}`} className="src-chip">{SOURCE_LABEL[s.source]} · {s.title.split(':')[0]}</Link>)}</div>
      </section>

      <div className="grid2">
        <div>
          <SectionTitle icon="⚠️" title="Needs immediate attention" right={<Link to="/feed" className="link">View all signals</Link>} />
          {attention.length ? attention.map(s => <SignalCard key={s.id} s={s} compact />) : <Empty title="Nothing needs attention" body="No stale PRs, escalations or urgent emails match your filters." />}

          <SectionTitle icon="📋" title="Top work for the day" right={<span className="mono muted">AI-ranked · {top.length} priorities</span>} />
          <div className="card list">
            {top.length ? top.map((s, i) => (
              <button key={s.id} className="row" onClick={() => nav(`/item/${s.id}`)}>
                <span className="rank mono">#{i + 1}</span>
                <span className="grow">
                  <span className="row-title">{s.title}</span>
                  <span className="row-why">Why this surfaced: {s.why}</span>
                  <span className="meta mono">{SOURCE_LABEL[s.source]} · {s.project} · {s.status}</span>
                </span>
                <span className="chev">›</span>
              </button>)) : <div className="pad muted">No priorities match your filters.</div>}
          </div>
        </div>

        <div>
          <SectionTitle icon="🚫" title="Who is blocked" right={<span className="mono muted">{new Set(blocked.map(s => s.personId)).size} of {TEAM.length} engineers</span>} />
          <div className="card list">
            {blocked.length ? blocked.map(s => <BlockedRow key={s.id} s={s} />) : <div className="pad muted">🎉 Nobody is blocked right now.</div>}
          </div>

          <SectionTitle icon="🕒" title="What happened today" right={<span className="mono muted">Last 24h</span>} />
          <div className="card timeline">
            {happened.length ? happened.map(s => (
              <Link key={s.id} to={`/item/${s.id}`} className="tl">
                <span className="mono tl-time">{s.hoursAgo < 1 ? `${Math.round(s.hoursAgo * 60)}m ago` : `${Math.round(s.hoursAgo)}h ago`}</span>
                <span><span className="row-title">{s.title}</span><span className="meta">{SOURCE_LABEL[s.source]} · {s.type === 'activity' ? s.summary : s.status}</span></span>
              </Link>)) : <div className="pad muted">No activity matches your filters.</div>}
          </div>
        </div>
      </div>
      {snoozedCount > 0 && <p className="muted center">{snoozedCount} snoozed item{snoozedCount > 1 ? 's' : ''} hidden · they return automatically.</p>}
    </>
  )
}

function BlockedRow({ s }: { s: Signal }) {
  const { toast } = useStore()
  const nav = useNavigate()
  const p = person(s.personId)
  const age = s.blockedAge || 0
  return (
    <div className="row blocked">
      <Avatar id={s.personId} />
      <div className="grow">
        <div><b>{p.name}</b> <span className={'age mono' + (age > 24 ? ' hot' : '')}>{age}h</span></div>
        <div className="row-why">{s.blocker}</div>
        <div className="meta mono">{SOURCE_LABEL[s.source]} · {s.project}</div>
      </div>
      <div className="col">
        <button className="btn small" onClick={() => toast(`Nudge draft copied for ${p.name.split(' ')[0]}`)}>Ping</button>
        <button className="btn small" onClick={() => nav(`/item/${s.id}`)}>Inspect</button>
      </div>
    </div>
  )
}

function SectionTitle({ icon, title, right }: { icon: string; title: string; right?: React.ReactNode }) {
  return <div className="sec-title"><h2><span>{icon}</span> {title}</h2>{right}</div>
}

export function Feed() {
  const items = useVisible().filter(s => s.type !== 'activity' || s.base > 25)
  const { personFilter, setSourceFilter, setPersonFilter } = useStore()
  const [limit, setLimit] = useState(6)
  const shown = items.slice(0, limit)
  return (
    <>
      <header className="page-head">
        <div><h1>Priority feed</h1><p className="sub">All normalized signals from the last 24 hours, ranked by blocker impact and urgency.</p></div>
        <Filters showPeople />
      </header>
      {shown.map(s => <SignalCard key={s.id} s={s} />)}
      {!items.length && <Empty title="No signals match" body="Try clearing your filters. Snoozed and completed items are hidden." action={<button className="btn primary" onClick={() => { setSourceFilter('all'); setPersonFilter('all') }}>Clear filters</button>} />}
      {items.length > limit && <div className="center"><button className="btn" onClick={() => setLimit(l => l + 6)}>Show more</button></div>}
      <p className="mono muted foot-note">Showing {shown.length} of {items.length} signals{personFilter !== 'all' ? ` for ${person(personFilter).name}` : ''}</p>
      <SnoozedAndDone />
    </>
  )
}

function SnoozedAndDone() {
  const { states, now, unsnooze, markDone } = useStore()
  const parked = SIGNALS.filter(s => states[s.id]?.done || (states[s.id]?.snoozedUntil || 0) > now)
  if (!parked.length) return null
  return (
    <details className="card parked"><summary>Done &amp; snoozed ({parked.length})</summary>
      {parked.map(s => (
        <div className="row" key={s.id}>
          <span className="grow"><Link to={`/item/${s.id}`} className="row-title">{s.title}</Link>
            <span className="meta mono">{states[s.id]?.done ? 'Done' : `Snoozed until ${new Date(states[s.id]!.snoozedUntil!).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}`}</span></span>
          <button className="btn small" onClick={() => states[s.id]?.done ? markDone(s.id, false) : unsnooze(s.id)}>{states[s.id]?.done ? 'Reopen' : 'Wake now'}</button>
        </div>))}
    </details>
  )
}

export function SearchPage() {
  const [params, setParams] = useSearchParams()
  const q = (params.get('q') || '').trim()
  const [src, setSrc] = useState<string>('all')
  const [range, setRange] = useState<'7d' | '30d'>('7d')
  const maxH = range === '7d' ? 168 : 720
  const base = useMemo(() => q ? SIGNALS.filter(s => s.hoursAgo <= maxH && [s.title, s.summary, s.why, s.project, person(s.personId).name, s.channel || ''].join(' ').toLowerCase().includes(q.toLowerCase())) : [], [q, maxH])
  const results = base.filter(s => src === 'all' || s.source === src)
  const cnt = (k: string) => base.filter(s => s.source === k).length
  const hl = (t: string) => { if (!q) return t; const i = t.toLowerCase().indexOf(q.toLowerCase()); return i < 0 ? t : <>{t.slice(0, i)}<mark>{t.slice(i, i + q.length)}</mark>{t.slice(i + q.length)}</> }
  const [draft, setDraft] = useState(q)
  return (
    <>
      <header className="page-head"><div><h1>Search signals</h1><p className="sub">Find PRs, Jira tickets, Slack discussions and emails across your connected tools.</p></div></header>
      <form className="searchbar" onSubmit={e => { e.preventDefault(); setParams(draft ? { q: draft } : {}) }}>
        <input autoFocus value={draft} onChange={e => setDraft(e.target.value)} placeholder="Try “webhook”, “Stripe”, “Marcus”…" aria-label="Search" />
        <button className="btn primary">Search</button>
      </form>
      <div className="chips" style={{ margin: '14px 0' }}>
        <button className="chip on" onClick={() => setRange(r => r === '7d' ? '30d' : '7d')}>Timeframe: Last {range === '7d' ? '7 days' : '30 days'} ⇄</button>
        {(['github', 'slack', 'jira', 'gmail'] as const).map(k => cnt(k) > 0 && <button key={k} className={'chip' + (src === k ? ' on' : '')} onClick={() => setSrc(src === k ? 'all' : k)}>{SOURCE_LABEL[k]} ({cnt(k)})</button>)}
      </div>
      <hr />
      {!q ? <Empty title="Search across everything" body="Type a keyword to search titles, summaries, people and channels." /> :
        <>
          <p className="mono muted">{results.length} matching signal{results.length !== 1 && 's'} for "{q}"</p>
          {results.length ? <div className="card list">{results.map(s => (
            <Link key={s.id} to={`/item/${s.id}`} className="row">
              <span className={`src src-${s.source}`}>{SOURCE_LABEL[s.source]}</span>
              <span className="grow"><span className="row-title">{hl(s.title)}</span><span className="row-why">{hl(s.summary)}</span>
                <span className="meta mono">{person(s.personId).name} · {s.status} · {s.project} · {ago(s.hoursAgo)}</span></span><span className="chev">›</span>
            </Link>))}</div> : <Empty title={`No results for "${q}"`} body="Try a broader keyword or extend the timeframe to 30 days." />}
        </>}
    </>
  )
}

export function Detail() {
  const { id } = useParams()
  const s = sig(id || '')
  const nav = useNavigate()
  const { states, markDone, addNote, dismiss, toast, unsnooze, now } = useStore()
  const [note, setNote] = useState('')
  if (!s) return <Empty title="Signal not found" body="It may have been removed." action={<Link className="btn primary" to="/feed">Back to feed</Link>} />
  const st = states[s.id] || {}
  const p = person(s.personId)
  const snoozed = (st.snoozedUntil || 0) > now
  return (
    <>
      <div className="detail-bar">
        <button className="btn" onClick={() => nav(-1)}>← Back</button>
        <span className="mono muted">{SOURCE_LABEL[s.source]} · {s.id.toUpperCase()}</span>
        <span className="grow" />
        <a className="btn primary" href={s.url} target="_blank" rel="noreferrer">↗ Open in {SOURCE_LABEL[s.source]}</a>
      </div>
      <div className="detail">
        <div>
          <div className="meta mono"><Badge s={s} /> {s.project}{s.channel && ` · ${s.channel}`}</div>
          <h1 style={{ margin: '10px 0 16px' }}>{s.title}</h1>
          {(st.done || snoozed || st.dismissed) && <div className="notice">{st.done ? '✓ Marked done' : st.dismissed ? 'Dismissed' : `⏰ Snoozed until ${new Date(st.snoozedUntil!).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}`}</div>}
          <div className="why big"><div className="ai-tag">✦ Why this surfaced</div><p>{s.why} {s.blocker && <> <b>{p.name.split(' ')[0]}</b> is blocked: {s.blocker.toLowerCase()}.</>}</p></div>

          <div className="card pad">
            <h3>Source context &amp; recent activity</h3>
            {s.context.length ? s.context.map((c, i) => (
              <div className="ctx" key={i}><div className="ctx-h"><span>{c.author} · {c.where}</span><span className="mono muted">{c.when}</span></div><p>{c.text}</p></div>
            )) : <p className="muted">{s.summary}</p>}
          </div>

          <div className="card pad">
            <h3>Notes</h3>
            {(st.notes || []).map((n, i) => <div className="ctx" key={i}><div className="ctx-h"><span>You</span><span className="mono muted">{new Date(n.at).toLocaleString([], { hour: 'numeric', minute: '2-digit', month: 'short', day: 'numeric' })}</span></div><p>{n.text}</p></div>)}
            <form className="note-form" onSubmit={e => { e.preventDefault(); if (note.trim()) { addNote(s.id, note.trim()); setNote('') } }}>
              <input value={note} onChange={e => setNote(e.target.value)} placeholder="Add a private note…" aria-label="Add note" />
              <button className="btn" disabled={!note.trim()}>Add</button>
            </form>
          </div>

          {s.linked && <>
            <h3 style={{ marginTop: 24 }}>Linked signals</h3>
            <div className="linked">{s.linked.map(l => sig(l)).filter(Boolean).map(l => (
              <Link key={l!.id} to={`/item/${l!.id}`} className="card pad link-card">
                <span className="mono src-label">{SOURCE_LABEL[l!.source]} · {l!.title.split(':')[0]}</span>
                <b>{l!.title.includes(':') ? l!.title.split(': ').slice(1).join(': ') : l!.title}</b>
                <span className="muted">{l!.status} · {person(l!.personId).name}</span>
              </Link>))}</div></>}
        </div>

        <aside>
          <div className="card pad">
            <h3>Signal attributes</h3>
            <dl className="attrs">
              <dt>Owner</dt><dd><Avatar id={s.personId} size={22} /> {p.name}</dd>
              <dt>Source</dt><dd className="mono">{SOURCE_LABEL[s.source]}</dd>
              <dt>Project</dt><dd>{s.project}</dd>
              <dt>Status</dt><dd>{s.status}</dd>
              <dt>Age</dt><dd className={'mono' + (s.hoursAgo > 24 ? ' hot' : '')}>{s.type === 'stale_pr' ? `${s.hoursAgo}h stale` : ago(s.hoursAgo)}</dd>
              <dt>Assigned to</dt><dd>{st.assignee ? person(st.assignee).name : <span className="muted">Unassigned</span>}</dd>
            </dl>
            <hr />
            <div className="stack">
              {s.blocker && <button className="btn primary wide" onClick={() => toast(`Nudge draft for ${p.name.split(' ')[0]} copied to clipboard`)}>💬 Ping {p.name.split(' ')[0]} on Slack</button>}
              <AssignMenu id={s.id} cls="btn wide" />
              <button className={'btn wide' + (st.done ? '' : ' success')} onClick={() => markDone(s.id, !st.done)}>{st.done ? 'Reopen' : '✓ Mark done'}</button>
              {snoozed ? <button className="btn wide" onClick={() => unsnooze(s.id)}>Wake from snooze</button> : <SnoozeMenu id={s.id} cls="btn wide" />}
              <button className="btn wide" onClick={() => { dismiss(s.id); nav('/feed') }}>Dismiss signal</button>
            </div>
          </div>
          <div className="card pad">
            <h3>Improve AI ranking</h3>
            <p className="muted">Was surfacing this as urgent helpful?</p>
            <Feedback id={s.id} />
          </div>
        </aside>
      </div>
    </>
  )
}

export function Health() {
  const { refresh, syncing, toast } = useStore()
  const [jiraOk, setJiraOk] = useState(false)
  const rows: [string, boolean, string][] = [['Jira Cloud', jiraOk, jiraOk ? 'Connected · Synced just now' : 'Token expired · Last sync 3h ago'], ['GitHub', true, 'Connected · Synced 4m ago'], ['Slack', true, 'Connected · Synced 4m ago'], ['Gmail', true, 'Connected · Synced 4m ago']]
  return (
    <>
      <header className="page-head"><div><h1>System health</h1><p className="sub">Connector status and recovery paths when an OAuth token expires.</p></div></header>
      <div className="card pad health">
        <div className={'health-ic' + (jiraOk ? ' ok' : '')}>{jiraOk ? '✓' : '⛓'}</div>
        <h2>{jiraOk ? 'All connectors healthy' : 'Jira OAuth token expired'}</h2>
        <p className="muted">{jiraOk ? 'All four sources are syncing normally.' : 'WorkRadar could not fetch new Jira tickets during the 09:00 AM sync. Cached signals from 3 hours ago are still visible on the dashboard, while GitHub, Slack and Gmail continue syncing normally.'}</p>
        <div className="status-table">{rows.map(([n, ok, t]) => <div key={n}><span>{n}</span><span className={'mono ' + (ok ? 'good' : 'bad')}>{t}</span></div>)}</div>
        <div className="actions">
          {!jiraOk && <button className="btn primary" onClick={() => { setJiraOk(true); toast('Jira reconnected (read-only)') }}>🔑 Reconnect Jira</button>}
          <button className="btn" disabled={syncing} onClick={refresh}>{syncing ? 'Syncing…' : 'Retry all syncs'}</button>
        </div>
      </div>
    </>
  )
}
