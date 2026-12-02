import { baseApi } from '../../app/api';

const unwrap = (res) => res.data;

export const reportsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAlerts: build.query({
      query: () => ({ url: '/operations/alerts' }),
      transformResponse: unwrap,
    }),
    getSalesReport: build.query({
      query: (params) => ({ url: '/reports/sales', params }),
      transformResponse: unwrap,
    }),
    exportCsv: build.mutation({
      query: ({ path, params }) => ({
        url: path,
        params,
        cache: 'no-store',
        responseHandler: (res) => (res.ok ? res.text() : res.json()),
      }),
    }),
  }),
});

export const { useGetAlertsQuery, useGetSalesReportQuery, useExportCsvMutation } = reportsApi;
