import { baseApi } from '../../app/api';

export const auditApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listAuditLogs: build.query({
      query: (params) => ({ url: '/audit-logs', params }),
      transformResponse: (res) => res.data,
      providesTags: [{ type: 'Audit', id: 'LIST' }],
    }),
  }),
});

export const { useListAuditLogsQuery } = auditApi;
