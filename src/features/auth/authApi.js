import { baseApi } from '../../app/api';
import { sessionStarted, loggedOut, userUpdated } from './authSlice';

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      transformResponse: (res) => res.data,
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(sessionStarted(data));
        } catch {
          /* the form shows the error */
        }
      },
    }),
    logout: build.mutation({
      query: () => ({ url: '/auth/logout', method: 'POST' }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } catch {
          /* log out locally even if the request failed */
        } finally {
          dispatch(loggedOut());
          dispatch(baseApi.util.resetApiState());
        }
      },
    }),
    updateMe: build.mutation({
      query: (body) => ({ url: '/auth/me', method: 'PATCH', body }),
      transformResponse: (res) => res.data,
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(userUpdated(data));
        } catch {
          /* the form shows the error */
        }
      },
    }),
    // The server ends every session of this user, so sign in again with the new password.
    changePassword: build.mutation({
      query: (body) => ({ url: '/auth/change-password', method: 'POST', body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(loggedOut());
          dispatch(baseApi.util.resetApiState());
        } catch {
          /* the form shows the error */
        }
      },
    }),
  }),
});

export const {
  useLoginMutation,
  useLogoutMutation,
  useUpdateMeMutation,
  useChangePasswordMutation,
} = authApi;
