import { baseApi } from './baseApi'

export type PartnerType = 'college' | 'startup'

export interface Partner {
  id: string
  type: PartnerType
  name: string
  city: string | null
  website: string | null
  contactName: string | null
  contactRole: string | null
  contactEmail: string | null
  contactPhone: string | null
  // Startups: roles they are hiring for right now
  openings: string | null
  stage: string
  ownerId: string
  ownerName: string
  // YYYY-MM-DD
  nextFollowUp: string | null
  updatedAt: string
  notes?: { id: string; text: string; createdAt: string; authorName: string }[]
}

export type PartnerInput = Partial<Omit<Partner, 'id' | 'ownerName' | 'updatedAt' | 'notes'>>

export const partnersApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    getPartners: b.query<Partner[], void>({
      query: () => '/partners',
      providesTags: ['Partner'],
    }),
    getPartner: b.query<Partner, string>({
      query: (id) => `/partners/${id}`,
      providesTags: ['Partner'],
    }),
    createPartner: b.mutation<Partner, PartnerInput>({
      query: (body) => ({ url: '/partners', method: 'POST', body }),
      invalidatesTags: ['Partner'],
    }),
    updatePartner: b.mutation<Partner, { id: string; data: PartnerInput }>({
      query: ({ id, data }) => ({ url: `/partners/${id}`, method: 'PATCH', body: data }),
      // A task shows its partner's name
      invalidatesTags: ['Partner', 'Task'],
    }),
    addPartnerNote: b.mutation<Partner, { id: string; text: string }>({
      query: ({ id, text }) => ({ url: `/partners/${id}/notes`, method: 'POST', body: { text } }),
      invalidatesTags: ['Partner'],
    }),
  }),
  overrideExisting: false,
})

export const {
  useGetPartnersQuery,
  useGetPartnerQuery,
  useCreatePartnerMutation,
  useUpdatePartnerMutation,
  useAddPartnerNoteMutation,
} = partnersApi
