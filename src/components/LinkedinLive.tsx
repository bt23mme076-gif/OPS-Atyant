'use client'

import { useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ExternalLink, Eye, Heart, MessageCircle, MousePointerClick, UserPlus, Users } from 'lucide-react'
import { useCurrentUser } from '@/store/hooks'
import { Empty, Spinner } from '@/components/ui'
import { BarList, errorText, Loadable, num, Section, Segmented, shortDate, Targets, Tile } from '@/components/social'
import {
  useGetLinkedinPageAudienceQuery,
  useGetLinkedinPageCommentsQuery,
  useGetLinkedinPageOverviewQuery,
  useGetLinkedinPagePostsQuery,
  useSetLinkedinPageGoalsMutation,
  type LinkedinPagePost,
} from '@/store/api/linkedinPageApi'

const TRENDS = { Impressions: 'impressions', Interactions: 'interactions', 'New followers': 'newFollowers' } as const
type Trend = keyof typeof TRENDS

const COLUMNS = [['Reach', 'reach'], ['Impressions', 'impressions'], ['Clicks', 'clicks'], ['Reactions', 'likes'], ['Comments', 'comments'], ['Reposts', 'shares']] as const
const SORTS = {
  Latest: (p: LinkedinPagePost) => +new Date(p.timestamp),
  Reach: (p: LinkedinPagePost) => p.insights?.reach ?? -1,
  Clicks: (p: LinkedinPagePost) => p.insights?.clicks ?? -1,
  Comments: (p: LinkedinPagePost) => p.insights?.comments ?? -1,
}
type Sort = keyof typeof SORTS

function NotConnected() {
  return (
    <div className="card p-6">
      <h2 className="text-lg font-bold text-gray-900">LinkedIn is not connected yet</h2>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-gray-600">
        <li>At linkedin.com/developers, open the app, verify it with your company Page, and request the Community Management API under Products.</li>
        <li>Once LinkedIn approves it, a Page super admin generates an access token with the token generator there.</li>
        <li>On the OPS server, set <code>LINKEDIN_ACCESS_TOKEN</code> and <code>LINKEDIN_ORGANIZATION_ID</code> in <code>.env</code> and restart the backend.</li>
      </ol>
    </div>
  )
}

