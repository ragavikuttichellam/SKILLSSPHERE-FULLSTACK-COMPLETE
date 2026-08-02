import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import coursesReducer from './slices/courseSlice';
import enrollmentsReducer from './slices/enrollmentSlice';
import billingReducer from './slices/billingSlice';
import notificationsReducer from './slices/notificationSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    courses: coursesReducer,
    enrollments: enrollmentsReducer,
    billing: billingReducer,
    notifications: notificationsReducer,
  },
});
