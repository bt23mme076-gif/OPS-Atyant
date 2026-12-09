'use client'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { RefreshCw, Copy, Linkedin, ExternalLink, UserPlus, Check, ShieldAlert, X } from 'lucide-react'
import {
  useGetMentorInvitesQuery, useMarkMentorInvitedMutation, useReviewMentorInviteMutation,
  type MentorInvite, type InviteFilter,
} from '@/store/api/opsQueuesApi'
import { Button, Badge, Avatar, Spinner, Empty } from '@/components/ui'
import { ContactLinks } from '@/components/ops/ContactLinks'
import { useCurrentUser } from '@/store/hooks'
import { formatDateTime, cn } from '@/lib/utils'

const STATUS: Record<MentorInvite['status'], { label: string; bg: string; fg: string }> = {
  sent:         { label: 'Not opened',   bg: '#F3F4F6', fg: '#6B7280' },
  opened:       { label: 'Link opened',  bg: '#EFF6FF', fg: '#1D4ED8' },
  signed_up:    { label: 'Signed up',    bg: '#F0FDF4', fg: '#15803D' },
  onboarded:    { label: 'Mentor live',  bg: '#F0FDF4', fg: '#15803D' },
  rewarded:     { label: 'Mentor live',  bg: '#F0FDF4', fg: '#15803D' },
  needs_review: { label: 'Needs review', bg: '#FEF2F2', fg: '#B91C1C' },
}

const REVIEW_REASONS: Record<string, string> = {
  linkedin_mismatch: "The LinkedIn on their Atyant profile doesn't match the senior the student invited.",
  same_ip_as_inviter: 'The invite was claimed from the same internet connection as the student who sent it.',
}

async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(`${what} copied`)
  } catch {
    toast.error('Failed to copy')
  }
}

function ReviewBox({ inv }: { inv: MentorInvite }) {
  const [review, { isLoading }] = useReviewMentorInviteMutation()
  const decide = async (decision: 'approved' | 'rejected') => {
    try {
      await review({ id: inv.id, decision }).unwrap()
      toast.success(decision === 'approved' ? `${inv.senior.name} approved` : `${inv.senior.name} rejected`)
    } catch {
      toast.error('Could not save the decision')
    }
  }
  return (
    <div className="rounded-md border border-red-200 bg-red-50 p-2.5 text-xs">
      <p className="flex items-center gap-1.5 font-medium text-red-800"><ShieldAlert size={13} /> Possible fake signup</p>
      <p className="text-red-700 mt-0.5">{REVIEW_REASONS[inv.reviewReason || ''] || inv.reviewReason}</p>
      <p className="text-gray-600 mt-1">Approve to count this mentor for the student&apos;s reward. Reject and it never pays out.</p>
      <div className="flex gap-2 mt-2">
        <Button variant="primary" size="sm" onClick={() => decide('approved')} disabled={isLoading}><Check size={12} /> Approve</Button>
        <Button variant="danger" size="sm" onClick={() => decide('rejected')} disabled={isLoading}><X size={12} /> Reject</Button>
      </div>
    </div>
  )
}

