export type Source = 'github' | 'jira' | 'slack' | 'gmail'
export type SignalType = 'stale_pr' | 'escalation' | 'urgent_email' | 'blocked_ticket' | 'ready_pr' | 'overdue' | 'activity' | 'question'

export interface Person { id: string; name: string; role: string; color: string }
export interface ContextItem { author: string; where: string; when: string; text: string }
export interface Signal {
  id: string
  source: Source
  personId: string
  type: SignalType
  title: string
  url: string
  hoursAgo: number          // age of the signal
  status: string
  project: string
  channel?: string
  summary: string
  why: string               // "why this surfaced"
  base: number              // rule-based base score 0-100
  blocker?: string          // set when the person is blocked on this
  blockedAge?: number       // hours
  activity?: boolean        // belongs in "What happened today"
  linked?: string[]
  context: ContextItem[]
}

export const SOURCE_LABEL: Record<Source, string> = { github: 'GitHub', jira: 'Jira', slack: 'Slack', gmail: 'Gmail' }
export const TYPE_LABEL: Record<SignalType, string> = {
  stale_pr: 'Stale PR', escalation: 'Escalation', urgent_email: 'Due 4:00 PM', blocked_ticket: 'Blocked',
  ready_pr: 'Ready to merge', overdue: 'Overdue', activity: 'Update', question: 'Unanswered',
}

export const PEOPLE: Person[] = [
  { id: 'marcus', name: 'Marcus Chen', role: 'Senior Engineer', color: '#ea580c' },
  { id: 'sam', name: 'Sam Patel', role: 'Engineer', color: '#0d9488' },
  { id: 'elena', name: 'Elena Rostova', role: 'Staff Engineer', color: '#b45309' },
  { id: 'aisha', name: 'Aisha Khan', role: 'Engineer', color: '#be185d' },
  { id: 'tom', name: 'Tom Becker', role: 'Engineer', color: '#1d4ed8' },
  { id: 'lena', name: 'Lena Novak', role: 'Engineer', color: '#047857' },
  { id: 'diego', name: 'Diego Alvarez', role: 'Engineer', color: '#b91c1c' },
  { id: 'priya', name: 'Priya Raman', role: 'Engineering Manager (you)', color: '#4c1d95' },
]
export const TEAM = PEOPLE.filter(p => p.id !== 'priya')
export const person = (id: string) => PEOPLE.find(p => p.id === id)!
export const initials = (n: string) => n.split(' ').map(w => w[0]).slice(0, 2).join('')

