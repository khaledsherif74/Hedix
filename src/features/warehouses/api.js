import { baseApi } from '../../app/api';

const unwrap = (res) => res.data;
const listTag = { type: 'Warehouse', id: 'LIST' };

export const warehousesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listWarehouses: build.query({
      query: (params) => ({ url: '/warehouses', params }),
      transformResponse: unwrap,
      providesTags: (r) =>
        r ? [...r.items.map(({ id }) => ({ type: 'Warehouse', id })), listTag] : [listTag],
    }),
    createWarehouse: build.mutation({
      query: (body) => ({ url: '/warehouses', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [listTag],
    }),
    updateWarehouse: build.mutation({
      query: ({ id, ...body }) => ({ url: `/warehouses/${id}`, method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Warehouse', id }, listTag],
    }),
  }),
});

export const { useListWarehousesQuery, useCreateWarehouseMutation, useUpdateWarehouseMutation } =
  warehousesApi;
