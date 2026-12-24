'use client'

// Building blocks shared by the Instagram and LinkedIn pages.
import { useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Empty, Spinner } from '@/components/ui'
import type { InstagramGoals as SocialGoals } from '@/store/api/instagramApi'

export const num = (n?: number | null) => (n == null ? '—' : n.toLocaleString('en-IN'))
export const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
export const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0)

// Instagram's own codes, in the words the team uses.
const LABELS: Record<string, string> = {
  M: 'Men', F: 'Women', U: 'Not specified',
  FOLLOWER: 'Followers', NON_FOLLOWER: 'Non-followers',
  REEL: 'Reels', STORY: 'Stories', CAROUSEL_CONTAINER: 'Carousels', POST: 'Posts', AD: 'Ads',
  REELS: 'Reel', FEED: 'Post',
}
export const label = (code: string) => LABELS[code] ?? code

// The backend passes the platform's own error text through as { message }.
export function errorText(error: unknown) {
  const message = (error as { data?: { message?: string } })?.data?.message
  return message ?? 'Could not load this. Please refresh.'
}

export function Section({ title, hint, children, className = '' }: {
  title: string; hint?: React.ReactNode; children: React.ReactNode; className?: string
}) {
  return (
    <section className={`card mb-6 p-5 shadow-sm ${className}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-gray-900">{title}</h2>
        {hint && <div className="text-xs text-gray-500">{hint}</div>}
      </div>
      {children}
    </section>
  )
}

// Loading, error and empty handling shared by the lists.
export function Loadable<T>({ query, empty, children }: {
  query: { data?: T[]; isLoading: boolean; error?: unknown }
  empty: string
  children: (rows: T[]) => React.ReactNode
}) {
  if (query.isLoading) return <Spinner />
  if (query.error) return <p className="text-sm text-red-700">{errorText(query.error)}</p>
  if (!query.data?.length) return <Empty title={empty} />
  return <>{children(query.data)}</>
}

export function Tile({ icon: Icon, name, value, note }: { icon: LucideIcon; name: string; value?: number | null; note?: string }) {
  return (
    <div className="card card-hover flex items-start gap-3 p-4 shadow-sm">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
        <Icon size={18} aria-hidden />
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-medium text-gray-500">{name}</dt>
        <dd className="text-2xl font-bold leading-tight tabular-nums text-gray-900">{num(value)}</dd>
        {note && <dd className="mt-0.5 text-xs text-gray-500">{note}</dd>}
      </div>
    </div>
  )
}

// Shares of one total as labelled bars; the numbers are always written out, never colour alone.
// `of` is the whole when the rows are only the top few (cities), so the percentages stay honest.
// A row with a `note` (an average over a few posts) shows the note in place of a percentage.
export function BarList({ title, rows, of }: { title: string; rows: { label: string; value: number; note?: string }[] | null; of?: number }) {
  const total = of ?? rows?.reduce((sum, r) => sum + r.value, 0) ?? 0
  const max = Math.max(1, ...(rows ?? []).map((r) => r.value))
  return (
    <div>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{title}</h3>
      {!rows?.length ? (
        <p className="text-sm text-gray-500">No data for this yet.</p>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((r) => (
            <li key={r.label} className="text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate text-gray-800">{label(r.label)}</span>
                {r.note ? (
                  <span className="shrink-0 tabular-nums text-gray-500">
                    <span className="font-semibold text-gray-900">{num(r.value)}</span> · {r.note}
                  </span>
                ) : (
                  <span className="shrink-0 tabular-nums text-gray-500">
                    {num(r.value)} <span className="font-semibold text-gray-900">{pct(r.value, total)}%</span>
                  </span>
                )}
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-gray-100">
                <div className="h-1.5 rounded-full bg-primary-500" style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function Segmented<T extends string>({ name, options, value, onChange }: {
  name: string; options: readonly T[]; value: T; onChange: (v: T) => void
}) {
  return (
    <div role="group" aria-label={name} className="flex flex-wrap rounded-lg border border-gray-200 p-0.5">
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(o)}
          className={`rounded-md px-2.5 py-1 text-xs font-medium ${value === o ? 'bg-primary-500 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
          {o}
        </button>
      ))}
    </div>
  )
}

export const DAY_MS = 86400_000
// Days since 1970 in India time, and the Monday that starts that day's week (1 Jan 1970 was a Thursday).
export const istDayNumber = (ms: number) => Math.floor((ms + 5.5 * 3600_000) / DAY_MS)
export const weekStart = (day: number) => day - ((day + 3) % 7)

