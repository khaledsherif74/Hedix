import { baseApi } from '../../app/api';

const unwrap = (res) => res.data;
const stale = [
  { type: 'Unit', id: 'LIST' },
  { type: 'Stock', id: 'ALL' },
  { type: 'Warehouse', id: 'LIST' },
];

export const inventoryApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listUnits: build.query({
      query: (params) => ({ url: '/inventory/units', params }),
      transformResponse: unwrap,
      providesTags: (r) =>
        r
          ? [...r.items.map(({ id }) => ({ type: 'Unit', id })), { type: 'Unit', id: 'LIST' }]
          : [{ type: 'Unit', id: 'LIST' }],
    }),
    getUnit: build.query({
      query: (id) => ({ url: `/inventory/units/${id}` }),
      transformResponse: unwrap,
      providesTags: (_r, _e, id) => [{ type: 'Unit', id }],
    }),
    getUnitByCode: build.query({
      query: (code) => ({ url: `/inventory/units/by-code/${encodeURIComponent(code)}` }),
      transformResponse: unwrap,
      keepUnusedDataFor: 0,
    }),
    getStock: build.query({
      query: (params) => ({ url: '/inventory/stock', params }),
      transformResponse: unwrap,
      providesTags: [{ type: 'Stock', id: 'ALL' }],
    }),
    receiveStock: build.mutation({
      query: (body) => ({ url: '/inventory/receipts', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: stale,
    }),
    moveUnits: build.mutation({
      query: (body) => ({ url: '/inventory/movements', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: stale,
    }),
    listMovements: build.query({
      query: (params) => ({ url: '/inventory/movements', params }),
      transformResponse: unwrap,
      providesTags: [{ type: 'Unit', id: 'LIST' }],
    }),
    getQrSheet: build.query({
      query: (params) => ({ url: '/inventory/qr-sheet', params }),
      transformResponse: unwrap,
    }),
  }),
});

export const {
  useListUnitsQuery,
  useGetUnitQuery,
  useLazyGetUnitByCodeQuery,
  useGetStockQuery,
  useReceiveStockMutation,
  useMoveUnitsMutation,
  useListMovementsQuery,
  useGetQrSheetQuery,
} = inventoryApi;
