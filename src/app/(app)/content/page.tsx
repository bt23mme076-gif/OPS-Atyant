'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Eye, Heart, Send, Users } from 'lucide-react'
import { Empty, Spinner } from '@/components/ui'
import { errorText, label, num, Section, Segmented, shortDate, Tile } from '@/components/social'
import { useGetInstagramOverviewQuery, useGetInstagramPostsQuery } from '@/store/api/instagramApi'
import { useGetLinkedinPageOverviewQuery, useGetLinkedinPagePostsQuery } from '@/store/api/linkedinPageApi'

type Platform = 'Instagram' | 'LinkedIn'
type Post = {
  id: string; platform: Platform; format: string; caption: string; permalink: string; timestamp: string
  reach?: number; likes?: number; comments?: number; shares?: number
}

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

  const igOverview = useGetInstagramOverviewQuery()
  const liOverview = useGetLinkedinPageOverviewQuery()
  const ig = igOverview.data?.connected ? igOverview.data : null
  const li = liOverview.data?.connected ? liOverview.data : null
  const igPosts = useGetInstagramPostsQuery(undefined, { skip: !ig })
  const liPosts = useGetLinkedinPagePostsQuery(undefined, { skip: !li })

  const posts: Post[] = [
    ...(igPosts.data ?? []).map((p) => ({
      id: p.id, platform: 'Instagram' as const, format: label(p.media_product_type), caption: p.caption ?? '',
      permalink: p.permalink, timestamp: p.timestamp,
      reach: p.insights?.reach, likes: p.like_count, comments: p.comments_count, shares: p.insights?.shares,
    })),
    ...(liPosts.data ?? []).map((p) => ({
      id: p.id, platform: 'LinkedIn' as const, format: p.format, caption: p.caption,
      permalink: p.permalink, timestamp: p.timestamp,
      reach: p.insights?.reach, likes: p.insights?.likes, comments: p.insights?.comments, shares: p.insights?.shares,
    })),
  ]
  const shown = posts
    .filter((p) => (platform === 'All' || p.platform === platform) && p.caption.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => SORTS[sort](b) - SORTS[sort](a))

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
