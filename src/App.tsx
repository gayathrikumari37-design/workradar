import { useEffect, useRef, useState } from 'react'
import { BrowserRouter, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Provider, useStore } from './store'
import { Dashboard, Detail, Feed, Health, SearchPage } from './pages'

function Shell() {
  const { lastSynced, now, syncing, refresh, toasts, resetDemo } = useStore()
  const nav = useNavigate()
  const loc = useLocation()
  const [q, setQ] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); ref.current?.focus() } }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  const mins = Math.max(0, Math.round((now - lastSynced) / 60000))
  return (
    <div className="app">
      <nav className="top">
        <div className="logo"><span className="logo-mark">◎</span> WorkRadar</div>
        <div className="links">
          <NavLink to="/" end>Dashboard</NavLink><NavLink to="/feed">Priority Feed</NavLink>
          <NavLink to="/search">Search</NavLink><NavLink to="/health">System Health</NavLink>
        </div>
        <form className="gsearch" onSubmit={e => { e.preventDefault(); if (q.trim()) nav(`/search?q=${encodeURIComponent(q.trim())}`) }}>
          <input ref={ref} value={q} onChange={e => setQ(e.target.value)} placeholder="Search PRs, tickets, threads…" aria-label="Global search" /><kbd>⌘K</kbd>
        </form>
        <span className="sync">{syncing ? '⟳ Syncing…' : `⟳ Synced ${mins < 1 ? 'just now' : mins + 'm ago'}`}</span>
        <button className="btn primary" onClick={refresh} disabled={syncing}>Refresh signals</button>
        <span className="me" title="Priya Raman">PR</span>
      </nav>
      <main>
        <Routes>
          <Route path="/" element={<Dashboard />} /><Route path="/feed" element={<Feed />} />
          <Route path="/search" element={<SearchPage />} /><Route path="/item/:id" element={<Detail />} />
          <Route path="/health" element={<Health />} /><Route path="*" element={<Dashboard />} />
        </Routes>
      </main>
      <footer><span>WorkRadar · Read-only sync across Slack, Jira, GitHub &amp; Gmail · mock data</span><span className="mono"><button className="linkbtn" onClick={resetDemo}>Reset demo</button> · Auto-refresh every 15m</span></footer>
      <div className="toasts" role="status" aria-live="polite">{toasts.map(t => <div key={t.id} className="toast">{t.msg}</div>)}</div>
    </div>
  )
}
export default function App() { return <Provider><BrowserRouter><Shell /></BrowserRouter></Provider> }