// Founder-only form for the follower goal, its date and the weekly posting target.
function TargetsForm({ goals, onSave, onDone }: { goals: SocialGoals; onSave: (goals: SocialGoals) => Promise<unknown>; onDone: () => void }) {
  const [isLoading, setIsLoading] = useState(false)
  const [form, setForm] = useState({ followers: String(goals.followers ?? ''), by: goals.by ?? '', postsPerWeek: String(goals.postsPerWeek) })
  const [error, setError] = useState('')
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const followers = form.followers === '' ? null : Number(form.followers)
    const postsPerWeek = Number(form.postsPerWeek)
    if ((followers !== null && !(Number.isInteger(followers) && followers > 0)) || !(Number.isInteger(postsPerWeek) && postsPerWeek >= 1 && postsPerWeek <= 50)) {
      return setError('Use whole numbers: a follower goal above 0, and 1 to 50 posts a week.')
    }
    setIsLoading(true)
    try {
      await onSave({ followers, by: form.by || null, postsPerWeek })
      onDone()
    } catch {
      setError('Could not save the targets. Try again.')
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="mb-5 grid gap-3 rounded-lg bg-gray-50 p-4 sm:grid-cols-4 sm:items-end">
      <div>
        <label className="label mb-1 block" htmlFor="goal-followers">Follower goal</label>
        <input id="goal-followers" className="input" inputMode="numeric" value={form.followers} onChange={set('followers')} placeholder="e.g. 1000" />
      </div>
      <div>
        <label className="label mb-1 block" htmlFor="goal-by">Reach it by</label>
        <input id="goal-by" type="date" className="input" value={form.by} onChange={set('by')} />
      </div>
      <div>
        <label className="label mb-1 block" htmlFor="goal-posts">Posts each week</label>
        <input id="goal-posts" className="input" inputMode="numeric" value={form.postsPerWeek} onChange={set('postsPerWeek')} />
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={isLoading} className="rounded-md bg-primary-600 px-3 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60">
          {isLoading ? 'Saving…' : 'Save'}
        </button>
        <button type="button" onClick={onDone} className="rounded-md border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
      </div>
      {error && <p role="alert" className="text-sm text-red-700 sm:col-span-4">{error}</p>}
    </form>
  )
}

export function Targets({ followers, netPerDay, goals, posts, canEdit, onSave }: {
  followers: number; netPerDay: number | null
  goals: SocialGoals
  posts: { timestamp: string }[]
  canEdit: boolean
  onSave: (goals: SocialGoals) => Promise<unknown>
}) {
  const [editing, setEditing] = useState(false)
  const today = istDayNumber(Date.now())
  const counts = new Map<number, number>()
  for (const p of posts) {
    const week = weekStart(istDayNumber(+new Date(p.timestamp)))
    counts.set(week, (counts.get(week) ?? 0) + 1)
  }
  // Only weeks the loaded posts cover: an older week would wrongly read as zero.
  const oldest = Math.min(...counts.keys())
  const weeks = Array.from({ length: 8 }, (_, i) => weekStart(today) - i * 7).filter((w) => w >= oldest)
  const rows = weeks.map((w, i) => {
    const count = counts.get(w) ?? 0
    const short = goals.postsPerWeek - count
    return {
      label: i === 0 ? 'This week' : `Week of ${new Date(w * DAY_MS).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })}`,
      value: count,
      note: short <= 0 ? 'target met' : i === 0 ? `${short} to go` : `${short} short`,
    }
  })

  const left = goals.followers ? goals.followers - followers : null
  const daysLeft = goals.by ? istDayNumber(+new Date(`${goals.by}T00:00:00+05:30`)) - today : null
  return (
    <Section title="Targets" hint={canEdit && !editing && (
      <button onClick={() => setEditing(true)} className="font-semibold text-primary-700 underline hover:text-primary-600">Edit targets</button>
    )}>
      {editing && <TargetsForm goals={goals} onSave={onSave} onDone={() => setEditing(false)} />}
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Follower goal</h3>
          {!goals.followers ? (
            <p className="text-sm text-gray-500">
              No follower goal set. {canEdit ? 'Use Edit targets to set one.' : 'A founder can set one here.'}
            </p>
          ) : (
            <>
              <p className="text-2xl font-bold tabular-nums text-gray-900">
                {num(followers)} <span className="text-sm font-medium text-gray-500">of {num(goals.followers)}</span>
              </p>
              <div className="mt-2 h-2 rounded-full bg-gray-100" role="progressbar" aria-label="Follower goal"
                aria-valuemin={0} aria-valuemax={goals.followers} aria-valuenow={Math.min(followers, goals.followers)}>
                <div className="h-2 rounded-full bg-primary-500" style={{ width: `${Math.min(100, (followers / goals.followers) * 100)}%` }} />
              </div>
              <p className="mt-2 text-sm text-gray-600">
                {left! <= 0 ? 'Goal reached.'
                  : daysLeft == null ? `${num(left)} to go.`
                  : daysLeft <= 0 ? `${num(left)} short, and the date has passed.`
                  : `${num(left)} to go in ${daysLeft} day${daysLeft > 1 ? 's' : ''}: about ${num(Math.ceil(left! / daysLeft))} a day.`}
                {left! > 0 && netPerDay != null && ` Current pace is ${num(Math.round(netPerDay * 10) / 10)} a day.`}
              </p>
            </>
          )}
        </div>
        <BarList title={`Posts each week · target ${goals.postsPerWeek}`} rows={rows.length ? rows : null} />
      </div>
    </Section>
  )
}
