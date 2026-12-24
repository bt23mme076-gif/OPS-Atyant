'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Eye, Heart, Instagram, Linkedin, Send, Users } from 'lucide-react'
import { Empty, Spinner } from '@/components/ui'
import { DAY_MS, errorText, istDayNumber, label, num, pct, Section, Segmented, shortDate, Tile, weekStart } from '@/components/social'
import { useGetInstagramOverviewQuery, useGetInstagramPostsQuery } from '@/store/api/instagramApi'
import { useGetLinkedinPageOverviewQuery, useGetLinkedinPagePostsQuery } from '@/store/api/linkedinPageApi'

type Platform = 'Instagram' | 'LinkedIn'
type Post = {
  id: string; platform: Platform; format: string; kind: Kind; caption: string; permalink: string; timestamp: string
  reach?: number; likes?: number; comments?: number; shares?: number
}

// Chart colours are checked for colour-blind separation, and every chart also names its parts in words.
const COLOR = { Instagram: '#ee7fac', LinkedIn: '#257de0' } as const
const ICON = { Instagram, LinkedIn: Linkedin } as const
// What a post is, across both platforms. Fixed order and colours, so a kind keeps its colour whatever else is shown.
const KINDS = [
  ['Reels and video', '#f47230'], ['Images and carousels', '#00b894'], ['Text', '#f2a600'],
  ['Documents', '#008a17'], ['Articles', '#6a4ce2'], ['Other', '#94A3B8'],
] as const
type Kind = (typeof KINDS)[number][0]
const INSTAGRAM_KIND: Record<string, Kind> = { REELS: 'Reels and video', FEED: 'Images and carousels' }
const LINKEDIN_KIND: Record<string, Kind> = {
  Video: 'Reels and video', Image: 'Images and carousels', Images: 'Images and carousels', Text: 'Text', Document: 'Documents', Article: 'Articles',
}
const SHARES = { Posts: () => 1, Reach: (p: Post) => p.reach, Likes: (p: Post) => p.likes }
type Share = keyof typeof SHARES
const TOOLTIP = { contentStyle: { fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }, itemStyle: { color: '#334155' } }
const weekOf = (p: { timestamp: string }) => weekStart(istDayNumber(+new Date(p.timestamp)))

const COLUMNS = [['Reach', 'reach'], ['Likes', 'likes'], ['Comments', 'comments'], ['Shares', 'shares']] as const
const SORTS = {
  Latest: (p: Post) => +new Date(p.timestamp),
  Reach: (p: Post) => p.reach ?? -1,
  Likes: (p: Post) => p.likes ?? -1,
  Comments: (p: Post) => p.comments ?? -1,
}
type Sort = keyof typeof SORTS
const PLATFORMS = ['All', 'Instagram', 'LinkedIn'] as const

const WEEK_MS = 7 * 86400_000
const lastWeek = (posts?: { timestamp: string }[]) => posts?.filter((p) => Date.now() - +new Date(p.timestamp) < WEEK_MS).length

// The sum of what is known, with the split written out so a missing platform never reads as zero.
function combined(instagram?: number | null, linkedin?: number | null) {
  const known = [instagram, linkedin].filter((v): v is number => v != null)
  return {
    value: known.length ? known.reduce((sum, v) => sum + v, 0) : null,
    note: `Instagram ${num(instagram)} · LinkedIn ${num(linkedin)}`,
  }
}