function InviteCard({ inv, isAdmin }: { inv: MentorInvite; isAdmin: boolean }) {
  const [markInvited, { isLoading }] = useMarkMentorInvitedMutation()
  const st = STATUS[inv.status] || STATUS.sent

  const mark = async () => {
    try {
      await markInvited(inv.id).unwrap()
      toast.success(`Marked ${inv.senior.name} as invited`)
    } catch {
      toast.error('Could not mark as invited')
    }
  }

  return (
    <div className="card p-4">
      <div className="flex items-start gap-3">
        <Avatar name={inv.senior.name} size={36} bg="#0A66C2" />
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-sm text-gray-900">{inv.senior.name}</span>
            <Badge bgColor={st.bg} textColor={st.fg}>{st.label}</Badge>
            {inv.opsInvitedAt && <Badge bgColor="#FFF7ED" textColor="#C2410C">Team messaged</Badge>}
            {inv.channel === 'whatsapp' && <Badge bgColor="#F0FDF4" textColor="#15803D">WhatsApp · student sends it</Badge>}
            {inv.reviewDecision && (
              <Badge bgColor="#F3F4F6" textColor="#374151">
                {inv.reviewDecision === 'approved' ? 'Approved' : 'Rejected'} by {inv.reviewedBy}
              </Badge>
            )}
          </div>
          {inv.senior.headline && <p className="text-xs text-gray-500 mt-0.5">{inv.senior.headline}</p>}
          <div className="flex flex-wrap items-center gap-3 text-xs mt-1.5">
            <a href={inv.senior.linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#0A66C2] hover:underline">
              <Linkedin size={12} /> LinkedIn profile
            </a>
            {inv.mentor && (
              <a href={inv.mentor.bookUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-green-700 hover:underline">
                <ExternalLink size={12} /> Atyant profile{inv.mentor.name ? ` (${inv.mentor.name})` : ''}
              </a>
            )}
          </div>
        </div>
        <span className="text-[11px] text-gray-400 whitespace-nowrap">{formatDateTime(inv.createdAt)}</span>
      </div>

      <div className="mt-3 ml-12 space-y-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-600">
          <span>Asked by <span className="font-medium text-gray-800">{inv.student.name}</span></span>
          {inv.college && <span className="text-gray-500">· {inv.college}</span>}
          <ContactLinks email={inv.student.email} phone={inv.student.phone} />
        </div>
        {inv.question && <p className="text-xs text-gray-700 bg-gray-50 rounded-md p-2">“{inv.question}”</p>}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-gray-500">Invite link:</span>
          <a href={inv.link} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline truncate">{inv.link}</a>
          {inv.openCount > 0 && <span className="text-gray-400">· opened {inv.openCount}×</span>}
        </div>

        {isAdmin && inv.status === 'needs_review' && !inv.reviewDecision && <ReviewBox inv={inv} />}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button size="sm" onClick={() => copy(inv.message, 'Message')}><Copy size={12} /> Copy message</Button>
          <Button size="sm" onClick={() => copy(inv.note, 'Connection note')}><Copy size={12} /> Copy note</Button>
          <Button size="sm" onClick={() => copy(inv.link, 'Link')}><Copy size={12} /> Copy link</Button>
          {inv.opsInvitedAt ? (
            <span className="inline-flex items-center gap-1 text-xs text-gray-500">
              <Check size={12} className="text-green-600" /> Invited by {inv.opsInvitedBy} · {formatDateTime(inv.opsInvitedAt)}
            </span>
          ) : !inv.mentor && inv.channel === 'website' && (
            <Button variant="primary" size="sm" onClick={mark} disabled={isLoading}><UserPlus size={12} /> Mark as invited</Button>
          )}
        </div>
      </div>
    </div>
  )
}

export default function MentorInvitesPage() {
  const user = useCurrentUser()
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'MANAGER'
  const [filter, setFilter] = useState<InviteFilter>('pending')
  const { data, isLoading, isError, isFetching, refetch } = useGetMentorInvitesQuery(filter)
  const tabs: { key: InviteFilter; label: string; count?: number }[] = [
    { key: 'pending', label: 'To invite', count: data?.pending },
    ...(isAdmin ? [{ key: 'review' as const, label: 'Needs review', count: data?.review }] : []),
    { key: 'accepted', label: 'Accepted', count: data?.accepted },
    { key: 'all', label: 'All' },
  ]

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-5 gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Mentor Invites</h1>
          <p className="text-sm text-gray-500 mt-0.5">Seniors students asked for. Message them on LinkedIn, then mark them invited.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-gray-200 overflow-hidden">
            {tabs.map(t => (
              <button key={t.key} onClick={() => setFilter(t.key)}
                className={cn('px-3 py-1.5 text-xs', filter === t.key ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50')}>
                {t.label}{t.count ? ` (${t.count})` : ''}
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
        <Empty title="Couldn't load invites" description="Check that the ops backend can reach the Atyant database." />
      ) : !data || data.invites.length === 0 ? (
        <Empty icon={<UserPlus size={32} />}
          title={filter === 'pending' ? 'Nothing to invite' : filter === 'review' ? 'Nothing to review' : filter === 'accepted' ? 'No accepted invites yet' : 'No invites yet'}
          description="Invites appear when a student taps Ask on a senior in the Atyant app." />
      ) : (
        <div className="space-y-3">
          {data.invites.map(inv => <InviteCard key={inv.id} inv={inv} isAdmin={isAdmin} />)}
        </div>
      )}
    </div>
  )
}
