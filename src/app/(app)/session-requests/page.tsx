'use client'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { RefreshCw, Hourglass, ExternalLink, Check } from 'lucide-react'
import {
  useGetSessionRequestsQuery, useMarkSessionRequestFollowedUpMutation, type SessionRequest,
} from '@/store/api/opsQueuesApi'
import { Button, Badge, Avatar, Spinner, Empty } from '@/components/ui'
import { ContactLinks } from '@/components/ops/ContactLinks'
import { formatDateTime, cn } from '@/lib/utils'

const REASON: Record<SessionRequest['reason'], string> = {
  no_services: 'has no session types set up',
  no_availability: 'has no free slots',
}

const daysSince = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)

function RequestCard({ r }: { r: SessionRequest }) {
  const [markFollowedUp, { isLoading }] = useMarkSessionRequestFollowedUpMutation()
  const days = daysSince(r.createdAt)

  const mark = async () => {
    try {
      await markFollowedUp(r.id).unwrap()
      toast.success(`Marked ${r.mentor.name} as followed up`)
    } catch {
      toast.error('Could not save the follow-up')
    }
  }

  return (
    <div className="card p-4">
      <div className="flex items-start gap-3">
        <Avatar name={r.mentor.name} size={36} />
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-sm text-gray-900">{r.mentor.name}</span>
            <span className="text-xs text-gray-500">{REASON[r.reason] || r.reason}</span>
            {r.status === 'fulfilled'
              ? <Badge bgColor="#F0FDF4" textColor="#15803D">Bookable now</Badge>
              : <Badge bgColor={days >= 3 ? '#FEF2F2' : '#FFF7ED'} textColor={days >= 3 ? '#B91C1C' : '#C2410C'}>
                  Waiting {days === 0 ? 'since today' : `${days} day${days === 1 ? '' : 's'}`}
                </Badge>}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5">
            <ContactLinks email={r.mentor.email} phone={r.mentor.phone} />
            <a href={r.mentor.bookUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline">
              <ExternalLink size={11} /> Atyant profile
            </a>
          </div>
          <p className="text-[11px] text-gray-400 mt-1">
            {r.mentorEmailedAt ? `Atyant emailed them ${formatDateTime(r.mentorEmailedAt)}` : 'Atyant has not emailed them'}
          </p>
        </div>
        <span className="text-[11px] text-gray-400 whitespace-nowrap">{formatDateTime(r.createdAt)}</span>
      </div>

      <div className="mt-3 ml-12 space-y-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-600">
          <span>Wanted by <span className="font-medium text-gray-800">{r.student.name}</span></span>
          <ContactLinks email={r.student.email} phone={r.student.phone} />
        </div>
        {r.note && <p className="text-xs text-gray-700 bg-gray-50 rounded-md p-2">“{r.note}”</p>}
        {r.status === 'pending' && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button variant="primary" size="sm" onClick={mark} disabled={isLoading}><Check size={12} /> Mark followed up</Button>
            {r.opsFollowedUpAt && (
              <span className="text-xs text-gray-500">Last chased by {r.opsFollowedUpBy} · {formatDateTime(r.opsFollowedUpAt)}</span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function SessionRequestsPage() {
  const [filter, setFilter] = useState<'pending' | 'all'>('pending')
  const { data, isLoading, isError, isFetching, refetch } = useGetSessionRequestsQuery(filter)

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-5 gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Session Requests</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Students waiting for a mentor to open sessions. Nudge the mentor, then mark it.
            {data ? <> · <strong className="text-gray-700">{data.unchased}</strong> not chased yet</> : null}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-gray-200 overflow-hidden">
            {(['pending', 'all'] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={cn('px-3 py-1.5 text-xs', filter === f ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50')}>
                {f === 'pending' ? 'Waiting (oldest first)' : 'All'}
              </button>
            ))}
          </div>
          <Button size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} /> Refresh
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner size={24} /></div>
      ) : isError ? (
        <Empty title="Couldn't load requests" description="Check that the ops backend can reach the Atyant database." />
      ) : !data || data.requests.length === 0 ? (
        <Empty icon={<Hourglass size={32} />} title={filter === 'pending' ? 'Nobody is waiting' : 'No requests yet'}
          description="Requests appear when a student asks a mentor who has no sessions or free slots." />
      ) : (
        <div className="space-y-3">
          {data.requests.map(r => <RequestCard key={r.id} r={r} />)}
        </div>
      )}
    </div>
  )
}
