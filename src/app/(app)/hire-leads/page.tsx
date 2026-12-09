'use client'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { RefreshCw, Briefcase } from 'lucide-react'
import {
  useGetHireLeadsQuery, useSetHireLeadStatusMutation, HIRE_LEAD_STATUSES,
  type HireLead, type HireLeadStatus,
} from '@/store/api/opsQueuesApi'
import { Button, Badge, Spinner, Empty } from '@/components/ui'
import { ContactLinks } from '@/components/ops/ContactLinks'
import { formatDateTime, cn } from '@/lib/utils'

const LABEL: Record<HireLeadStatus, { label: string; bg: string; fg: string }> = {
  new:              { label: 'New',              bg: '#EFF6FF', fg: '#1D4ED8' },
  contacted:        { label: 'Contacted',        bg: '#FFF7ED', fg: '#C2410C' },
  agreement_signed: { label: 'Agreement signed', bg: '#F0FDF4', fg: '#15803D' },
  closed:           { label: 'Closed',           bg: '#F3F4F6', fg: '#6B7280' },
}

function LeadCard({ lead }: { lead: HireLead }) {
  const [setStatus, { isLoading }] = useSetHireLeadStatusMutation()
  const st = LABEL[lead.status] || LABEL.new

  const change = async (status: HireLeadStatus) => {
    try {
      await setStatus({ id: lead.id, status }).unwrap()
      toast.success(`${lead.company}: ${LABEL[status].label}`)
    } catch {
      toast.error('Could not update the lead')
    }
  }

  return (
    <div className="card p-4">
      <div className="flex flex-col sm:flex-row sm:items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-sm text-gray-900">{lead.company}</span>
            <Badge bgColor={st.bg} textColor={st.fg}>{st.label}</Badge>
            {lead.source && <span className="text-[11px] text-gray-400">via {lead.source}</span>}
          </div>
          <p className="text-xs text-gray-700 mt-1">
            Needs <strong>{lead.role}</strong>
            {lead.stipend && <> · stipend {lead.stipend}</>}
            {lead.duration && <> · {lead.duration}</>}
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-600 mt-1.5">
            <span className="font-medium text-gray-800">{lead.contactName}</span>
            <ContactLinks email={lead.email} phone={lead.phone} />
          </div>
          {lead.statusUpdatedBy && (
            <p className="text-[11px] text-gray-400 mt-1.5">Last updated by {lead.statusUpdatedBy} · {formatDateTime(lead.statusUpdatedAt!)}</p>
          )}
        </div>
        <div className="flex flex-col items-start sm:items-end gap-2">
          <span className="text-[11px] text-gray-400 whitespace-nowrap">{formatDateTime(lead.createdAt)}</span>
          <select className="input text-xs py-1" value={lead.status} disabled={isLoading}
            onChange={e => change(e.target.value as HireLeadStatus)} aria-label={`Status of ${lead.company}`}>
            {HIRE_LEAD_STATUSES.map(s => <option key={s} value={s}>{LABEL[s].label}</option>)}
          </select>
        </div>
      </div>
    </div>
  )
}

export default function HireLeadsPage() {
  const [status, setStatus] = useState<HireLeadStatus | 'all'>('new')
  const { data, isLoading, isError, isFetching, refetch } = useGetHireLeadsQuery(status)

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-5 gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Hire Leads</h1>
          <p className="text-sm text-gray-500 mt-0.5">Companies that asked for interns on the Atyant Hire form. Call them, then move them along.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex flex-wrap rounded-lg border border-gray-200 overflow-hidden">
            {[...HIRE_LEAD_STATUSES, 'all' as const].map(s => (
              <button key={s} onClick={() => setStatus(s)}
                className={cn('px-3 py-1.5 text-xs', status === s ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50')}>
                {s === 'all' ? 'All' : LABEL[s].label}{s !== 'all' && data?.counts[s] ? ` (${data.counts[s]})` : ''}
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
        <Empty title="Couldn't load leads" description="Check that the ops backend can reach the Atyant database." />
      ) : !data || data.leads.length === 0 ? (
        <Empty icon={<Briefcase size={32} />} title="No leads here" description="Leads appear when a company fills the Atyant Hire requirement form." />
      ) : (
        <div className="space-y-3">
          {data.leads.map(l => <LeadCard key={l.id} lead={l} />)}
        </div>
      )}
    </div>
  )
}
