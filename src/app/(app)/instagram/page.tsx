'use client'

import { useEffect, useRef, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Bookmark, ChevronLeft, ChevronRight, Download, ExternalLink, Eye, Heart, Image as ImageIcon, MessageCircle, MousePointerClick, Send, Sparkles, Timer, UserPlus, Users,
  type LucideIcon,
} from 'lucide-react'
import { useCurrentUser } from '@/store/hooks'
import { Empty, Spinner } from '@/components/ui'
import {
  useGetInstagramAudienceQuery,
  useGetInstagramCommentsQuery,
  useGetInstagramMessagesQuery,
  useGetInstagramOverviewQuery,
  useGetInstagramPostsQuery,
  useSetInstagramGoalsMutation,
  type InstagramGoals,
  type InstagramPost,
} from '@/store/api/instagramApi'

const PURPLE = '#6965BC'

const num = (n?: number | null) => (n == null ? '—' : n.toLocaleString('en-IN'))
const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0)

// Instagram's own codes, in the words the team uses.
const LABELS: Record<string, string> = {
  M: 'Men', F: 'Women', U: 'Not specified',
  FOLLOWER: 'Followers', NON_FOLLOWER: 'Non-followers',
  REEL: 'Reels', STORY: 'Stories', CAROUSEL_CONTAINER: 'Carousels', POST: 'Posts', AD: 'Ads',
  REELS: 'Reel', FEED: 'Post',
}
const label = (code: string) => LABELS[code] ?? code

// The backend passes Instagram's own error text through as { message }.
function errorText(error: unknown) {
  const message = (error as { data?: { message?: string } })?.data?.message
  return message ?? 'Could not load this from Instagram. Please refresh.'
}

