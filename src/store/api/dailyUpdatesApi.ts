import { baseApi } from './baseApi'

export type DailyPoint = {
  day: string            // YYYY-MM-DD (IST)
  hours: number | null   // null = no update logged that day
  summary: string | null
  tasksDone: number
}

export type DailyChart = {
  user: { id: string; name: string; squad: string | null }
  series: DailyPoint[]
}

export const dailyUpdatesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Interns get their own chart; managers and admins get one per intern.
    getDailyCharts: builder.query<DailyChart[], void>({
      query: () => '/daily-updates/chart',
      providesTags: ['DailyUpdate'],
    }),

    submitDailyUpdate: builder.mutation<unknown, { summary: string; hours: number }>({
      query: (body) => ({ url: '/daily-updates', method: 'POST', body }),
      invalidatesTags: ['DailyUpdate'],
    }),
  }),
})

export const { useGetDailyChartsQuery, useSubmitDailyUpdateMutation } = dailyUpdatesApi
