import { baseApi } from './baseApi'

// Targets a founder sets on the Instagram page; `by` is YYYY-MM-DD
export type InstagramGoals = { followers: number | null; by: string | null; postsPerWeek: number }

export type InstagramOverview =
  | { connected: false }
  | {
      connected: true
      profile: {
        username: string
        name?: string
        profile_picture_url?: string
        followers_count: number
        follows_count: number
        media_count: number
      }
      // null when Instagram has no insights for the account yet
      last28Days: Partial<Record<'reach' | 'views' | 'profile_views' | 'accounts_engaged' | 'total_interactions' | 'profile_links_taps', number>> | null
      history: { day: string; followers: number; reach: number | null; views: number | null }[]
      goals: InstagramGoals
    }

export type InstagramPost = {
  id: string
  caption?: string
  media_product_type: string
  thumbnail: string | null
  permalink: string
  timestamp: string
  like_count?: number
  comments_count?: number
  insights: Partial<Record<'reach' | 'views' | 'saved' | 'shares' | 'total_interactions' | 'ig_reels_avg_watch_time', number>> | null
}

type Share = { label: string; value: number }[] | null

// Each part is null when Instagram has nothing for it (demographics need 100+ followers).
export type InstagramAudience = {
  cities: Share
  ages: Share
  genders: Share
  reachByFollowType: Share
  viewsBySurface: Share
  follows: Share
}

export type InstagramComment = {
  id: string
  text: string
  username: string
  timestamp: string
  permalink: string
  post: string
  // someone else's comment that nobody from our account has answered
  needsReply: boolean
}

export type InstagramConversation = {
  id: string
  updatedTime: string
  with: string
  lastMessage: string
  lastFromUs: boolean
}

export const instagramApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getInstagramOverview: builder.query<InstagramOverview, void>({
      query: () => '/instagram/overview',
      providesTags: ['Instagram'],
    }),
    getInstagramPosts: builder.query<InstagramPost[], void>({
      query: () => '/instagram/posts',
      providesTags: ['Instagram'],
    }),
    getInstagramAudience: builder.query<InstagramAudience, void>({
      query: () => '/instagram/audience',
      providesTags: ['Instagram'],
    }),
    getInstagramComments: builder.query<InstagramComment[], void>({
      query: () => '/instagram/comments',
      providesTags: ['Instagram'],
    }),
    getInstagramMessages: builder.query<InstagramConversation[], void>({
      query: () => '/instagram/messages',
      providesTags: ['Instagram'],
    }),
    setInstagramGoals: builder.mutation<InstagramGoals, InstagramGoals>({
      query: (body) => ({ url: '/instagram/goals', method: 'PATCH', body }),
      invalidatesTags: ['Instagram'],
    }),
  }),
})

export const {
  useGetInstagramOverviewQuery,
  useGetInstagramPostsQuery,
  useGetInstagramAudienceQuery,
  useGetInstagramCommentsQuery,
  useGetInstagramMessagesQuery,
  useSetInstagramGoalsMutation,
} = instagramApi
