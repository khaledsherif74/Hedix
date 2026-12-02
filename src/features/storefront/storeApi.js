import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

const unwrap = (res) => res.data;
const clean = (params) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''));

export const storeApi = createApi({
  reducerPath: 'storeApi',
  tagTypes: ['Account'],
  baseQuery: fetchBaseQuery({ baseUrl: '/api/v1/public', credentials: 'omit' }),
  endpoints: (build) => ({
    listStoreCountries: build.query({
      query: () => ({ url: '/countries' }),
      transformResponse: unwrap,
    }),
    listStoreCategories: build.query({
      query: (params) => ({ url: '/categories', params: clean(params) }),
      transformResponse: unwrap,
    }),
    getCatalog: build.query({
      query: (params) => ({ url: '/catalog', params: clean(params) }),
      transformResponse: unwrap,
    }),
    getStoreProduct: build.query({
      query: ({ id, ...params }) => ({
        url: `/products/${id}`,
        params: clean(params),
      }),
      transformResponse: unwrap,
    }),
    listStoreMachines: build.query({
      query: (params) => ({ url: '/machines', params: clean(params) }),
      transformResponse: unwrap,
    }),
    getMachinePage: build.query({
      query: ({ code, ...params }) => ({
        url: `/machines/${encodeURIComponent(code)}`,
        params: clean(params),
      }),
      transformResponse: unwrap,
    }),
    startCheckout: build.mutation({
      query: ({ idempotencyKey, ...body }) => ({
        url: '/checkout',
        method: 'POST',
        body,
        headers: { 'Idempotency-Key': idempotencyKey },
      }),
      transformResponse: unwrap,
    }),
    getOrder: build.query({
      query: ({ code, token }) => ({
        url: `/orders/${encodeURIComponent(code)}`,
        headers: { 'x-order-token': token },
      }),
      transformResponse: unwrap,
    }),
    requestWalletCode: build.mutation({
      query: (body) => ({ url: '/wallet/code', method: 'POST', body }),
      transformResponse: unwrap,
    }),
    checkWallet: build.mutation({
      query: (body) => ({ url: '/wallet/balance', method: 'POST', body }),
      transformResponse: unwrap,
    }),
    getPickup: build.query({
      query: ({ token }) => ({ url: '/pickup', headers: { 'x-pickup-token': token } }),
      transformResponse: unwrap,
    }),
    openBox: build.mutation({
      query: ({ token }) => ({
        url: '/pickup/open',
        method: 'POST',
        headers: { 'x-pickup-token': token },
      }),
      transformResponse: unwrap,
    }),
    checkPromo: build.mutation({
      query: (body) => ({ url: '/promo/check', method: 'POST', body }),
      transformResponse: unwrap,
    }),
    // Phase 10e: shopper profile (session token from an emailed code)
    requestAccountCode: build.mutation({
      query: (body) => ({ url: '/account/code', method: 'POST', body }),
      transformResponse: unwrap,
    }),
    signInAccount: build.mutation({
      query: (body) => ({ url: '/account/session', method: 'POST', body }),
      transformResponse: unwrap,
    }),
    getAccount: build.query({
      query: (token) => ({ url: '/account', headers: { 'x-customer-token': token } }),
      transformResponse: unwrap,
      providesTags: ['Account'],
    }),
    updateAccount: build.mutation({
      query: ({ token, ...body }) => ({
        url: '/account',
        method: 'PATCH',
        body,
        headers: { 'x-customer-token': token },
      }),
      invalidatesTags: ['Account'],
    }),
    openAccountOrder: build.mutation({
      query: ({ token, code }) => ({
        url: `/account/orders/${encodeURIComponent(code)}/open`,
        method: 'POST',
        headers: { 'x-customer-token': token },
      }),
      transformResponse: unwrap,
    }),
    signOutAccount: build.mutation({
      query: (token) => ({
        url: '/account/sign-out',
        method: 'POST',
        headers: { 'x-customer-token': token },
      }),
    }),
    mockPay: build.mutation({
      query: ({ providerRef, outcome }) => ({
        url: `/mock-pay/${encodeURIComponent(providerRef)}`,
        method: 'POST',
        body: { outcome },
      }),
      transformResponse: unwrap,
    }),
  }),
});

export const {
  useRequestAccountCodeMutation,
  useSignInAccountMutation,
  useGetAccountQuery,
  useUpdateAccountMutation,
  useOpenAccountOrderMutation,
  useSignOutAccountMutation,
  useListStoreCountriesQuery,
  useListStoreCategoriesQuery,
  useGetCatalogQuery,
  useGetStoreProductQuery,
  useListStoreMachinesQuery,
  useGetMachinePageQuery,
  useStartCheckoutMutation,
  useGetOrderQuery,
  useMockPayMutation,
  useGetPickupQuery,
  useOpenBoxMutation,
  useRequestWalletCodeMutation,
  useCheckWalletMutation,
  useCheckPromoMutation,
} = storeApi;
