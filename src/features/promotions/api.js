import { baseApi } from '../../app/api';

const unwrap = (res) => res.data;

export const promotionsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listPromotions: build.query({
      query: (params) => ({ url: '/promotions', params }),
      transformResponse: unwrap,
      providesTags: [{ type: 'Promotion', id: 'LIST' }],
    }),
    createPromotion: build.mutation({
      query: (body) => ({ url: '/promotions', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'Promotion', id: 'LIST' }],
    }),
    updatePromotion: build.mutation({
      query: ({ id, ...body }) => ({ url: `/promotions/${id}`, method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'Promotion', id: 'LIST' }],
    }),
  }),
});

export const { useListPromotionsQuery, useCreatePromotionMutation, useUpdatePromotionMutation } =
  promotionsApi;
