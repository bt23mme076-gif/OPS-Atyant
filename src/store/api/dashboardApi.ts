import { baseApi } from './baseApi'
import type { DashboardStats, Notification } from '@/types'

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    getDashboard: b.query<DashboardStats, void>({
      query: () => '/dashboard',
      providesTags: ['Dashboard'],
    }),
    getNotifications: b.query<Notification[], { isRead?: boolean; limit?: number } | void>({
      query: (params) => ({ url: '/notifications', params: params || {} }),
      providesTags: ['Notification'],
    }),
    markNotificationRead: b.mutation<void, string>({
      query: (id) => ({ url: `/notifications/${id}/read`, method: 'PATCH' }),
      invalidatesTags: ['Notification'],
    }),
    markAllNotificationsRead: b.mutation<void, void>({
      query: () => ({ url: '/notifications/read-all', method: 'PATCH' }),
      invalidatesTags: ['Notification'],
    }),
    getPushKey: b.query<{ key: string | null }, void>({
      query: () => '/notifications/push/key',
    }),
    subscribePush: b.mutation<void, { endpoint: string; p256dh: string; auth: string }>({
      query: (body) => ({ url: '/notifications/push', method: 'POST', body }),
    }),
    unsubscribePush: b.mutation<void, string>({
      query: (endpoint) => ({ url: '/notifications/push', method: 'DELETE', body: { endpoint } }),
    }),
  }),
  overrideExisting: false,
})

export const {
  useGetDashboardQuery, useGetNotificationsQuery,
  useMarkNotificationReadMutation, useMarkAllNotificationsReadMutation,
  useGetPushKeyQuery, useSubscribePushMutation, useUnsubscribePushMutation,
} = dashboardApi
