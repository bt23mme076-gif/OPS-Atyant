import { baseApi } from './baseApi'

// Atyant items the team works by hand, read from the Atyant database by the ops
// backend (src/ops-queues/): student mentor invites, Hire leads, session requests.
// Every change invalidates 'OpsQueue', so lists and sidebar counts refresh together.

export interface Person { name: string; email: string | null; phone: string | null }

export interface MentorInvite {
  id: string
  createdAt: string
  status: 'sent' | 'opened' | 'signed_up' | 'onboarded' | 'rewarded' | 'needs_review'
  openCount: number
  channel: 'website' | 'whatsapp' // WhatsApp invites are sent by the student, not the team
  college: string | null
  senior: { name: string; headline: string; linkedinUrl: string }
  student: Person // email/phone are null for interns
  question: string
  link: string
  message: string
  note: string
  mentor: { id: string; name: string | null; bookUrl: string } | null
  opsInvitedAt: string | null
  opsInvitedBy: string | null
  reviewReason: string | null
  reviewDecision: 'approved' | 'rejected' | null
  reviewedBy: string | null
  reviewedAt: string | null
}
export type InviteFilter = 'pending' | 'review' | 'accepted' | 'all'

export const HIRE_LEAD_STATUSES = ['new', 'contacted', 'agreement_signed', 'closed'] as const
export type HireLeadStatus = typeof HIRE_LEAD_STATUSES[number]
export interface HireLead {
  id: string
  createdAt: string
  company: string
  contactName: string
  phone: string
  email: string
  role: string
  stipend: string | null
  duration: string | null
  source: string | null
  status: HireLeadStatus
  statusUpdatedBy: string | null
  statusUpdatedAt: string | null
}

export interface SessionRequest {
  id: string
  createdAt: string
  reason: 'no_services' | 'no_availability'
  note: string
  status: 'pending' | 'fulfilled'
  mentorEmailedAt: string | null
  fulfilledAt: string | null
  student: Person
  mentor: Person & { id: string; bookUrl: string }
  opsFollowedUpAt: string | null
  opsFollowedUpBy: string | null
}

export interface QueueCounts { invites?: number; hireLeads?: number; sessionRequests?: number }

export const opsQueuesApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    getQueueCounts: b.query<QueueCounts, void>({
      query: () => '/atyant/queues/counts',
      providesTags: ['OpsQueue'],
    }),
    getMentorInvites: b.query<{ pending: number; review: number; accepted: number; invites: MentorInvite[] }, InviteFilter>({
      query: (filter) => ({ url: '/atyant/mentor-invites', params: { filter, limit: 200 } }),
      providesTags: ['OpsQueue'],
    }),
    markMentorInvited: b.mutation<unknown, string>({
      query: (id) => ({ url: `/atyant/mentor-invites/${id}/invited`, method: 'PATCH' }),
      invalidatesTags: ['OpsQueue'],
    }),
    reviewMentorInvite: b.mutation<unknown, { id: string; decision: 'approved' | 'rejected' }>({
      query: ({ id, decision }) => ({ url: `/atyant/mentor-invites/${id}/review`, method: 'PATCH', body: { decision } }),
      invalidatesTags: ['OpsQueue'],
    }),
    getHireLeads: b.query<{ counts: Record<HireLeadStatus, number>; leads: HireLead[] }, HireLeadStatus | 'all'>({
      query: (status) => ({ url: '/atyant/hire-leads', params: { status } }),
      providesTags: ['OpsQueue'],
    }),
    setHireLeadStatus: b.mutation<unknown, { id: string; status: HireLeadStatus }>({
      query: ({ id, status }) => ({ url: `/atyant/hire-leads/${id}/status`, method: 'PATCH', body: { status } }),
      invalidatesTags: ['OpsQueue'],
    }),
    getSessionRequests: b.query<{ unchased: number; requests: SessionRequest[] }, 'pending' | 'all'>({
      query: (filter) => ({ url: '/atyant/session-requests', params: { filter } }),
      providesTags: ['OpsQueue'],
    }),
    markSessionRequestFollowedUp: b.mutation<unknown, string>({
      query: (id) => ({ url: `/atyant/session-requests/${id}/followed-up`, method: 'PATCH' }),
      invalidatesTags: ['OpsQueue'],
    }),
  }),
  overrideExisting: false,
})

export const {
  useGetQueueCountsQuery,
  useGetMentorInvitesQuery, useMarkMentorInvitedMutation, useReviewMentorInviteMutation,
  useGetHireLeadsQuery, useSetHireLeadStatusMutation,
  useGetSessionRequestsQuery, useMarkSessionRequestFollowedUpMutation,
} = opsQueuesApi
