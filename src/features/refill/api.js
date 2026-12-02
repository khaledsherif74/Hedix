import { baseApi } from '../../app/api';

const unwrap = (res) => res.data;
const board = (machineId) => ({ type: 'Refill', id: `board-${machineId}` });

export const refillApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listRefillSessions: build.query({
      query: (params) => ({ url: '/refill/sessions', params }),
      transformResponse: unwrap,
      providesTags: [{ type: 'Refill', id: 'LIST' }],
    }),
    getRefillSession: build.query({
      query: (id) => ({ url: `/refill/sessions/${id}` }),
      transformResponse: unwrap,
      providesTags: (_r, _e, id) => [{ type: 'Refill', id }],
    }),
    getMachineBoard: build.query({
      query: (machineId) => ({ url: `/refill/machines/${machineId}/board` }),
      transformResponse: unwrap,
      providesTags: (_r, _e, machineId) => [board(machineId)],
    }),
    startRefillSession: build.mutation({
      query: (body) => ({ url: '/refill/sessions', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [{ type: 'Refill', id: 'LIST' }],
    }),
    scanRefillUnit: build.mutation({
      query: ({ id, code }) => ({
        url: `/refill/sessions/${id}/units`,
        method: 'POST',
        body: { code },
      }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Refill', id }],
    }),
    scanRefillSlot: build.mutation({
      query: ({ id, itemId, code }) => ({
        url: `/refill/sessions/${id}/items/${itemId}/slot`,
        method: 'POST',
        body: { code },
      }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Refill', id }],
    }),
    nextRefillSlot: build.mutation({
      query: ({ id, itemId }) => ({
        url: `/refill/sessions/${id}/items/${itemId}/next-slot`,
        method: 'POST',
      }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Refill', id }],
    }),
    confirmRefillItem: build.mutation({
      query: ({ id, itemId }) => ({
        url: `/refill/sessions/${id}/items/${itemId}/confirm`,
        method: 'POST',
      }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Refill', id },
        { type: 'Refill', id: 'LIST' },
        'Stock',
      ],
    }),
    cancelRefillItem: build.mutation({
      query: ({ id, itemId, reason }) => ({
        url: `/refill/sessions/${id}/items/${itemId}/cancel`,
        method: 'POST',
        body: reason ? { reason } : {},
      }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Refill', id }],
    }),
    closeRefillSession: build.mutation({
      query: ({ id, note }) => ({
        url: `/refill/sessions/${id}/close`,
        method: 'POST',
        body: note ? { note } : {},
      }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Refill', id },
        { type: 'Refill', id: 'LIST' },
      ],
    }),
    unloadSlot: build.mutation({
      query: ({ slotId, warehouseId, reason }) => ({
        url: `/refill/slots/${slotId}/unload`,
        method: 'POST',
        body: { warehouseId, reason },
      }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { machineId }) => [board(machineId), 'Stock'],
    }),
  }),
});

export const {
  useListRefillSessionsQuery,
  useGetRefillSessionQuery,
  useGetMachineBoardQuery,
  useUnloadSlotMutation,
  useStartRefillSessionMutation,
  useScanRefillUnitMutation,
  useScanRefillSlotMutation,
  useNextRefillSlotMutation,
  useConfirmRefillItemMutation,
  useCancelRefillItemMutation,
  useCloseRefillSessionMutation,
} = refillApi;
