import { baseApi } from '../../app/api';

const unwrap = (res) => res.data;
const listTag = { type: 'Product', id: 'LIST' };
const touch = (_r, _e, { id }) => [{ type: 'Product', id }, listTag];

export const productsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listProducts: build.query({
      query: (params) => ({ url: '/products', params }),
      transformResponse: unwrap,
      providesTags: (r) =>
        r ? [...r.items.map(({ id }) => ({ type: 'Product', id })), listTag] : [listTag],
    }),
    getProduct: build.query({
      query: (id) => ({ url: `/products/${id}` }),
      transformResponse: unwrap,
      providesTags: (_r, _e, id) => [{ type: 'Product', id }],
    }),
    createProduct: build.mutation({
      query: (body) => ({ url: '/products', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [listTag],
    }),
    updateProduct: build.mutation({
      query: ({ id, ...body }) => ({ url: `/products/${id}`, method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: touch,
    }),
    addVariant: build.mutation({
      query: ({ id, ...body }) => ({ url: `/products/${id}/variants`, method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: touch,
    }),
    updateVariant: build.mutation({
      query: ({ id, variantId, ...body }) => ({
        url: `/products/${id}/variants/${variantId}`,
        method: 'PATCH',
        body,
      }),
      transformResponse: unwrap,
      invalidatesTags: touch,
    }),
    uploadImage: build.mutation({
      query: ({ id, formData }) => ({
        url: `/products/${id}/images`,
        method: 'POST',
        body: formData,
      }),
      transformResponse: unwrap,
      invalidatesTags: touch,
    }),
    updateImage: build.mutation({
      query: ({ id, imageId, ...body }) => ({
        url: `/products/${id}/images/${imageId}`,
        method: 'PATCH',
        body,
      }),
      transformResponse: unwrap,
      invalidatesTags: touch,
    }),
    removeImage: build.mutation({
      query: ({ id, imageId }) => ({ url: `/products/${id}/images/${imageId}`, method: 'DELETE' }),
      invalidatesTags: touch,
    }),
  }),
});

export const {
  useListProductsQuery,
  useGetProductQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useAddVariantMutation,
  useUpdateVariantMutation,
  useUploadImageMutation,
  useUpdateImageMutation,
  useRemoveImageMutation,
} = productsApi;
