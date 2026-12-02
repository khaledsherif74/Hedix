import { baseApi } from '../../app/api';

const unwrap = (res) => res.data;
const listTag = { type: 'Location', id: 'LIST' };

export const locationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listLocations: build.query({
      query: (params) => ({ url: '/locations', params }),
      transformResponse: unwrap,
      providesTags: (r) =>
        r ? [...r.items.map(({ id }) => ({ type: 'Location', id })), listTag] : [listTag],
    }),
    createLocation: build.mutation({
      query: (body) => ({ url: '/locations', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [listTag],
    }),
    updateLocation: build.mutation({
      query: ({ id, ...body }) => ({ url: `/locations/${id}`, method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Location', id }, listTag],
    }),
  }),
});

export const { useListLocationsQuery, useCreateLocationMutation, useUpdateLocationMutation } =
  locationsApi;
