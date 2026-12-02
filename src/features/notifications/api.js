import { baseApi } from '../../app/api';

const unwrap = (res) => res.data;

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listTemplates: build.query({
      query: () => ({ url: '/notification-templates' }),
      transformResponse: unwrap,
      providesTags: [{ type: 'Template', id: 'LIST' }],
    }),
    previewTemplate: build.mutation({
      query: ({ key, locale, fields }) => ({
        url: `/notification-templates/${key}/${locale}/preview`,
        method: 'POST',
        body: { fields },
      }),
      transformResponse: unwrap,
    }),
    saveTemplate: build.mutation({
      query: ({ key, locale, fields }) => ({
        url: `/notification-templates/${key}/${locale}`,
        method: 'PUT',
        body: { fields },
      }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'Template', id: 'LIST' }],
    }),
  }),
});

export const { useListTemplatesQuery, usePreviewTemplateMutation, useSaveTemplateMutation } =
  notificationsApi;
