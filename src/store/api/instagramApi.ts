import { baseApi } from './baseApi'

export type InstagramOverview =
  | { connected: false }
  | {
      connected: true
      profile: {
        username: string
        name?: string
        followers_count: number
        follows_count: number
        media_count: number
      }
      // null when Instagram has no insights for the account yet
      last28Days: Partial<Record<'reach' | 'views' | 'profile_views' | 'accounts_engaged' | 'total_interactions', number>> | null
      history: { day: string; followers: number; reach: number | null; views: number | null }[]
    }

export type InstagramPost = {
  id: string
  caption?: string
  media_product_type: string
  permalink: string
  timestamp: string
  like_count?: number
  comments_count?: number
  insights: Partial<Record<'reach' | 'views' | 'saved' | 'shares' | 'total_interactions', number>> | null
}

export type InstagramComment = {
  id: string
  text: string
  username: string
  timestamp: string
  permalink: string
  post: string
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
    getInstagramComments: builder.query<InstagramComment[], void>({
      query: () => '/instagram/comments',
      providesTags: ['Instagram'],
    }),
    getInstagramMessages: builder.query<InstagramConversation[], void>({
      query: () => '/instagram/messages',
      providesTags: ['Instagram'],
    }),
  }),
})

export const {
  useGetInstagramOverviewQuery,
  useGetInstagramPostsQuery,
  useGetInstagramCommentsQuery,
  useGetInstagramMessagesQuery,
} = instagramApi