function Section({ title, hint, children, className = '' }: {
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
function Loadable<T>({ query, empty, children }: {
  query: { data?: T[]; isLoading: boolean; error?: unknown }
  empty: string
  children: (rows: T[]) => React.ReactNode
}) {
  if (query.isLoading) return <Spinner />
  if (query.error) return <p className="text-sm text-red-700">{errorText(query.error)}</p>
  if (!query.data?.length) return <Empty title={empty} />
  return <>{children(query.data)}</>
}

function Tile({ icon: Icon, name, value, note }: { icon: LucideIcon; name: string; value?: number | null; note?: string }) {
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
function BarList({ title, rows, of }: { title: string; rows: { label: string; value: number; note?: string }[] | null; of?: number }) {
  const total = of ?? rows?.reduce((sum, r) => sum + r.value, 0) ?? 0
  const max = Math.max(1, ...(rows ?? []).map((r) => r.value))
  return (
    <div>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{title}</h3>
      {!rows?.length ? (
        <p className="text-sm text-gray-500">Instagram has no data for this yet.</p>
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

function Segmented<T extends string>({ name, options, value, onChange }: {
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

function Initial({ name }: { name: string }) {
  return (
    <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs font-bold uppercase text-primary-700">
      {name[0] ?? '?'}
    </span>
  )
}

// Instagram reports a reel's average watch time in milliseconds; other posts have none.
const watchSeconds = (p: InstagramPost) =>
  (p.insights?.ig_reels_avg_watch_time != null ? Math.round(p.insights.ig_reels_avg_watch_time / 100) / 10 : undefined)

const SORTS = {
  Latest: (p: InstagramPost) => +new Date(p.timestamp),
  Reach: (p: InstagramPost) => p.insights?.reach ?? -1,
  Views: (p: InstagramPost) => p.insights?.views ?? -1,
  Saves: (p: InstagramPost) => p.insights?.saved ?? -1,
  Shares: (p: InstagramPost) => p.insights?.shares ?? -1,
  'Watch time': (p: InstagramPost) => watchSeconds(p) ?? -1,
}
type Sort = keyof typeof SORTS
const TRENDS = ['Followers', 'Reach', 'Views'] as const
const TABS = ['Overview', 'Posts', 'Audience', 'Inbox'] as const

const METRICS = {
  Reach: (p: InstagramPost) => p.insights?.reach,
  Views: (p: InstagramPost) => p.insights?.views,
  Likes: (p: InstagramPost) => p.like_count,
  Comments: (p: InstagramPost) => p.comments_count,
  Saves: (p: InstagramPost) => p.insights?.saved,
  Shares: (p: InstagramPost) => p.insights?.shares,
  'Watch time (s)': watchSeconds,
  // Interactions per 100 people reached, so a small post and a big one compare fairly.
  'Engagement %': (p: InstagramPost) => (p.insights?.reach && p.insights.total_interactions != null
    ? Math.round((1000 * p.insights.total_interactions) / p.insights.reach) / 10 : undefined),
}
type Metric = keyof typeof METRICS

const tidy = (n: number) => (n >= 100 ? Math.round(n) : Math.round(n * 10) / 10)
function mean(values: (number | undefined)[]) {
  const known = values.filter((v): v is number => v != null)
  return known.length ? known.reduce((sum, v) => sum + v, 0) / known.length : null
}

// Posting day and time are read in India time, whatever the viewer's own clock says.
const IST = { timeZone: 'Asia/Kolkata' } as const
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const SLOTS = ['Morning (6am–12pm)', 'Afternoon (12–5pm)', 'Evening (5–9pm)', 'Night (9pm–6am)']
const weekday = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { ...IST, weekday: 'long' })
function slot(iso: string) {
  const h = Number(new Intl.DateTimeFormat('en-GB', { ...IST, hour: 'numeric', hourCycle: 'h23' }).format(new Date(iso)))
  return SLOTS[h >= 6 && h < 12 ? 0 : h >= 12 && h < 17 ? 1 : h >= 17 && h < 21 ? 2 : 3]
}

// Average of one metric per group (day, time slot, format), with how many posts stand behind it.
function grouped(posts: InstagramPost[], key: (p: InstagramPost) => string, metric: Metric, order?: string[]) {
  const groups = new Map<string, InstagramPost[]>()
  for (const p of posts) groups.set(key(p), [...(groups.get(key(p)) ?? []), p])
  const rows = [...groups].flatMap(([name, list]) => {
    const avg = mean(list.map(METRICS[metric]))
    return avg == null ? [] : [{ label: name, value: tidy(avg), note: `${list.length} post${list.length > 1 ? 's' : ''}` }]
  })
  return order ? rows.sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label)) : rows.sort((a, b) => b.value - a.value)
}

function downloadCsv(posts: InstagramPost[]) {
  // Quoted for commas and line breaks; a leading = + - @ is defused so a spreadsheet never runs a caption as a formula.
  const cell = (v: unknown) => {
    const text = String(v ?? '')
    return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`
  }
  const head = ['Date (IST)', 'Day', 'Time posted', 'Format', 'Caption', 'Link', ...Object.keys(METRICS), 'Interactions']
  const lines = posts.map((p) => [
    new Date(p.timestamp).toLocaleString('en-GB', IST), weekday(p.timestamp), slot(p.timestamp), label(p.media_product_type),
    p.caption ?? '', p.permalink, ...Object.values(METRICS).map((get) => get(p)), p.insights?.total_interactions,
  ])
  // The BOM makes Excel read Hindi captions correctly.
  const blob = new Blob(['\uFEFF' + [head, ...lines].map((row) => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `instagram-posts-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(link.href)
}

function Analysis({ posts }: { posts: InstagramPost[] }) {
  const [metric, setMetric] = useState<Metric>('Reach')
  const get = METRICS[metric]
  const say = (v: number) => (metric === 'Engagement %' ? `${num(v)}% engagement`
    : metric === 'Watch time (s)' ? `${num(v)}s watch time` : `${num(v)} ${metric.toLowerCase()}`)

  const bars = [...posts].sort((a, b) => +new Date(a.timestamp) - +new Date(b.timestamp)).map((p) => ({
    date: shortDate(p.timestamp), caption: p.caption?.trim().slice(0, 70) || '(no caption)', permalink: p.permalink, value: get(p) ?? null,
  }))
  const avg = mean(posts.map(get))
  const best = posts.filter((p) => get(p) != null).sort((a, b) => get(b)! - get(a)!)[0]
  const days = grouped(posts, (p) => weekday(p.timestamp), metric, DAYS)
  const slots = grouped(posts, (p) => slot(p.timestamp), metric, SLOTS)
  const formats = grouped(posts, (p) => label(p.media_product_type), metric)
  // A "best" only means something when there is more than one group to compare.
  const top = (rows: typeof days) => (rows.length > 1 ? [...rows].sort((a, b) => b.value - a.value)[0] : null)

  const takeaways: [string, string, string][] = []
  if (best && avg) takeaways.push(['Best post', best.caption?.trim().slice(0, 60) || '(no caption)', `${say(get(best)!)} · ${(get(best)! / avg).toFixed(1)}× your average`])
  for (const [name, row] of [['Best day to post', top(days)], ['Best time to post', top(slots)], ['Best format', top(formats)]] as const) {
    if (row) takeaways.push([name, row.label, `${say(row.value)} on average · ${row.note}`])
  }

  return (
    <Section title="Post analysis" hint={
      <div className="flex flex-wrap items-center gap-2">
        <Segmented name="Measure" options={Object.keys(METRICS) as Metric[]} value={metric} onChange={setMetric} />
        <button type="button" onClick={() => downloadCsv(posts)}
          className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100">
          <Download size={13} aria-hidden /> Download CSV
        </button>
      </div>
    }>
      <ul className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {takeaways.map(([name, headline, detail]) => (
          <li key={name} className="rounded-lg bg-primary-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary-700">{name}</p>
            <p className="mt-1 line-clamp-2 break-words text-sm font-semibold text-gray-900">{headline}</p>
            <p className="mt-0.5 text-xs text-gray-600">{detail}</p>
          </li>
        ))}
      </ul>

      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
        Every post, oldest to newest{avg != null && ` · dashed line is the average, ${say(tidy(avg))}`} · click a bar to open it
      </h3>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={bars} margin={{ top: 16, right: 8, left: -8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} minTickGap={16} />
          <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: '#F8FAFC' }} content={({ active, payload }) => (active && payload?.[0] ? (
            <div className="max-w-[240px] rounded-lg border border-gray-200 bg-white p-2 text-xs shadow-md">
              <p className="font-semibold text-gray-900">{payload[0].payload.value == null ? 'No data' : say(payload[0].payload.value)}</p>
              <p className="mt-0.5 break-words text-gray-500">{payload[0].payload.date} · {payload[0].payload.caption}</p>
            </div>
          ) : null)} />
          {avg != null && <ReferenceLine y={avg} stroke="#64748B" strokeDasharray="4 4" />}
          <Bar dataKey="value" fill={PURPLE} radius={[4, 4, 0, 0]} maxBarSize={28} cursor="pointer"
            onClick={(bar: { permalink?: string }) => bar.permalink && window.open(bar.permalink, '_blank', 'noopener')} />
        </BarChart>
      </ResponsiveContainer>

      <div className="mt-5 grid gap-6 md:grid-cols-3">
        <BarList title={`Average by day posted`} rows={days} />
        <BarList title="Average by time posted" rows={slots} />
        <BarList title="Average by format" rows={formats} />
      </div>
      <p className="mt-4 text-xs text-gray-500">Based on your latest {posts.length} posts. Groups with only one or two posts are a hint, not a pattern.</p>
    </Section>
  )
}

function PostCard({ post, top }: { post: InstagramPost; top: boolean }) {
  // Instagram's image links expire, so a dead one falls back to the icon.
  const [broken, setBroken] = useState(false)
  const watch = watchSeconds(post)
  const stats: [LucideIcon, string, number | string | undefined][] = [
    [Users, 'Reach', post.insights?.reach],
    [Eye, 'Views', post.insights?.views],
    [Heart, 'Likes', post.like_count],
    [MessageCircle, 'Comments', post.comments_count],
    [Bookmark, 'Saves', post.insights?.saved],
    [Send, 'Shares', post.insights?.shares],
    ...(watch != null ? [[Timer, 'Average watch time', `${watch}s`] as [LucideIcon, string, string]] : []),
  ]
  return (
    <li className="card card-hover flex w-40 shrink-0 snap-start flex-col overflow-hidden shadow-sm sm:w-44">
      <a href={post.permalink} target="_blank" rel="noreferrer" className="relative block aspect-[9/16] bg-gray-900" aria-label="Open this post on Instagram">
        {post.thumbnail && !broken ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="absolute inset-0 h-full w-full object-contain" />
        ) : (
          <span className="flex h-full items-center justify-center text-gray-300"><ImageIcon size={32} aria-hidden /></span>
        )}
        <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white">{label(post.media_product_type)}</span>
        {top && (
          <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-primary-500 px-2 py-0.5 text-[11px] font-semibold text-white">
            <Sparkles size={11} aria-hidden /> Top
          </span>
        )}
      </a>
      <div className="flex flex-1 flex-col p-3">
        <p className="line-clamp-2 break-words text-sm text-gray-900">{post.caption?.trim() || '(no caption)'}</p>
        <p className="mb-2 mt-1 text-xs text-gray-500">{shortDate(post.timestamp)}</p>
        <dl className="mt-auto grid grid-cols-2 gap-x-2 gap-y-1.5 border-t border-gray-100 pt-2">
          {stats.map(([Icon, name, value]) => (
            <div key={name} className="flex items-center gap-1 text-xs text-gray-600" title={name}>
              <Icon size={12} className="shrink-0 text-gray-400" aria-hidden />
              <dt className="sr-only">{name}</dt>
              <dd className="tabular-nums">{typeof value === 'string' ? value : num(value)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </li>
  )
}

// One row of posts, moved with the arrows (or a swipe); an arrow shows only when there is more that way.
function PostRow({ children }: { children: React.ReactNode }) {
  const row = useRef<HTMLUListElement>(null)
  const [more, setMore] = useState({ left: false, right: false })
  const update = () => {
    const el = row.current
    if (el) setMore({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 })
  }
  useEffect(() => {
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  const slide = (dir: 1 | -1) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.8, behavior: 'smooth' })
  const arrow = 'absolute top-[38%] z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-900 shadow-lg hover:bg-primary-500 hover:text-white'
  return (
    <div className="relative">
      <ul ref={row} onScroll={update} tabIndex={0} aria-label="Posts, scroll sideways for more"
        className="relative flex snap-x gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </ul>
      {more.left && <button type="button" aria-label="Previous posts" onClick={() => slide(-1)} className={`${arrow} left-1 sm:-left-3`}><ChevronLeft size={20} aria-hidden /></button>}
      {more.right && <button type="button" aria-label="More posts" onClick={() => slide(1)} className={`${arrow} right-1 sm:-right-3`}><ChevronRight size={20} aria-hidden /></button>}
    </div>
  )
}

const per100 = (part?: number | null, whole?: number | null) => (part != null && whole ? Math.round((1000 * part) / whole) / 10 : null)

// Where people drop off between seeing a post and reaching the website. All four are 28-day totals.
function Funnel({ reach, visits, follows, taps }: Record<'reach' | 'visits' | 'follows' | 'taps', number | null | undefined>) {
  const steps: [string, number | null | undefined, number | null, string][] = [
    ['People reached', reach, null, ''],
    ['Visited your profile', visits, per100(visits, reach), 'of every 100 people reached'],
    ['Followed you', follows, per100(follows, visits), 'for every 100 profile visits'],
    ['Tapped the link in your bio', taps, per100(taps, visits), 'for every 100 profile visits'],
  ]
  return (
    <Section title="Growth funnel" hint="Last 28 days">
      <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map(([name, value, rate, of], i) => (
          <li key={name} className="rounded-lg border border-gray-100 p-3">
            <p className="text-xs font-medium text-gray-500">{i + 1}. {name}</p>
            <p className="text-2xl font-bold tabular-nums text-gray-900">{num(value)}</p>
            {rate != null && (
              <>
                <div className="mt-1 h-1.5 rounded-full bg-gray-100">
                  <div className="h-1.5 rounded-full bg-primary-500" style={{ width: `${Math.min(100, Math.max(2, rate))}%` }} />
                </div>
                <p className="mt-1 text-xs text-gray-600"><span className="font-semibold text-gray-900">{rate}</span> {of}</p>
              </>
            )}
          </li>
        ))}
      </ol>
      {taps === 0 && (
        <p className="mt-3 rounded-lg bg-primary-50 p-3 text-sm text-gray-800">
          Nobody tapped the link in your bio in 28 days. Check that the bio links to atyant.in, and tell people in reels to tap it.
        </p>
      )}
    </Section>
  )
}

const DAY_MS = 86400_000
// Days since 1970 in India time, and the Monday that starts that day's week (1 Jan 1970 was a Thursday).
const istDayNumber = (ms: number) => Math.floor((ms + 5.5 * 3600_000) / DAY_MS)
const weekStart = (day: number) => day - ((day + 3) % 7)

// Founder-only form for the follower goal, its date and the weekly posting target.
function TargetsForm({ goals, onDone }: { goals: InstagramGoals; onDone: () => void }) {
  const [save, { isLoading }] = useSetInstagramGoalsMutation()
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
    try {
      await save({ followers, by: form.by || null, postsPerWeek }).unwrap()
      onDone()
    } catch {
      setError('Could not save the targets. Try again.')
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

function Targets({ followers, netPerDay, goals, posts, canEdit }: {
  followers: number; netPerDay: number | null
  goals: InstagramGoals
  posts: InstagramPost[]
  canEdit: boolean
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
      {editing && <TargetsForm goals={goals} onDone={() => setEditing(false)} />}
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

function NotConnected() {
  return (
    <div className="card p-6">
      <h2 className="text-lg font-bold text-gray-900">Instagram is not connected yet</h2>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-gray-600">
        <li>At developers.facebook.com, create an app and add the Instagram product.</li>
        <li>Under &ldquo;API setup with Instagram login&rdquo;, add the startup&apos;s Instagram account and generate an access token.</li>
        <li>On the OPS server, set <code>INSTAGRAM_ACCESS_TOKEN</code> in <code>.env</code> and restart the backend.</li>
      </ol>
    </div>
  )
}

export default function InstagramPage() {
  const user = useCurrentUser()
  const isAdmin = user?.role === 'SUPER_ADMIN'
  const [sort, setSort] = useState<Sort>('Reach')
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview')
  const [trend, setTrend] = useState<(typeof TRENDS)[number]>('Followers')
  const [avatarBroken, setAvatarBroken] = useState(false)

  const overview = useGetInstagramOverviewQuery()
  const connected = overview.data?.connected === true
  const posts = useGetInstagramPostsQuery(undefined, { skip: !connected })
  const audience = useGetInstagramAudienceQuery(undefined, { skip: !connected })
  const comments = useGetInstagramCommentsQuery(undefined, { skip: !connected })
  const messages = useGetInstagramMessagesQuery(undefined, { skip: !connected || !isAdmin })

  if (!overview.data?.connected) {
    return (
      <div>
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Instagram</h1>
          <p className="text-sm text-gray-500">Account numbers, posts, audience, comments and messages.</p>
        </div>
        {overview.isLoading ? <Spinner />
          : overview.error ? <p className="text-sm text-red-700">{errorText(overview.error)}</p>
          : <NotConnected />}
      </div>
    )
  }

  const { profile, last28Days, history, goals } = overview.data
  const a = audience.data
  const share = (rows: { label: string; value: number }[] | null | undefined, code: string) => {
    const hit = rows?.find((r) => r.label === code)
    return hit && rows ? pct(hit.value, rows.reduce((sum, r) => sum + r.value, 0)) : null
  }
  const nonFollowers = share(a?.reachByFollowType, 'NON_FOLLOWER')
  const topSurface = a?.viewsBySurface?.[0]
  const followed = a?.follows?.find((r) => r.label === 'FOLLOWER')?.value
  const unfollowed = a?.follows?.find((r) => r.label === 'NON_FOLLOWER')?.value

  // Unanswered comments first, each group newest first (the backend already sorts by time).
  const inbox = [...(comments.data ?? [])].sort((x, y) => Number(y.needsReply) - Number(x.needsReply))
  const waiting = inbox.filter((c) => c.needsReply).length

  const sorted = [...(posts.data ?? [])].sort((x, y) => SORTS[sort](y) - SORTS[sort](x))
  const reaches = (posts.data ?? []).map((p) => p.insights?.reach).filter((v): v is number => v != null)
  const avgReach = reaches.length ? Math.round(reaches.reduce((s, v) => s + v, 0) / reaches.length) : null

  return (
    <div>
      <header className="card mb-6 overflow-hidden shadow-sm">
        <div className="h-20 bg-gradient-to-r from-primary-700 via-primary-500 to-fuchsia-500" />
        <div className="flex flex-wrap items-end gap-4 px-5 pb-5">
          <span className="-mt-10 flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-primary-100 text-2xl font-bold uppercase text-primary-700">
            {profile.profile_picture_url && !avatarBroken ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.profile_picture_url} alt="" referrerPolicy="no-referrer" onError={() => setAvatarBroken(true)} className="h-full w-full object-cover" />
            ) : profile.username[0]}
          </span>
          <div className="min-w-[9rem] flex-1 pt-3">
            <h1 className="truncate text-2xl font-bold text-gray-900">{profile.name || 'Instagram'}</h1>
            <p className="text-sm text-gray-500">@{profile.username}</p>
          </div>
          <dl className="flex gap-6 pt-3">
            {([['Followers', profile.followers_count], ['Following', profile.follows_count], ['Posts', profile.media_count]] as const).map(([name, value]) => (
              <div key={name}>
                <dd className="text-xl font-bold tabular-nums text-gray-900">{num(value)}</dd>
                <dt className="text-xs text-gray-500">{name}</dt>
              </div>
            ))}
          </dl>
          <a href={`https://www.instagram.com/${profile.username}/`} target="_blank" rel="noreferrer"
            className="flex items-center gap-1.5 rounded-lg bg-primary-500 px-3 py-2 text-sm font-semibold text-white hover:bg-primary-600">
            Open Instagram <ExternalLink size={14} aria-hidden />
          </a>
        </div>
      </header>

      <div role="tablist" aria-label="Instagram sections" className="mb-6 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-gray-200 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 sm:px-4 text-sm font-semibold ${tab === t ? 'border-primary-500 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-900'}`}>
            {t}
            {t === 'Inbox' && waiting > 0 && (
              <span className="rounded-full bg-primary-500 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
                {waiting}<span className="sr-only"> comments waiting for a reply</span>
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === 'Overview' && (
        <>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Last 28 days</h2>
        <dl className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Tile icon={Users} name="Reach" value={last28Days?.reach}
            note={nonFollowers != null ? `${nonFollowers}% were not following you` : undefined} />
          <Tile icon={Eye} name="Views" value={last28Days?.views}
            note={topSurface ? `Mostly from ${label(topSurface.label).toLowerCase()}` : undefined} />
          <Tile icon={Heart} name="Interactions" value={last28Days?.total_interactions}
            note={last28Days?.reach && last28Days.total_interactions != null ? `${((last28Days.total_interactions / last28Days.reach) * 100).toFixed(1)}% of people reached` : undefined} />
          <Tile icon={MousePointerClick} name="Profile visits" value={last28Days?.profile_views} />
          <Tile icon={UserPlus} name="New followers" value={followed}
            note={unfollowed != null ? `${num(unfollowed)} unfollowed` : undefined} />
        </dl>
        {!last28Days && (
          <p className="mb-6 text-sm text-gray-500">
            Instagram returned no insights for this account. Reach and views need the insights permission on the access token.
          </p>
        )}

          <Funnel reach={last28Days?.reach} visits={last28Days?.profile_views} follows={followed} taps={last28Days?.profile_links_taps} />
          <Targets followers={profile.followers_count} goals={goals} posts={posts.data ?? []} canEdit={user?.role === 'SUPER_ADMIN'}
            netPerDay={followed != null && unfollowed != null ? (followed - unfollowed) / 28 : null} />

        <Section title="Daily trend"
          hint={<Segmented name="Daily trend of" options={TRENDS} value={trend} onChange={setTrend} />}>
          {history.length < 2 ? (
            <Empty title="The graph fills in as daily snapshots build up." description={`${history.length} of 2 days recorded so far.`} />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={history} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="day" tickFormatter={shortDate} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} minTickGap={16} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip labelFormatter={(d) => shortDate(String(d))} contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} />
                <Line name={trend} dataKey={trend.toLowerCase()} stroke={PURPLE} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Section>
        </>
      )}

      {tab === 'Posts' && (
        <>
        <Section title="Posts" hint={
          <div className="flex flex-wrap items-center gap-2">
            {avgReach != null && <span>Average reach {num(avgReach)} ·</span>}
            <span>Sort by</span>
            <Segmented name="Sort posts by" options={Object.keys(SORTS) as Sort[]} value={sort} onChange={setSort} />
          </div>
        }>
          <Loadable query={posts} empty="No posts yet.">
            {() => (
              // Keyed by sort so a new order starts again from the left.
              <PostRow key={sort}>
                {sorted.map((p, i) => <PostCard key={p.id} post={p} top={sort !== 'Latest' && i === 0} />)}
              </PostRow>
            )}
          </Loadable>
        </Section>

        {!!posts.data?.length && <Analysis posts={posts.data} />}
        </>
      )}

      {tab === 'Audience' && (
        <>
          <Section title="Where it comes from" hint="Last 28 days">
            {audience.isLoading ? <Spinner /> : audience.error ? <p className="text-sm text-red-700">{errorText(audience.error)}</p> : (
              <div className="grid gap-6 md:grid-cols-2">
                <BarList title="Views by format" rows={a?.viewsBySurface ?? null} />
                <BarList title="People reached" rows={a?.reachByFollowType ?? null} />
              </div>
            )}
          </Section>
        <Section title="Who follows you" hint="All followers">
          {audience.isLoading ? <Spinner /> : audience.error ? <p className="text-sm text-red-700">{errorText(audience.error)}</p> : (
            <div className="grid gap-6 md:grid-cols-3">
              <BarList title="Top cities" rows={a?.cities ?? null} of={profile.followers_count} />
              <BarList title="Age" rows={a?.ages ? [...a.ages].sort((x, y) => x.label.localeCompare(y.label)) : null} />
              <BarList title="Gender" rows={a?.genders ?? null} />
            </div>
          )}
        </Section>
        </>
      )}

      {tab === 'Inbox' && (
        <div className={`grid gap-x-6 ${isAdmin ? 'lg:grid-cols-2' : ''}`}>
          <Section title="Comments" hint={waiting > 0 ? `${waiting} waiting for a reply` : 'All answered'}>
            <Loadable query={comments} empty="No comments on recent posts.">
              {() => (
                <ul className="divide-y divide-gray-100">
                  {inbox.map((c) => (
                    <li key={c.id} className="flex gap-3 py-2.5 text-sm">
                      <Initial name={c.username} />
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-gray-900"><span className="font-semibold">@{c.username}</span> {c.text}</p>
                        <p className="mt-0.5 break-words text-xs text-gray-500">
                          {shortDate(c.timestamp)} · on {c.post || 'a post'}
                        </p>
                      </div>
                      {c.needsReply && (
                        <a href={c.permalink} target="_blank" rel="noreferrer"
                          className="flex shrink-0 items-center gap-1 self-start rounded-lg border border-primary-500 px-2 py-1 text-xs font-semibold text-primary-700 hover:bg-primary-50">
                          <MessageCircle size={12} aria-hidden /> Reply
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Loadable>
          </Section>

          {isAdmin && (
            <Section title="Messages" hint="Latest 10 · reply in Instagram">
              <Loadable query={messages} empty="No conversations.">
                {(rows) => (
                  <ul className="divide-y divide-gray-100">
                    {rows.map((m) => (
                      <li key={m.id} className="flex gap-3 py-2.5 text-sm">
                        <Initial name={m.with} />
                        <div className="min-w-0 flex-1">
                          <p className="flex items-baseline justify-between gap-2">
                            <span className="truncate font-semibold text-gray-900">@{m.with}</span>
                            <span className="shrink-0 text-xs text-gray-500">{shortDate(m.updatedTime)}</span>
                          </p>
                          <p className="break-words text-gray-600">{m.lastFromUs ? 'You: ' : ''}{m.lastMessage || '(no text, open Instagram to view)'}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Loadable>
            </Section>
          )}
        </div>
      )}
    </div>
  )
}
