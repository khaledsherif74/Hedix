import { baseApi } from '../../app/api';

const unwrap = (res) => res.data;
const listTag = { type: 'Partner', id: 'LIST' };

export const partnersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listPartners: build.query({
      query: (params) => ({ url: '/partners', params }),
      transformResponse: unwrap,
      providesTags: (r) =>
        r ? [...r.items.map(({ id }) => ({ type: 'Partner', id })), listTag] : [listTag],
    }),
    createPartner: build.mutation({
      query: (body) => ({ url: '/partners', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [listTag],
    }),
    updatePartner: build.mutation({
      query: ({ id, ...body }) => ({ url: `/partners/${id}`, method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Partner', id }, listTag],
    }),
  }),
});

export const { useListPartnersQuery, useCreatePartnerMutation, useUpdatePartnerMutation } =
  partnersApi;
