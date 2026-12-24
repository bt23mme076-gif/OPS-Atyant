'use client'

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ExternalLink } from 'lucide-react'
import { useCurrentUser } from '@/store/hooks'
import { Empty, Spinner } from '@/components/ui'
import {
  useGetInstagramCommentsQuery,
  useGetInstagramMessagesQuery,
  useGetInstagramOverviewQuery,
  useGetInstagramPostsQuery,
} from '@/store/api/instagramApi'

const PURPLE = '#6965BC'

const num = (n?: number | null) => (n == null ? '—' : n.toLocaleString('en-IN'))
const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

// The backend passes Instagram's own error text through as { message }.
function errorText(error: unknown) {
  const message = (error as { data?: { message?: string } })?.data?.message
  return message ?? 'Could not load this from Instagram. Please refresh.'
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="card mb-6 p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-gray-900">{title}</h2>
        {hint && <p className="text-xs text-gray-500">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

// Loading, error and empty handling shared by the three lists.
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

  const overview = useGetInstagramOverviewQuery()
  const connected = overview.data?.connected === true
  const posts = useGetInstagramPostsQuery(undefined, { skip: !connected })
  const comments = useGetInstagramCommentsQuery(undefined, { skip: !connected })
  const messages = useGetInstagramMessagesQuery(undefined, { skip: !connected || !isAdmin })

  const header = (
    <div className="mb-6">
      <h1 className="text-2xl font-bold text-gray-900">Instagram</h1>
      <p className="text-sm text-gray-500">
        {overview.data?.connected ? `@${overview.data.profile.username}` : 'Account numbers, posts, comments and messages.'}
      </p>
    </div>
  )

  if (overview.isLoading) return <div>{header}<Spinner /></div>
  if (overview.error) return <div>{header}<p className="text-sm text-red-700">{errorText(overview.error)}</p></div>
  if (!overview.data?.connected) return <div>{header}<NotConnected /></div>

  const { profile, last28Days, history } = overview.data
  const tiles: [string, number | null | undefined][] = [
    ['Followers', profile.followers_count],
    ['Following', profile.follows_count],
    ['Posts', profile.media_count],
    ['Reach (28 days)', last28Days?.reach],
    ['Views (28 days)', last28Days?.views],
    ['Profile visits (28 days)', last28Days?.profile_views],
    ['Interactions (28 days)', last28Days?.total_interactions],
  ]

  return (
    <div>
      {header}

      <dl className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div key={label} className="card p-4">
            <dt className="text-xs text-gray-500">{label}</dt>
            <dd className="mt-1 text-xl font-bold text-gray-900">{num(value)}</dd>
          </div>
        ))}
      </dl>
      {!last28Days && (
        <p className="mb-6 text-sm text-gray-500">
          Instagram returned no insights for this account. Reach and views need the insights permission on the access token.
        </p>
      )}

      <Section title="Follower growth" hint="One snapshot a day">
        {history.length < 2 ? (
          <Empty title="The graph fills in as daily snapshots build up." description={`${history.length} of 2 days recorded so far.`} />
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={history} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
              <XAxis dataKey="day" tickFormatter={shortDate} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} minTickGap={16} />
              <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip labelFormatter={(d) => shortDate(String(d))} contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} />
              <Line name="Followers" dataKey="followers" stroke={PURPLE} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Section>

      <Section title="Recent posts" hint="Latest 12">
        <Loadable query={posts} empty="No posts yet.">
          {(rows) => (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="text-xs text-gray-500">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Post</th>
                    <th className="px-3 py-2 font-medium">Date</th>
                    {['Likes', 'Comments', 'Reach', 'Views', 'Saves', 'Shares'].map((h) => (
                      <th key={h} className="px-3 py-2 text-right font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => (
                    <tr key={p.id} className="border-t border-gray-100">
                      <td className="max-w-[280px] py-2 pr-3">
                        <a href={p.permalink} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-gray-900 hover:underline">
                          <span className="truncate">{p.caption?.trim() || `(${p.media_product_type.toLowerCase()}, no caption)`}</span>
                          <ExternalLink size={12} className="shrink-0 text-gray-400" aria-hidden />
                        </a>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-gray-500">{shortDate(p.timestamp)}</td>
                      {[p.like_count, p.comments_count, p.insights?.reach, p.insights?.views, p.insights?.saved, p.insights?.shares].map((v, i) => (
                        <td key={i} className="px-3 py-2 text-right tabular-nums text-gray-700">{num(v)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Loadable>
      </Section>

      <Section title="Latest comments" hint="Across recent posts">
        <Loadable query={comments} empty="No comments on recent posts.">
          {(rows) => (
            <ul className="divide-y divide-gray-100">
              {rows.map((c) => (
                <li key={c.id} className="py-2.5 text-sm">
                  <p className="break-words text-gray-900"><span className="font-semibold">@{c.username}</span> {c.text}</p>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {shortDate(c.timestamp)} · on{' '}
                    <a href={c.permalink} target="_blank" rel="noreferrer" className="hover:underline">{c.post || 'a post'}</a>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Loadable>
      </Section>

      {isAdmin && (
        <Section title="Messages" hint="Latest 10 conversations · reply in Instagram">
          <Loadable query={messages} empty="No conversations.">
            {(rows) => (
              <ul className="divide-y divide-gray-100">
                {rows.map((m) => (
                  <li key={m.id} className="py-2.5 text-sm">
                    <p className="font-semibold text-gray-900">@{m.with}</p>
                    <p className="break-words text-gray-600">{m.lastFromUs ? 'You: ' : ''}{m.lastMessage || '(no text, open Instagram to view)'}</p>
                    <p className="mt-0.5 text-xs text-gray-500">{shortDate(m.updatedTime)}</p>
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
