'use client'
import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import {
  useGetPartnersQuery, useGetPartnerQuery, useCreatePartnerMutation, useUpdatePartnerMutation, useAddPartnerNoteMutation,
  type Partner, type PartnerType,
} from '@/store/api/partnersApi'
import { useGetUsersQuery } from '@/store/api/usersApi'
import { useCurrentUser } from '@/store/hooks'
import { Button, Modal, Spinner, Empty } from '@/components/ui'
import { cn, extractErrorMessage, formatDate, formatRelative } from '@/lib/utils'

const TYPES: { key: PartnerType; label: string; one: string }[] = [
  { key: 'college', label: 'Colleges', one: 'college' },
  { key: 'startup', label: 'Startups', one: 'startup' },
]
const STAGES = [
  { key: 'research', label: 'Research', tone: 'bg-gray-100 text-gray-700' },
  { key: 'contacted', label: 'Contacted', tone: 'bg-primary-50 text-primary-700' },
  { key: 'replied', label: 'Replied', tone: 'bg-primary-50 text-primary-700' },
  { key: 'meeting', label: 'Meeting', tone: 'bg-primary-100 text-primary-700' },
  { key: 'proposal', label: 'Proposal', tone: 'bg-primary-100 text-primary-700' },
  { key: 'won', label: 'Won', tone: 'bg-green-100 text-green-800' },
  { key: 'lost', label: 'Lost', tone: 'bg-gray-100 text-gray-500' },
]
const STAGE = Object.fromEntries(STAGES.map((s) => [s.key, s]))
// Mirrors the backend rule: a record being worked needs a next follow-up date.
const NEEDS_DATE = ['contacted', 'replied', 'meeting', 'proposal']
const CLOSED = ['won', 'lost']

// Today in India, as YYYY-MM-DD, to match the dates the backend stores.
const today = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10)

function followUp(p: Pick<Partner, 'nextFollowUp' | 'stage'>) {
  if (!p.nextFollowUp || CLOSED.includes(p.stage)) return { text: '—', tone: 'text-gray-400' }
  const day = formatDate(p.nextFollowUp + 'T00:00:00', 'd MMM')
  if (p.nextFollowUp < today()) return { text: `Overdue · ${day}`, tone: 'font-semibold text-red-700' }
  if (p.nextFollowUp === today()) return { text: 'Today', tone: 'font-semibold text-gray-900' }
  return { text: day, tone: 'text-gray-600' }
}

const FIELDS: [keyof Partner, string, string?][] = [
  ['name', 'Name *'],
  ['city', 'City'],
  ['website', 'Website', 'https://'],
  ['contactName', 'Contact person'],
  ['contactRole', 'Their role', 'TPO, founder, HR…'],
  ['contactEmail', 'Contact email'],
  ['contactPhone', 'Contact phone'],
]

