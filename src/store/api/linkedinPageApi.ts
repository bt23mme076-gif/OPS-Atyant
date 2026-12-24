import { baseApi } from './baseApi'
import type { InstagramGoals } from './instagramApi'

export type LinkedinPageOverview =
  | { connected: false }
  | {
      connected: true
      profile: { name: string; vanityName?: string; followers: number }
      // null when LinkedIn refused the statistics; newFollowers lags by two days
      last28Days: { impressions: number; clicks: number; interactions: number; newFollowers: number | null; pageViews: number | null } | null
      history: { day: string; impressions: number; clicks: number; interactions: number; newFollowers: number | null }[]
      goals: InstagramGoals
    }

export type LinkedinPagePost = {
  id: string
  caption: string
  format: string
  permalink: string
  timestamp: string
  insights: Record<'impressions' | 'reach' | 'clicks' | 'likes' | 'comments' | 'shares', number> | null
}

type Share = { label: string; value: number }[]
export type LinkedinPageAudience = { functions: Share; seniorities: Share; companySizes: Share }

export type LinkedinPageComment = {
  id: string
  text: string
  fromUs: boolean
  timestamp: string
  permalink: string
  post: string
  needsReply: boolean
}

export const linkedinPageApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getLinkedinPageOverview: builder.query<LinkedinPageOverview, void>({
      query: () => '/linkedin/page/overview',
      providesTags: ['LinkedinPage'],
    }),
    getLinkedinPagePosts: builder.query<LinkedinPagePost[], void>({ query: () => '/linkedin/page/posts' }),
    getLinkedinPageAudience: builder.query<LinkedinPageAudience, void>({ query: () => '/linkedin/page/audience' }),
    getLinkedinPageComments: builder.query<LinkedinPageComment[], void>({ query: () => '/linkedin/page/comments' }),
    setLinkedinPageGoals: builder.mutation<InstagramGoals, InstagramGoals>({
      query: (body) => ({ url: '/linkedin/page/goals', method: 'PATCH', body }),
      invalidatesTags: ['LinkedinPage'],
    }),
  }),
})

export const {
  useGetLinkedinPageOverviewQuery,
  useGetLinkedinPagePostsQuery,
  useGetLinkedinPageAudienceQuery,
  useGetLinkedinPageCommentsQuery,
  useSetLinkedinPageGoalsMutation,
} = linkedinPageApi
