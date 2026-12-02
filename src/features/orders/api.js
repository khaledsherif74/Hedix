import { baseApi } from '../../app/api';

const unwrap = (res) => res.data;

export const ordersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listOrders: build.query({
      query: (params) => ({ url: '/orders', params }),
      transformResponse: unwrap,
      providesTags: [{ type: 'Order', id: 'LIST' }],
    }),
    getOrder: build.query({
      query: (id) => ({ url: `/orders/${id}` }),
      transformResponse: unwrap,
      providesTags: (_r, _e, id) => [{ type: 'Order', id }],
    }),
    refundOrder: build.mutation({
      query: ({ id, note }) => ({ url: `/orders/${id}/refund`, method: 'POST', body: { note } }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Order', id },
        { type: 'Order', id: 'LIST' },
        { type: 'Wallet', id: 'LIST' },
      ],
    }),
    listWallets: build.query({
      query: (params) => ({ url: '/wallets', params }),
      transformResponse: unwrap,
      providesTags: [{ type: 'Wallet', id: 'LIST' }],
    }),
    getWallet: build.query({
      query: (id) => ({ url: `/wallets/${id}` }),
      transformResponse: unwrap,
      providesTags: (_r, _e, id) => [{ type: 'Wallet', id }],
    }),
    reviewOrder: build.mutation({
      query: ({ id, outcome, note }) => ({
        url: `/orders/${id}/review`,
        method: 'POST',
        body: { outcome, note },
      }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Order', id },
        { type: 'Order', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useListOrdersQuery,
  useGetOrderQuery,
  useReviewOrderMutation,
  useRefundOrderMutation,
  useListWalletsQuery,
  useGetWalletQuery,
} = ordersApi;
