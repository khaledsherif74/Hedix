import { baseApi } from '../../app/api';

const unwrap = (res) => res.data;
const listTag = { type: 'Country', id: 'LIST' };

export const countriesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listCountries: build.query({
      query: (params) => ({ url: '/countries', params }),
      transformResponse: unwrap,
      providesTags: (result) =>
        result ? [...result.items.map(({ id }) => ({ type: 'Country', id })), listTag] : [listTag],
    }),
    createCountry: build.mutation({
      query: (body) => ({ url: '/countries', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [listTag],
    }),
    updateCountry: build.mutation({
      query: ({ id, ...body }) => ({ url: `/countries/${id}`, method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Country', id }, listTag],
    }),
    setCountryCurrencies: build.mutation({
      query: ({ id, currencies }) => ({
        url: `/countries/${id}/currencies`,
        method: 'PUT',
        body: { currencies },
      }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Country', id }, listTag],
    }),
  }),
});

export const {
  useListCountriesQuery,
  useCreateCountryMutation,
  useUpdateCountryMutation,
  useSetCountryCurrenciesMutation,
} = countriesApi;
