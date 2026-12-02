import { baseApi } from '../../app/api';

const unwrap = (res) => res.data;

export const settingsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listSettings: build.query({
      query: () => ({ url: '/settings' }),
      transformResponse: unwrap,
      providesTags: [{ type: 'Setting', id: 'LIST' }],
    }),
    updateSetting: build.mutation({
      query: ({ key, value }) => ({ url: `/settings/${key}`, method: 'PUT', body: { value } }),
      transformResponse: unwrap,
      invalidatesTags: [
        { type: 'Setting', id: 'LIST' },
        { type: 'Audit', id: 'LIST' },
      ],
    }),
  }),
});

export const { useListSettingsQuery, useUpdateSettingMutation } = settingsApi;
