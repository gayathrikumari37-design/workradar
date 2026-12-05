# WorkRadar

AI-assisted daily dashboard for engineering managers. It unifies Slack, Jira, GitHub and Gmail signals into one view: what matters today, what happened, what is on fire, and who is blocked.

This is a working MVP that runs entirely on **mock data** (no backend, no real integrations).

**Live demo:** https://workradar-deploy.vercel.app

## Features
- **Dashboard** – AI-style morning briefing, Needs attention, Top work, Who is blocked, What happened today
- **Priority feed** – ranked signals with source and engineer filters
- **Search** – across titles, summaries, people and channels, with highlighting
- **Detail page** – why it surfaced, source context, linked signals, notes
- **Actions** – Assign, Mark Done, Snooze, Dismiss, 👍/👎 feedback (which re-ranks items), notes
- **System health** – connector status and a reconnect flow

Actions and notes persist in the browser via `localStorage` ("Reset demo" in the footer clears them).

## Run locally
```
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Stack
React 18, TypeScript, Vite, React Router. Mock signals live in `src/data.ts`; state in `src/store.tsx`.

## Not built yet
Real OAuth connectors, a backend/database, auth, and a real LLM call for summaries and ranking.
