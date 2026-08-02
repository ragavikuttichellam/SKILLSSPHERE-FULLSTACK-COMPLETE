import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api/axios';

const initialState = {
  items: [],
  status: 'idle', // idle | loading | succeeded | failed
  initialized: false,
};

export const fetchNotifications = createAsyncThunk('notifications/fetchMine', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/notifications/mine');
    return data.data.notifications;
  } catch (err) {
    return rejectWithValue(err?.response?.data?.message || 'Failed to load notifications.');
  }
});

export const markAllNotificationsRead = createAsyncThunk('notifications/markAllRead', async (_, { rejectWithValue }) => {
  try {
    await api.patch('/notifications/read-all');
  } catch (err) {
    return rejectWithValue(err?.response?.data?.message || 'Failed to mark notifications as read.');
  }
});

const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    // Fired by the socket listener on a `notification:new` event — prepends
    // the just-created notification so newest is always first, matching the
    // `sort({ createdAt: -1 })` order the REST fetch already uses.
    notificationReceived(state, action) {
      const incoming = action.payload;
      if (state.items.some((n) => n._id === incoming._id)) return; // dedupe
      state.items.unshift(incoming);
    },
    // Client-side reset used on logout so a subsequent login doesn't
    // briefly flash the previous user's notifications before refetching.
    notificationsCleared(state) {
      state.items = [];
      state.status = 'idle';
      state.initialized = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
        state.initialized = true;
      })
      .addCase(fetchNotifications.rejected, (state) => {
        state.status = 'failed';
        state.initialized = true;
      })
      .addCase(markAllNotificationsRead.fulfilled, (state) => {
        state.items.forEach((n) => { n.isRead = true; });
      });
  },
});

export const { notificationReceived, notificationsCleared } = notificationSlice.actions;
export default notificationSlice.reducer;

// Selectors
export const selectNotifications = (state) => state.notifications.items;
export const selectUnreadCount = (state) => state.notifications.items.filter((n) => !n.isRead).length;
export const selectNotificationsStatus = (state) => state.notifications.status;