export default function ContentPage() {
  const [platform, setPlatform] = useState<(typeof PLATFORMS)[number]>('All')
  const [sort, setSort] = useState<Sort>('Latest')
  const [search, setSearch] = useState('')
  const [share, setShare] = useState<Share>('Posts')

  const igOverview = useGetInstagramOverviewQuery()
  const liOverview = useGetLinkedinPageOverviewQuery()
  const ig = igOverview.data?.connected ? igOverview.data : null
  const li = liOverview.data?.connected ? liOverview.data : null
  const igPosts = useGetInstagramPostsQuery(undefined, { skip: !ig })
  const liPosts = useGetLinkedinPagePostsQuery(undefined, { skip: !li })

  const posts: Post[] = [
    ...(igPosts.data ?? []).map((p) => ({
      id: p.id, platform: 'Instagram' as const, format: label(p.media_product_type), kind: INSTAGRAM_KIND[p.media_product_type] ?? 'Other', caption: p.caption ?? '',
      permalink: p.permalink, timestamp: p.timestamp,
      reach: p.insights?.reach, likes: p.like_count, comments: p.comments_count, shares: p.insights?.shares,
    })),
    ...(liPosts.data ?? []).map((p) => ({
      id: p.id, platform: 'LinkedIn' as const, format: p.format, kind: LINKEDIN_KIND[p.format] ?? 'Other', caption: p.caption,
      permalink: p.permalink, timestamp: p.timestamp,
      reach: p.insights?.reach, likes: p.insights?.likes, comments: p.insights?.comments, shares: p.insights?.shares,
    })),
  ]
  const shown = posts
    .filter((p) => (platform === 'All' || p.platform === platform) && p.caption.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => SORTS[sort](b) - SORTS[sort](a))

  // Graph: one row per day of the last 28, with each platform's views where it reported any.
  const from = new Date(Date.now() - 28 * DAY_MS).toISOString().slice(0, 10)
  const days = new Map<string, { day: string; Instagram?: number | null; LinkedIn?: number }>()
  for (const d of ig?.history ?? []) days.set(d.day, { day: d.day, Instagram: d.views })
  for (const d of li?.history ?? []) days.set(d.day, { ...days.get(d.day), day: d.day, LinkedIn: d.impressions })
  const trend = [...days.values()].filter((d) => d.day >= from).sort((a, b) => a.day.localeCompare(b.day))

  // Pie: the chosen number added up per kind of post. A post with no number is left out and counted in the note.
  const known = posts.filter((p) => SHARES[share](p) != null)
  const slices = KINDS
    .map(([name, color]) => ({ name, color, value: known.filter((p) => p.kind === name).reduce((sum, p) => sum + SHARES[share](p)!, 0) }))
    .filter((s) => s.value > 0)
  const total = slices.reduce((sum, s) => sum + s.value, 0)

  // Pictograph: only the latest 24 posts per platform are loaded, so a week at or before a full list's oldest post would undercount.
  const cutoff = Math.max(-Infinity, ...[igPosts.data ?? [], liPosts.data ?? []].filter((l) => l.length >= 24).map((l) => Math.min(...l.map(weekOf))))
  const weeks = Array.from({ length: 4 }, (_, i) => weekStart(istDayNumber(Date.now())) - i * 7).filter((w) => w > cutoff)
  const loadingPosts = igPosts.isLoading || liPosts.isLoading

  const sources = [
    { name: 'Instagram', href: '/instagram', overview: igOverview, error: igOverview.error ?? igPosts.error },
    { name: 'LinkedIn', href: '/linkedin', overview: liOverview, error: liOverview.error ?? liPosts.error },
  ]

  return (
    <div>
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Content</h1>
        <p className="mt-1 text-sm text-gray-500">
          Everything we posted, in one place. Full breakdowns are on{' '}
          <Link href="/instagram" className="font-medium text-primary-700 underline">Instagram</Link> and{' '}
          <Link href="/linkedin" className="font-medium text-primary-700 underline">LinkedIn</Link>.
        </p>
      </header>

      {sources.map(({ name, href, overview, error }) => (error || overview.data?.connected === false) && (
        <p key={name} role="status" className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
          {error ? `Some ${name} data is missing here. ${errorText(error)}` : <>{name} is not connected, so its posts and numbers are missing here. <Link href={href} className="font-semibold underline">Open {name}</Link></>}
        </p>
      ))}

      {igOverview.isLoading || liOverview.isLoading ? <Spinner /> : (
        <dl className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Tile icon={Users} name="Followers" {...combined(ig?.profile.followers_count, li?.profile.followers)} />
          <Tile icon={Eye} name="Views, last 28 days" {...combined(ig?.last28Days?.views, li?.last28Days?.impressions)} />
          <Tile icon={Heart} name="Interactions, last 28 days" {...combined(ig?.last28Days?.total_interactions, li?.last28Days?.interactions)} />
          <Tile icon={Send} name="Posts, last 7 days" {...combined(lastWeek(igPosts.data), lastWeek(liPosts.data))} />
        </dl>
      )}

      <Section title="Daily views" hint="Instagram views and LinkedIn impressions, last 28 days">
        {igOverview.isLoading || liOverview.isLoading ? <Spinner /> : trend.length < 2 ? <Empty title="The graph fills in as daily numbers build up." /> : (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={trend} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
              <XAxis dataKey="day" tickFormatter={shortDate} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} minTickGap={16} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip labelFormatter={(d) => shortDate(String(d))} formatter={(v) => num(Number(v))} {...TOOLTIP} />
              <Legend formatter={(name) => <span className="text-xs text-gray-700">{name}</span>} />
              {/* The LinkedIn line is dashed as well as blue, so the two are told apart without colour. */}
              {ig && <Line dataKey="Instagram" stroke={COLOR.Instagram} strokeWidth={2} dot={false} legendType="plainline" />}
              {li && <Line dataKey="LinkedIn" stroke={COLOR.LinkedIn} strokeWidth={2} strokeDasharray="6 4" dot={false} legendType="plainline" />}
            </LineChart>
          </ResponsiveContainer>
        )}
      </Section>

      <div className="grid gap-x-6 lg:grid-cols-2">
        <Section title="What we post" hint={<Segmented name="Share of" options={Object.keys(SHARES) as Share[]} value={share} onChange={setShare} />}>
          {loadingPosts ? <Spinner /> : !slices.length ? <Empty title="Nothing to show for this yet." /> : (
            <>
              <div className="flex flex-wrap items-center gap-6">
                <div className="h-48 w-48 shrink-0">
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={slices} dataKey="value" nameKey="name" outerRadius="100%" startAngle={90} endAngle={-270} stroke="#fff" strokeWidth={2} isAnimationActive={false}>
                        {slices.map((s) => <Cell key={s.name} fill={s.color} />)}
                      </Pie>
                      <Tooltip formatter={(v) => `${num(Number(v))} · ${pct(Number(v), total)}%`} {...TOOLTIP} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="min-w-[13rem] flex-1 space-y-2 text-sm">
                  {slices.map((s) => (
                    <li key={s.name} className="flex items-center gap-2">
                      <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: s.color }} />
                      <span className="flex-1 text-gray-800">{s.name}</span>
                      <span className="tabular-nums text-gray-500">{num(s.value)} <span className="font-semibold text-gray-900">{pct(s.value, total)}%</span></span>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="mt-4 text-xs text-gray-500">
                {share === 'Posts' ? 'Count of' : `${share} of`} the latest 24 posts on each platform.
                {known.length < posts.length && ` ${posts.length - known.length} with no number yet are left out.`}
              </p>
            </>
          )}
        </Section>

        <Section title="Posting rhythm" hint="One icon is one post">
          {loadingPosts ? <Spinner /> : !weeks.length ? <Empty title="Nothing to show for this yet." /> : (
            <ul className="space-y-3">
              {weeks.map((w, i) => {
                const inWeek = posts.filter((p) => weekOf(p) === w).sort((a, b) => +new Date(a.timestamp) - +new Date(b.timestamp))
                const count = (name: Platform, on: unknown) => `${name} ${on ? inWeek.filter((p) => p.platform === name).length : '—'}`
                return (
                  <li key={w}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="text-gray-800">{i === 0 ? 'This week' : `Week of ${new Date(w * DAY_MS).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })}`}</span>
                      <span className="shrink-0 tabular-nums text-gray-500">{count('Instagram', ig)} · {count('LinkedIn', li)}</span>
                    </div>
                    <div className="mt-1 flex min-h-6 flex-wrap items-center gap-1">
                      {inWeek.length === 0 && <span className="text-xs text-gray-400">No posts</span>}
                      {inWeek.map((p) => {
                        const Icon = ICON[p.platform]
                        const name = `${p.platform}, ${shortDate(p.timestamp)}: ${p.caption.trim().slice(0, 80) || '(no caption)'}`
                        return (
                          <a key={p.id} href={p.permalink} target="_blank" rel="noreferrer" title={name} aria-label={name} className="rounded p-0.5 hover:bg-gray-100">
                            <Icon size={20} color={COLOR[p.platform]} aria-hidden />
                          </a>
                        )
                      })}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Section>
      </div>

      <Section title="Posts" hint={
        <div className="flex flex-wrap items-center gap-2">
          <Segmented name="Platform" options={PLATFORMS} value={platform} onChange={setPlatform} />
          <Segmented name="Sort posts by" options={Object.keys(SORTS) as Sort[]} value={sort} onChange={setSort} />
        </div>
      }>
        <input type="search" aria-label="Search captions" placeholder="Search captions" value={search}
          onChange={(e) => setSearch(e.target.value)} className="input mb-4 max-w-sm" />
        {shown.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-xs text-gray-500">
                  <th scope="col" className="py-2 pr-3 font-medium">Post</th>
                  {COLUMNS.map(([name]) => <th key={name} scope="col" className="px-2 py-2 text-right font-medium">{name}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {shown.map((p) => (
                  <tr key={p.id}>
                    <td className="max-w-xs py-2.5 pr-3">
                      <a href={p.permalink} target="_blank" rel="noreferrer" className="line-clamp-2 break-words text-gray-900 hover:underline">{p.caption.trim() || '(no caption)'}</a>
                      <p className="mt-0.5 text-xs text-gray-500">{p.platform} · {p.format} · {shortDate(p.timestamp)}</p>
                    </td>
                    {COLUMNS.map(([name, key]) => <td key={name} className="px-2 py-2.5 text-right tabular-nums text-gray-700">{num(p[key])}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {igOverview.isLoading || liOverview.isLoading || igPosts.isLoading || liPosts.isLoading ? <Spinner />
          : shown.length === 0 && <Empty title={posts.length ? 'No posts match.' : 'No posts to show.'} />}
      </Section>
    </div>
  )
}
