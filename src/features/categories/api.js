import { baseApi } from '../../app/api';

const unwrap = (res) => res.data;
const listTag = { type: 'Category', id: 'LIST' };

export const categoriesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listCategories: build.query({
      query: () => ({ url: '/categories' }),
      transformResponse: unwrap,
      providesTags: [listTag],
    }),
    createCategory: build.mutation({
      query: (body) => ({ url: '/categories', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [listTag],
    }),
    updateCategory: build.mutation({
      query: ({ id, ...body }) => ({ url: `/categories/${id}`, method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: [listTag],
    }),
  }),
});

export const { useListCategoriesQuery, useCreateCategoryMutation, useUpdateCategoryMutation } =
  categoriesApi;