// Live numbers of the company Page, shown inside the LinkedIn page.
export default function LinkedinLive() {
  const user = useCurrentUser()
  const isAdmin = user?.role === 'SUPER_ADMIN'
  // LinkedIn allows member comments to be shown only to the people who manage the Page.
  const seesComments = isAdmin || user?.role === 'MANAGER'
  const [trend, setTrend] = useState<Trend>('Impressions')
  const [sort, setSort] = useState<Sort>('Latest')

  const overview = useGetLinkedinPageOverviewQuery()
  const connected = overview.data?.connected === true
  const posts = useGetLinkedinPagePostsQuery(undefined, { skip: !connected })
  const audience = useGetLinkedinPageAudienceQuery(undefined, { skip: !connected })
  const comments = useGetLinkedinPageCommentsQuery(undefined, { skip: !connected || !seesComments })
  const [saveGoals] = useSetLinkedinPageGoalsMutation()

  if (!overview.data?.connected) {
    return (
      <div>
        {overview.isLoading ? <Spinner />
          : overview.error ? <p className="text-sm text-red-700">{errorText(overview.error)}</p>
          : <NotConnected />}
      </div>
    )
  }

  const { profile, last28Days, history, goals } = overview.data
  const gainDays = history.slice(-28).filter((d) => d.newFollowers != null).length
  const waiting = (comments.data ?? []).filter((c) => c.needsReply).length
  const inbox = [...(comments.data ?? [])].sort((x, y) => Number(y.needsReply) - Number(x.needsReply))

  return (
    <div>
      <header className="card mb-6 flex flex-wrap items-center gap-4 p-5 shadow-sm">
        <div className="min-w-[9rem] flex-1">
          <h2 className="truncate text-xl font-bold text-gray-900">{profile.name}</h2>
          <p className="text-sm text-gray-500">LinkedIn Page · refreshed every 8 hours</p>
        </div>
        <dl>
          <dd className="text-xl font-bold tabular-nums text-gray-900">{num(profile.followers)}</dd>
          <dt className="text-xs text-gray-500">Followers</dt>
        </dl>
        {profile.vanityName && (
          <a href={`https://www.linkedin.com/company/${profile.vanityName}/`} target="_blank" rel="noreferrer"
            className="flex items-center gap-1.5 rounded-lg bg-primary-500 px-3 py-2 text-sm font-semibold text-white hover:bg-primary-600">
            Open LinkedIn <ExternalLink size={14} aria-hidden />
          </a>
        )}
      </header>

      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Last 28 days</h2>
      <dl className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Tile icon={Eye} name="Impressions" value={last28Days?.impressions} />
        <Tile icon={Heart} name="Interactions" value={last28Days?.interactions} note="Reactions, comments, reposts" />
        <Tile icon={MousePointerClick} name="Clicks" value={last28Days?.clicks} />
        <Tile icon={Users} name="Page views" value={last28Days?.pageViews} />
        <Tile icon={UserPlus} name="New followers" value={last28Days?.newFollowers} note="LinkedIn reports these 2 days late" />
      </dl>

      <Targets followers={profile.followers} goals={goals} posts={posts.data ?? []} canEdit={isAdmin} onSave={(g) => saveGoals(g).unwrap()}
        netPerDay={gainDays > 0 && last28Days?.newFollowers != null ? last28Days.newFollowers / gainDays : null} />

      <Section title="Daily trend" hint={<Segmented name="Daily trend of" options={Object.keys(TRENDS) as Trend[]} value={trend} onChange={setTrend} />}>
        {history.length < 2 ? <Empty title="LinkedIn has no daily numbers yet." /> : (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={history} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
              <XAxis dataKey="day" tickFormatter={shortDate} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} minTickGap={16} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip labelFormatter={(d) => shortDate(String(d))} contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} />
              <Line name={trend} dataKey={TRENDS[trend]} stroke="#6965BC" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Section>

      <Section title="Posts" hint={<Segmented name="Sort posts by" options={Object.keys(SORTS) as Sort[]} value={sort} onChange={setSort} />}>
        <Loadable query={posts} empty="No posts yet.">
          {(rows) => (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-left text-xs text-gray-500">
                    <th scope="col" className="py-2 pr-3 font-medium">Post</th>
                    {COLUMNS.map(([name]) => <th key={name} scope="col" className="px-2 py-2 text-right font-medium">{name}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {[...rows].sort((x, y) => SORTS[sort](y) - SORTS[sort](x)).map((p) => (
                    <tr key={p.id}>
                      <td className="max-w-xs py-2.5 pr-3">
                        <a href={p.permalink} target="_blank" rel="noreferrer" className="line-clamp-2 break-words text-gray-900 hover:underline">{p.caption.trim() || '(no text)'}</a>
                        <p className="mt-0.5 text-xs text-gray-500">{shortDate(p.timestamp)} · {p.format}</p>
                      </td>
                      {COLUMNS.map(([name, key]) => <td key={name} className="px-2 py-2.5 text-right tabular-nums text-gray-700">{num(p.insights?.[key])}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Loadable>
      </Section>

      <Section title="Who follows you" hint="All followers">
        {audience.isLoading ? <Spinner /> : audience.error ? <p className="text-sm text-red-700">{errorText(audience.error)}</p> : (
          <div className="grid gap-6 md:grid-cols-3">
            <BarList title="Top job functions" rows={audience.data?.functions ?? null} of={profile.followers} />
            <BarList title="Seniority" rows={audience.data?.seniorities ?? null} />
            <BarList title="Company size" rows={audience.data?.companySizes ?? null} />
          </div>
        )}
      </Section>

      {seesComments && (
        <Section title="Comments" hint={comments.data && (waiting > 0 ? `${waiting} waiting for a reply` : 'None waiting')}>
          <Loadable query={comments} empty="No comments on recent posts.">
            {() => (
              <ul className="divide-y divide-gray-100">
                {inbox.map((c) => (
                  <li key={c.id} className="flex gap-3 py-2.5 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-gray-900">{c.fromUs && <span className="font-semibold">You: </span>}{c.text || '(no text)'}</p>
                      <p className="mt-0.5 break-words text-xs text-gray-500">{shortDate(c.timestamp)} · on {c.post || 'a post'}</p>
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
      )}
    </div>
  )
}
