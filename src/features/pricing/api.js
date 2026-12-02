import { baseApi } from '../../app/api';

const unwrap = (res) => res.data;

// Phase 10c: Products & pricing (replaces Price Books).
export const pricingApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getPricing: build.query({
      query: (params) => ({ url: '/pricing', params }),
      transformResponse: unwrap,
      providesTags: ['Pricing'],
    }),
    getPriceChanges: build.query({
      query: (params) => ({ url: '/pricing/changes', params }),
      transformResponse: unwrap,
      providesTags: ['PriceChange'],
    }),
    previewPricing: build.mutation({
      query: (body) => ({ url: '/pricing/preview', method: 'POST', body }),
      transformResponse: unwrap,
    }),
    previewPricingImport: build.mutation({
      query: (body) => ({ url: '/pricing/import/preview', method: 'POST', body }),
      transformResponse: unwrap,
    }),
    applyPricing: build.mutation({
      query: (body) => ({ url: '/pricing/apply', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: ['Pricing', 'PriceChange', 'Price', 'PriceBook'],
    }),
  }),
});

export const {
  useGetPricingQuery,
  useGetPriceChangesQuery,
  usePreviewPricingMutation,
  usePreviewPricingImportMutation,
  useApplyPricingMutation,
} = pricingApi;
