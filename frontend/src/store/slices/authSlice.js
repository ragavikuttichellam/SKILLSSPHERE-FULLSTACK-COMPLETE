import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authApi } from '../../api/authApi';
import { setAccessToken } from '../../api/axios';

const initialState = {
  user: null,
  status: 'idle', // idle | loading | succeeded | failed
  error: null,
  initialized: false, // becomes true once we've checked for an existing session on app load
};

function extractErrorMessage(err) {
  return err?.response?.data?.message || err?.message || 'Something went wrong. Please try again.';
}

export const registerUser = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await authApi.register(payload);
    return { user: data.data.user, message: data.message };
  } catch (err) {
    return rejectWithValue({ message: extractErrorMessage(err), fieldErrors: err?.response?.data?.errors || [] });
  }
});

export const loginUser = createAsyncThunk('auth/login', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await authApi.login(payload);
    setAccessToken(data.data.accessToken);
    return data.data.user;
  } catch (err) {
    return rejectWithValue({ message: extractErrorMessage(err), fieldErrors: err?.response?.data?.errors || [] });
  }
});

export const fetchMe = createAsyncThunk('auth/fetchMe', async (_, { rejectWithValue }) => {
  try {
    const { data } = await authApi.getMe();
    return data.data.user;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const updateProfile = createAsyncThunk('auth/updateMe', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await authApi.updateMe(payload);
    return data.data.user;
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

export const logoutUser = createAsyncThunk('auth/logout', async () => {
  try {
    await authApi.logout();
  } catch {
    // Server call failing (expired token, network error, etc.) should not
    // block a client-side logout — the user still expects to be signed out
    // locally. We intentionally swallow the error here.
  } finally {
    setAccessToken(null);
  }
});

export const deleteAccountUser = createAsyncThunk('auth/deleteAccount', async (payload, { rejectWithValue }) => {
  try {
    await authApi.deleteAccount(payload);
    setAccessToken(null);
  } catch (err) {
    return rejectWithValue(extractErrorMessage(err));
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null;
    },
    updateUserAvatar(state, action) {
      if (state.user) state.user.avatar = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // register
      .addCase(registerUser.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.user = action.payload.user || null;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      // login
      .addCase(loginUser.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.user = action.payload;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      // fetchMe (session restore on app load)
      .addCase(fetchMe.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.user = action.payload;
        state.initialized = true;
      })
      .addCase(fetchMe.rejected, (state) => {
        state.status = 'idle';
        state.user = null;
        state.initialized = true;
      })
      // updateProfile
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      // logout
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.status = 'idle';
      })
      .addCase(logoutUser.rejected, (state) => {
        // Belt-and-suspenders: even in an unexpected failure mode, never
        // leave the UI showing a stale "logged in" state after the user
        // has asked to log out.
        state.user = null;
        state.status = 'idle';
      })
      // deleteAccount
      .addCase(deleteAccountUser.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(deleteAccountUser.fulfilled, (state) => {
        state.user = null;
        state.status = 'idle';
      })
      .addCase(deleteAccountUser.rejected, (state, action) => {
        // Unlike logout, deletion can genuinely fail (wrong password) —
        // stay logged in and surface the error instead of clearing state.
        state.status = 'failed';
        state.error = action.payload;
      });
  },
});

export const { clearAuthError, updateUserAvatar } = authSlice.actions;
export default authSlice.reducer;

// Selectors
export const selectCurrentUser = (state) => state.auth.user;
export const selectAuthStatus = (state) => state.auth.status;
export const selectAuthError = (state) => state.auth.error;
export const selectAuthInitialized = (state) => state.auth.initialized;
export const selectIsAuthenticated = (state) => !!state.auth.user;