function PartnerModal({ type, partner, onClose }: { type: PartnerType; partner?: Partner; onClose: () => void }) {
  const user = useCurrentUser()
  const manages = user?.role === 'SUPER_ADMIN' || user?.role === 'MANAGER'
  const canEdit = !partner || manages || partner.ownerId === user?.id
  const { data: users = [] } = useGetUsersQuery(undefined, { skip: !manages })
  const { data: detail } = useGetPartnerQuery(partner?.id ?? '', { skip: !partner })
  const [create, creating] = useCreatePartnerMutation()
  const [update, updating] = useUpdatePartnerMutation()
  const [addNote, noting] = useAddPartnerNoteMutation()
  const [form, setForm] = useState<Record<string, string>>(() => ({
    ...Object.fromEntries(FIELDS.map(([k]) => [k, (partner?.[k] as string) ?? ''])),
    ...(type === 'startup' && { openings: partner?.openings ?? '' }),
    stage: partner?.stage ?? 'research',
    ownerId: partner?.ownerId ?? user?.id ?? '',
    nextFollowUp: partner?.nextFollowUp ?? '',
  }))
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const missingDate = NEEDS_DATE.includes(form.stage) && !form.nextFollowUp
  const one = TYPES.find((t) => t.key === type)!.one

  async function save() {
    setError('')
    if (!form.name.trim()) return setError('Name is required')
    if (missingDate) return setError('Set a next follow-up date for this stage')
    // Empty boxes clear the saved value
    const data: any = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim() === '' ? null : v.trim()]))
    if (!manages) delete data.ownerId
    // People type "abc.edu"; the backend only accepts full web addresses
    if (data.website && !/^https?:\/\//i.test(data.website)) data.website = `https://${data.website}`
    try {
      if (partner) await update({ id: partner.id, data }).unwrap()
      else await create({ ...data, type }).unwrap()
      onClose()
    } catch (err) {
      setError(extractErrorMessage(err))
    }
  }

  async function saveNote() {
    if (!partner || !note.trim()) return
    setError('')
    try {
      await addNote({ id: partner.id, text: note }).unwrap()
      setNote('')
    } catch (err) {
      setError(extractErrorMessage(err))
    }
  }

  return (
    <Modal open onClose={onClose} title={partner ? partner.name : `Add ${one}`} size="lg">
      <div className="space-y-4">
        {!canEdit && (
          <p className="rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-700">
            {partner?.ownerName} owns this {one}. Ask a manager if it should move to you.
          </p>
        )}
        <fieldset disabled={!canEdit} className="grid gap-3 sm:grid-cols-2">
          {FIELDS.map(([k, label, hint]) => (
            <div key={k} className={k === 'name' ? 'sm:col-span-2' : undefined}>
              <label className="label mb-1 block" htmlFor={`p-${k}`}>{label}</label>
              <input id={`p-${k}`} className="input" value={form[k]} onChange={set(k)} placeholder={hint} />
            </div>
          ))}
          {type === 'startup' && (
            <div className="sm:col-span-2">
              <label className="label mb-1 block" htmlFor="p-openings">Current openings</label>
              <textarea id="p-openings" className="input resize-none" rows={3} maxLength={2000} value={form.openings} onChange={set('openings')}
                placeholder={'One role per line, e.g.\n2 React interns, remote, ₹10,000 a month'} />
              <p className="mt-1 text-xs text-gray-500">Leave empty if they are not hiring.</p>
            </div>
          )}
          <div>
            <label className="label mb-1 block" htmlFor="p-stage">Stage</label>
            <select id="p-stage" className="input" value={form.stage} onChange={set('stage')}>
              {STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label mb-1 block" htmlFor="p-next">Next follow-up{NEEDS_DATE.includes(form.stage) ? ' *' : ''}</label>
            <input id="p-next" type="date" className={cn('input', missingDate && 'border-red-400')} value={form.nextFollowUp} onChange={set('nextFollowUp')} />
          </div>
          {manages && (
            <div className="sm:col-span-2">
              <label className="label mb-1 block" htmlFor="p-owner">Owner</label>
              <select id="p-owner" className="input" value={form.ownerId} onChange={set('ownerId')}>
                {users.filter((u: any) => u.status !== 'INACTIVE' && u.status !== 'ALUMNI' || u.id === form.ownerId)
                  .map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
          )}
        </fieldset>

        {error && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        {canEdit && (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button variant="primary" loading={creating.isLoading || updating.isLoading} onClick={save}>
              {partner ? 'Save' : `Add ${one}`}
            </Button>
          </div>
        )}

        {partner && (
          <div className="border-t border-gray-100 pt-4">
            <h3 className="mb-2 text-sm font-semibold text-gray-900">History</h3>
            {canEdit && (
              <div className="mb-3 flex gap-2">
                <input className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000}
                  onKeyDown={(e) => e.key === 'Enter' && saveNote()}
                  aria-label="Add a note" placeholder="What happened? e.g. Called the TPO, asked to mail the deck" />
                <Button variant="secondary" loading={noting.isLoading} onClick={saveNote}>Add note</Button>
              </div>
            )}
            {!detail ? <Spinner size={16} /> : detail.notes?.length ? (
              <ul className="max-h-56 space-y-2 overflow-y-auto">
                {detail.notes.map((n) => (
                  <li key={n.id} className="text-sm">
                    <p className="whitespace-pre-wrap break-words text-gray-800">{n.text}</p>
                    <p className="text-xs text-gray-500">{n.authorName} · {formatRelative(n.createdAt + 'Z')}</p>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-gray-500">Nothing logged yet.</p>}
          </div>
        )}
      </div>
    </Modal>
  )
}

export default function PartnersPage() {
  const user = useCurrentUser()
  const { data: partners = [], isLoading, error } = useGetPartnersQuery()
  const [type, setType] = useState<PartnerType>('college')
  const [stage, setStage] = useState('all')
  const [mine, setMine] = useState(false)
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState<Partner | 'new' | null>(null)

  const ofType = partners.filter((p) => p.type === type && (!mine || p.ownerId === user?.id))
  const shown = ofType.filter((p) => {
    if (stage !== 'all' && p.stage !== stage) return false
    const q = search.trim().toLowerCase()
    return !q || [p.name, p.city, p.contactName, p.ownerName, p.openings].some((v) => v?.toLowerCase().includes(q))
  })
  const due = ofType.filter((p) => p.nextFollowUp && p.nextFollowUp <= today() && !CLOSED.includes(p.stage)).length
  const label = TYPES.find((t) => t.key === type)!

  return (
    <div>
      <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Partners</h1>
          <p className="mt-0.5 text-sm text-gray-500">Colleges and startups we are trying to sign. One owner each.</p>
        </div>
        <Button variant="primary" onClick={() => setOpen('new')}><Plus size={13} /> Add {label.one}</Button>
      </div>

      <div role="tablist" aria-label="Partner type" className="mb-4 flex gap-1 border-b border-gray-200">
        {TYPES.map((t) => (
          <button key={t.key} role="tab" aria-selected={type === t.key} onClick={() => { setType(t.key); setStage('all') }}
            className={cn('border-b-2 px-4 py-2.5 text-sm font-medium', type === t.key ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-900')}>
            {t.label} <span className="text-gray-400">{partners.filter((p) => p.type === t.key).length}</span>
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input w-52 text-xs" style={{ paddingLeft: 30 }} aria-label="Search" placeholder={`Search ${label.label.toLowerCase()}…`} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <button aria-pressed={mine} onClick={() => setMine(!mine)}
          className={cn('rounded-md px-3 py-1.5 text-xs font-medium', mine ? 'bg-gray-900 text-white' : 'border border-gray-200 bg-white text-gray-600')}>
          Mine only
        </button>
        {[{ key: 'all', label: 'All' }, ...STAGES].map((s) => {
          const n = s.key === 'all' ? ofType.length : ofType.filter((p) => p.stage === s.key).length
          return (
            <button key={s.key} aria-pressed={stage === s.key} onClick={() => setStage(s.key)}
              className={cn('rounded-md px-3 py-1.5 text-xs font-medium', stage === s.key ? 'bg-primary-600 text-white' : 'border border-gray-200 bg-white text-gray-600')}>
              {s.label} {n}
            </button>
          )
        })}
        {due > 0 && <span className="ml-auto text-xs font-semibold text-red-700">{due} follow-up{due === 1 ? '' : 's'} due</span>}
      </div>

      {isLoading ? <div className="flex justify-center py-16"><Spinner /></div>
        : error ? <Empty title="Could not load partners" description={extractErrorMessage(error)} />
        : shown.length === 0 ? <Empty title={`No ${label.label.toLowerCase()} here yet`} description={`Add a ${label.one} to start tracking it`} />
        : (
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  {['Name', 'Contact', ...(type === 'startup' ? ['Openings'] : []), 'Stage', 'Owner', 'Next follow-up'].map((h) => (
                    <th key={h} className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => {
                  const f = followUp(p)
                  return (
                    <tr key={p.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50">
                      <td className="max-w-[16rem] px-4 py-3">
                        <button onClick={() => setOpen(p)} className="block max-w-full truncate text-left font-medium text-gray-900 hover:text-primary-700 hover:underline">{p.name}</button>
                        {p.city && <p className="truncate text-xs text-gray-500">{p.city}</p>}
                      </td>
                      <td className="max-w-[14rem] px-4 py-3 text-xs text-gray-600">
                        <p className="truncate">{p.contactName ?? '—'}</p>
                        {p.contactRole && <p className="truncate text-gray-400">{p.contactRole}</p>}
                      </td>
                      {type === 'startup' && (
                        <td className="max-w-[16rem] px-4 py-3 text-xs text-gray-600">
                          <p className="line-clamp-2 whitespace-pre-line break-words" title={p.openings ?? undefined}>{p.openings ?? '—'}</p>
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <span className={cn('whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium', STAGE[p.stage]?.tone)}>{STAGE[p.stage]?.label ?? p.stage}</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-600">{p.ownerName}</td>
                      <td className={cn('whitespace-nowrap px-4 py-3 text-xs', f.tone)}>{f.text}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

      {open && <PartnerModal key={open === 'new' ? 'new' : open.id} type={type} partner={open === 'new' ? undefined : open} onClose={() => setOpen(null)} />}
    </div>
  )
}
