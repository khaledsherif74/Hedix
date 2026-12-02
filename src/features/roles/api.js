import { baseApi } from '../../app/api';

const unwrap = (res) => res.data;
const listTag = { type: 'Role', id: 'LIST' };
const userList = { type: 'User', id: 'LIST' };

export const rolesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listRoles: build.query({
      query: () => ({ url: '/roles' }),
      transformResponse: unwrap,
      providesTags: (r) =>
        r ? [...r.map(({ id }) => ({ type: 'Role', id })), listTag] : [listTag],
    }),
    listPermissions: build.query({
      query: () => ({ url: '/roles/permissions' }),
      transformResponse: unwrap,
    }),
    createRole: build.mutation({
      query: (body) => ({ url: '/roles', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [listTag],
    }),
    updateRole: build.mutation({
      query: ({ id, ...body }) => ({ url: `/roles/${id}`, method: 'PATCH', body }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Role', id }, listTag, userList],
    }),
    deleteRole: build.mutation({
      query: (id) => ({ url: `/roles/${id}`, method: 'DELETE' }),
      invalidatesTags: [listTag],
    }),
  }),
});

export const {
  useListRolesQuery,
  useListPermissionsQuery,
  useCreateRoleMutation,
  useUpdateRoleMutation,
  useDeleteRoleMutation,
} = rolesApi;
