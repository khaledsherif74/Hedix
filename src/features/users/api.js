import { baseApi } from '../../app/api';

const unwrap = (res) => res.data;
const listTag = { type: 'User', id: 'LIST' };

export const usersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listUsers: build.query({
      query: (params) => ({ url: '/users', params }),
      transformResponse: unwrap,
      providesTags: (r) =>
        r ? [...r.items.map(({ id }) => ({ type: 'User', id })), listTag] : [listTag],
    }),
    createUser: build.mutation({
      query: (body) => ({ url: '/users', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [listTag, { type: 'Role', id: 'LIST' }],
    }),
    updateUser: build.mutation({
      query: ({ id, ...body }) => ({ url: `/users/${id}`, method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'User', id },
        listTag,
        { type: 'Role', id: 'LIST' },
      ],
    }),
    resetUserPassword: build.mutation({
      query: ({ id, password }) => ({
        url: `/users/${id}/password`,
        method: 'POST',
        body: { password },
      }),
    }),
  }),
});

export const {
  useListUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useResetUserPasswordMutation,
} = usersApi;
