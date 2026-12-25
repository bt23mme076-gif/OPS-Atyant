'use client'

import { useEffect, useState } from 'react'
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useCurrentUser } from '@/store/hooks'
import { Button, Empty, Spinner } from '@/components/ui'
import {
  type DailyChart,
  type DailyPoint,
  useGetDailyChartsQuery,
  useSubmitDailyUpdateMutation,
} from '@/store/api/dailyUpdatesApi'
import { useCreateAnnouncementMutation } from '@/store/api/announcementsApi'
import { extractErrorMessage } from '@/lib/utils'

const PURPLE = '#6965BC'
const GREEN = '#16A34A'

const shortDay = (day: string) =>
  new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

function PointTooltip({ active, payload }: { active?: boolean; payload?: { payload: DailyPoint }[] }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="max-w-xs rounded-lg border border-gray-200 bg-white p-3 text-xs shadow-sm">
      <p className="font-semibold text-gray-900">{shortDay(p.day)}</p>
      <p className="text-gray-600">
        {p.hours === null ? 'No update logged' : `${p.hours} h worked`} · {p.tasksDone} task{p.tasksDone === 1 ? '' : 's'} done
      </p>
      {p.summary && <p className="mt-1 whitespace-pre-wrap break-words text-gray-500">{p.summary}</p>}
    </div>
  )
}

function InternChart({ chart, title }: { chart: DailyChart; title: string }) {
  const logged = chart.series.filter((p) => p.hours !== null)
  const totalHours = logged.reduce((sum, p) => sum + (p.hours ?? 0), 0)

  return (
    <div className="card p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-gray-900">{title}</h2>
        <p className="text-xs text-gray-500">
          {logged.length} of {chart.series.length} days logged · {totalHours} h total
        </p>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <ComposedChart data={chart.series} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
          <XAxis dataKey="day" tickFormatter={shortDay} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} minTickGap={16} />
          <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: '#F8FAFC' }} content={<PointTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar name="Hours worked" dataKey="hours" fill={PURPLE} radius={[4, 4, 0, 0]} />
          <Line name="Tasks done" dataKey="tasksDone" stroke={GREEN} strokeWidth={2} dot={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

function UpdateForm({ today }: { today?: DailyPoint }) {
  const [submit, { isLoading }] = useSubmitDailyUpdateMutation()
  const [summary, setSummary] = useState('')
  const [hours, setHours] = useState('')
  const [message, setMessage] = useState('')

  // Prefill with today's entry so submitting again edits it.
  useEffect(() => {
    if (today?.hours != null) {
      setSummary(today.summary ?? '')
      setHours(String(today.hours))
    }
  }, [today?.hours, today?.summary])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const h = Number(hours)
    if (!summary.trim() || hours === '' || Number.isNaN(h) || h < 0 || h > 24) {
      setMessage('Write what you did and enter hours between 0 and 24.')
      return
    }
    try {
      await submit({ summary: summary.trim(), hours: h }).unwrap()
      setMessage('Saved. You can edit it until midnight.')
    } catch {
      setMessage('Could not save your update. Please try again.')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card mb-6 grid gap-4 p-5">
      <div>
        <h2 className="text-lg font-bold text-gray-900">What did you do today?</h2>
        <p className="text-sm text-gray-500">
          {today?.hours != null ? 'You have logged today. Submitting again updates it.' : 'One short note and your hours. It takes a minute.'}
        </p>
      </div>
      <div>
        <label htmlFor="daily-summary" className="label mb-1 block">Today&apos;s work</label>
        <textarea
          id="daily-summary"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="In 20 to 30 words: what you worked on, what you finished, anything blocking you"
          rows={4}
          maxLength={2000}
          className="input"
        />
      </div>
      <div className="max-w-[160px]">
        <label htmlFor="daily-hours" className="label mb-1 block">Hours worked</label>
        <input
          id="daily-hours"
          type="number"
          min={0}
          max={24}
          step={0.5}
          value={hours}
          onChange={(e) => setHours(e.target.value)}
          className="input"
        />
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" size="md" loading={isLoading}>
          {today?.hours != null ? 'Update' : 'Submit'}
        </Button>
        <p role="status" className="text-sm text-gray-600">{message}</p>
      </div>
    </form>
  )
}

// Posts an announcement, which the backend emails and pushes to the whole current team.
function TeamMessageForm({ senderName }: { senderName: string }) {
  const [send, { isLoading }] = useCreateAnnouncementMutation()
  const [text, setText] = useState('')
  const [status, setStatus] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const message = text.trim()
    if (!message) {
      setStatus('Write a message first.')
      return
    }
    if (!confirm('Send this message to the whole team? Emails cannot be taken back.')) return
    setStatus('')
    try {
      await send({ title: `Message from ${senderName}`, message, type: 'GENERAL' }).unwrap()
      setText('')
      setStatus('Sent to the whole team.')
    } catch (err) {
      setStatus(`Not sent: ${extractErrorMessage(err)}`)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card mb-6 grid gap-3 p-5">
      <div>
        <label htmlFor="team-message" className="text-lg font-bold text-gray-900">Message everyone</label>
        <p id="team-message-hint" className="text-sm text-gray-500">
          Goes to the whole team by email and phone alert, and shows on their dashboard.
        </p>
      </div>
      <textarea
        id="team-message"
        aria-describedby="team-message-hint"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="e.g. Please log today's update before 10 pm"
        rows={3}
        maxLength={5000}
        className="input"
      />
      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" size="md" loading={isLoading}>Send to everyone</Button>
        <p role="status" className="text-sm text-gray-600">{status}</p>
      </div>
    </form>
  )
}

export default function DailyUpdatePage() {
  const user = useCurrentUser()
  const isIntern = user?.role === 'INTERN'
  const { data: charts = [], isLoading, isError } = useGetDailyChartsQuery()

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Daily Update</h1>
        <p className="text-sm text-gray-500">
          {isIntern ? 'Log each day and watch your last 30 days build up.' : 'Hours and completed tasks per intern, last 30 days.'}
        </p>
      </div>

      {user?.role === 'SUPER_ADMIN' && <TeamMessageForm senderName={user.name.trim()} />}
      {isIntern && <UpdateForm today={charts[0]?.series.at(-1)} />}

      {isLoading ? (
        <Spinner />
      ) : isError ? (
        <p className="text-sm text-red-700">Could not load daily updates. Please refresh.</p>
      ) : charts.length === 0 ? (
        <Empty title="No interns to show yet." />
      ) : (
        <div className={isIntern ? '' : 'grid gap-4 xl:grid-cols-2'}>
          {charts.map((c) => (
            <InternChart key={c.user.id} chart={c} title={isIntern ? 'Your last 30 days' : c.user.name.trim()} />
          ))}
        </div>
      )}
    </div>
  )
}
