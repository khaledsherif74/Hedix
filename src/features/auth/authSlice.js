import { createSlice } from '@reduxjs/toolkit';
import { refreshSession } from '../../app/session';

const initialState = { status: 'loading', accessToken: null, user: null };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionStarted(state, { payload }) {
      state.status = 'authenticated';
      state.accessToken = payload.accessToken;
      state.user = payload.user;
    },
    userUpdated(state, { payload }) {
      state.user = payload;
    },
    loggedOut(state) {
      state.status = 'anonymous';
      state.accessToken = null;
      state.user = null;
    },
  },
});

export const { sessionStarted, userUpdated, loggedOut } = authSlice.actions;
export default authSlice.reducer;

export const selectStatus = (state) => state.auth.status;
export const selectUser = (state) => state.auth.user;

export const bootstrapSession = () => async (dispatch) => {
  const session = await refreshSession();
  dispatch(session ? sessionStarted(session) : loggedOut());
};

const STAFF_APP_ONLY = new Set(['refill:operate']);

export const hasAdminAccess = (user) =>
  Boolean(user && user.permissions && user.permissions.some((p) => !STAFF_APP_ONLY.has(p)));

export const canUseRefillApp = (user) =>
  Boolean(user && user.permissions && user.permissions.includes('refill:operate'));