export const SIGNALS: Signal[] = [
  { id: 'gh-1847', source: 'github', personId: 'marcus', type: 'stale_pr', title: 'PR #1847: Payment webhook retry logic',
    url: 'https://github.com/acme/checkout/pull/1847', hoursAgo: 52, status: 'Awaiting security review', project: 'Checkout v2',
    summary: 'Adds jittered exponential backoff (max 5 retries) for Stripe webhook delivery failures and persists dead-letter events to Postgres. +284 / -61 lines across 7 files.',
    why: 'Blocking 2 release-critical Jira tickets (ENG-412, ENG-419) with no reviewer activity in 2 days.', base: 95,
    blocker: 'Waiting on security review for PR #1847', blockedAge: 52, linked: ['jira-412', 'jira-419'],
    context: [
      { author: 'Marcus Chen', where: 'GitHub PR description', when: 'Dec 2 · 14:20', text: 'Adds jittered exponential backoff (max 5 retries) for Stripe webhook delivery failures and persists dead-letter events to Postgres. +284 / -61 lines across 7 files.' },
      { author: 'Marcus Chen', where: 'Slack #checkout-v2', when: 'Yesterday · 16:05', text: '"Pinged @sec-review on PR #1847 — still waiting on the HMAC signature check approval before I can merge ENG-412."' } ] },
  { id: 'sl-oncall', source: 'slack', personId: 'elena', type: 'escalation', title: 'Unanswered #payments-oncall latency escalation',
    url: 'https://acme.slack.com/archives/C01/p1', hoursAgo: 3, status: 'No owner assigned', project: 'Core API', channel: '#payments-oncall',
    summary: 'Enterprise merchant reports webhook p95 latency crossing 4.2s. Four replies in thread, nobody has taken ownership.',
    why: 'Enterprise merchant webhook p95 crossed 4.2s; 4 replies in thread with no owner assigned.', base: 92, linked: ['gh-1831'],
    context: [
      { author: 'Elena Rostova', where: 'Slack #payments-oncall', when: 'Today · 06:10', text: '"Acme Corp is seeing webhook p95 at 4.2s. Anyone on this? Looks related to the retry queue."' },
      { author: 'Diego Alvarez', where: 'Slack #payments-oncall', when: 'Today · 06:32', text: '"+1, seeing the same in Grafana. Not mine to own — who is on call?"' } ] },
  { id: 'jira-412', source: 'jira', personId: 'sam', type: 'blocked_ticket', title: 'ENG-412: Stripe idempotency key migration',
    url: 'https://acme.atlassian.net/browse/ENG-412', hoursAgo: 18, status: 'In Review', project: 'Checkout v2',
    summary: 'Migrate payment creation to use Stripe idempotency keys to prevent duplicate charges on retries.',
    why: 'Release cut is Monday 10:00 AM; depends on PR #1847 review. Sam is waiting on staging Stripe test keys from Infra.', base: 90,
    blocker: 'Needs staging Stripe test keys from Infra', blockedAge: 18, linked: ['gh-1847', 'sl-keys'],
    context: [ { author: 'Sam Patel', where: 'Jira comment', when: 'Yesterday · 15:30', text: '"Code is done, but I cannot run the e2e suite without staging Stripe test keys."' } ] },
  { id: 'gm-soc2', source: 'gmail', personId: 'priya', type: 'urgent_email', title: 'Re: Q4 SOC2 access review sign-off',
    url: 'https://mail.google.com/mail/u/0/#inbox/1', hoursAgo: 2, status: 'Due 4:00 PM', project: 'Security',
    summary: 'Security Ops asks the engineering manager to sign off on 3 production DB access roles before end of day.',
    why: 'Security Ops requested engineering manager sign-off on 3 production DB roles by 4:00 PM today.', base: 88,
    context: [ { author: 'Security Ops', where: 'Gmail', when: 'Today · 07:55', text: '"Please confirm the three production DB roles listed below are still required. Needed by 4:00 PM today for the Q4 SOC2 audit."' } ] },
  { id: 'gh-1854', source: 'github', personId: 'tom', type: 'ready_pr', title: 'PR #1854: Rate limiter Redis fallback',
    url: 'https://github.com/acme/core-api/pull/1854', hoursAgo: 0.75, status: '2 approvals', project: 'Core API',
    summary: 'Falls back to an in-memory token bucket when Redis is unavailable, with metrics for fallback activations.',
    why: '2 approvals received; ready for final merge check before staging deploy.', base: 72,
    context: [ { author: 'Aisha Khan', where: 'GitHub review', when: 'Today · 09:14', text: '"LGTM, nice test coverage on the failover path."' } ] },
  { id: 'jira-419', source: 'jira', personId: 'elena', type: 'blocked_ticket', title: 'ENG-419: Dead-letter queue schema lock',
    url: 'https://acme.atlassian.net/browse/ENG-419', hoursAgo: 4, status: 'Blocked', project: 'Core API',
    summary: 'Schema migration for dead-letter events table needs DBA sign-off before it can be applied.',
    why: 'Waiting on DBA sign-off; also gates PR #1847 for the Monday cut.', base: 84,
    blocker: 'ENG-419 schema lock awaiting DBA sign-off', blockedAge: 4, linked: ['gh-1847'],
    context: [ { author: 'Elena Rostova', where: 'Jira comment', when: 'Today · 05:50', text: '"Migration script is reviewed. Need DBA approval to lock the schema."' } ] },
  { id: 'sl-keys', source: 'slack', personId: 'sam', type: 'question', title: 'Sam requested Stripe test keys in #infra-help',
    url: 'https://acme.slack.com/archives/C02/p2', hoursAgo: 18, status: 'Awaiting Infra response', project: 'Checkout v2', channel: '#infra-help',
    summary: 'Sam asked Infra for staging Stripe test keys. No response in 18 hours.',
    why: 'Unanswered question blocking ENG-412, which is on the release path.', base: 80, activity: true, linked: ['jira-412'],
    context: [ { author: 'Sam Patel', where: 'Slack #infra-help', when: 'Yesterday · 17:30', text: '"Can someone from Infra share the staging Stripe test keys? Blocked on ENG-412 e2e."' } ] },
  { id: 'gh-1859', source: 'github', personId: 'aisha', type: 'stale_pr', title: 'PR #1859: Audit log export endpoint',
    url: 'https://github.com/acme/core-api/pull/1859', hoursAgo: 30, status: 'Changes requested', project: 'Core API',
    summary: 'Adds CSV export of audit logs. Reviewer requested pagination; no update pushed since.',
    why: 'Changes requested 30h ago with no new commits.', base: 58,
    context: [ { author: 'Tom Becker', where: 'GitHub review', when: 'Yesterday · 10:40', text: '"Needs pagination — this will time out for large tenants."' } ] },
  { id: 'jira-431', source: 'jira', personId: 'lena', type: 'overdue', title: 'ENG-431: Checkout address validation',
    url: 'https://acme.atlassian.net/browse/ENG-431', hoursAgo: 40, status: 'In Progress · 2 days overdue', project: 'Checkout v2',
    summary: 'Validate shipping addresses against the postal API before order submission.',
    why: 'Due date passed 2 days ago and ticket has had no updates.', base: 70,
    context: [ { author: 'Jira', where: 'Due date', when: 'Dec 3', text: 'Due date was Dec 3. Last update Nov 30.' } ] },
  { id: 'jira-440', source: 'jira', personId: 'diego', type: 'blocked_ticket', title: 'ENG-440: Tenant-level feature flags',
    url: 'https://acme.atlassian.net/browse/ENG-440', hoursAgo: 26, status: 'In Review', project: 'Core API',
    summary: 'Introduce per-tenant feature flags via config service.', why: 'In "In Review" for over a day with no reviewer assigned.', base: 55,
    context: [ { author: 'Diego Alvarez', where: 'Jira', when: 'Yesterday', text: 'Moved to In Review. No reviewer assigned.' } ] },
  { id: 'gm-vendor', source: 'gmail', personId: 'priya', type: 'urgent_email', title: 'Vendor: Stripe API version sunset notice',
    url: 'https://mail.google.com/mail/u/0/#inbox/2', hoursAgo: 20, status: 'Action by Dec 20', project: 'Checkout v2',
    summary: 'Stripe is sunsetting API version 2022-11-15 on Dec 20; Checkout v2 still pins that version.',
    why: 'Deprecation deadline in 15 days affects the service Marcus and Sam are working on.', base: 62,
    context: [ { author: 'Stripe', where: 'Gmail', when: 'Yesterday · 11:00', text: '"API version 2022-11-15 will stop working on December 20."' } ] },
  { id: 'gm-1on1', source: 'gmail', personId: 'priya', type: 'question', title: 'Tom: request to move 1:1 and PTO next week',
    url: 'https://mail.google.com/mail/u/0/#inbox/3', hoursAgo: 6, status: 'Needs reply', project: 'Team',
    summary: 'Tom asks to move Thursday 1:1 and confirm PTO for Dec 15–17.', why: 'Unanswered report email older than 6 hours.', base: 35,
    context: [ { author: 'Tom Becker', where: 'Gmail', when: 'Today · 03:00', text: '"Could we move our 1:1? Also, I would like to take Dec 15-17 off."' } ] },
  { id: 'gh-1854b', source: 'github', personId: 'aisha', type: 'activity', title: 'PR #1854 approved by 2 reviewers',
    url: 'https://github.com/acme/core-api/pull/1854', hoursAgo: 0.5, status: 'Approved', project: 'Core API',
    summary: 'Core API rate limiter ready for merge', why: 'Approval activity from the last 24h.', base: 20, activity: true, context: [] },
  { id: 'jira-408', source: 'jira', personId: 'sam', type: 'activity', title: 'ENG-408 moved to Done',
    url: 'https://acme.atlassian.net/browse/ENG-408', hoursAgo: 1, status: 'Done', project: 'Checkout v2',
    summary: 'Webhook signature verification deployed', why: 'Ticket completed in last 24h.', base: 20, activity: true,
    context: [ { author: 'Sam Patel', where: 'Jira', when: 'Today · 08:42', text: 'Deployed HMAC-SHA256 webhook payload verification to production this morning.' } ] },
  { id: 'gm-soc2b', source: 'gmail', personId: 'priya', type: 'activity', title: 'Security Ops sent Q4 SOC2 sign-off',
    url: 'https://mail.google.com/mail/u/0/#inbox/1', hoursAgo: 2, status: 'Due today', project: 'Security',
    summary: 'Due today at 4:00 PM', why: 'Inbound email in last 24h.', base: 20, activity: true, context: [] },
  { id: 'gh-1831', source: 'github', personId: 'elena', type: 'activity', title: 'PR #1831: Webhook payload schema v2 merged',
    url: 'https://github.com/acme/core-api/pull/1831', hoursAgo: 96, status: 'Merged', project: 'Core API',
    summary: 'Merged 4 days ago. Standardizes webhook event envelope timestamps to ISO-8601 UTC.', why: 'Possibly related to the webhook latency escalation.', base: 10, context: [] },
  { id: 'sl-retro', source: 'slack', personId: 'lena', type: 'activity', title: 'Retro action items posted in #eng-team',
    url: 'https://acme.slack.com/archives/C03/p3', hoursAgo: 8, status: 'Posted', project: 'Team', channel: '#eng-team',
    summary: 'Lena shared sprint retro action items; 3 need owners.', why: 'Team activity.', base: 15, activity: true, context: [] },
  { id: 'sl-deploy', source: 'slack', personId: 'diego', type: 'activity', title: 'Staging deploy paused in #releases',
    url: 'https://acme.slack.com/archives/C04/p4', hoursAgo: 5, status: 'Paused', project: 'Core API', channel: '#releases',
    summary: 'Diego paused the staging deploy pending the rate limiter merge.', why: 'Release coordination activity.', base: 30, activity: true, context: [] },
]
export const sig = (id: string) => SIGNALS.find(s => s.id === id)
