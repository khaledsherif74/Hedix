import { baseApi } from '../../app/api';

export const adminApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getOverview: build.query({
      query: () => ({ url: '/overview' }),
      transformResponse: (res) => res.data,
    }),
  }),
});

export const { useGetOverviewQuery } = adminApi;
