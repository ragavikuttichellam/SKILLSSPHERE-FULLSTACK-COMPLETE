import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { courseApi } from '../../api/courseApi';

const initialState = {
  // Catalog (Courses.jsx)
  courses: [],
  pagination: { page: 1, limit: 12, total: 0, totalPages: 0 },
  filters: { search: '', category: '', level: '', sort: 'newest' },
  listStatus: 'idle', // idle | loading | succeeded | failed
  listError: null,

  // Detail (CourseDetails.jsx)
  currentCourse: null,
  isEnrolled: false,
  canReview: false,
  detailStatus: 'idle',
  detailError: null,
};

function extractErrorMessage(err) {
  return err?.response?.data?.message || err?.message || 'Something went wrong.';
}

export const fetchCourses = createAsyncThunk(
  'courses/fetchCourses',
  async (params, { rejectWithValue }) => {
    try {
      const { data } = await courseApi.list(params);
      return data.data;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const fetchCourseBySlug = createAsyncThunk(
  'courses/fetchCourseBySlug',
  async (slug, { rejectWithValue }) => {
    try {
      const { data } = await courseApi.getBySlug(slug);
      return data.data;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const enrollInCourse = createAsyncThunk(
  'courses/enroll',
  async (courseId, { rejectWithValue }) => {
    try {
      const { data } = await courseApi.enroll(courseId);
      return data.data;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const submitCourseReview = createAsyncThunk(
  'courses/submitReview',
  async ({ courseId, value, review }, { rejectWithValue }) => {
    try {
      const { data } = await courseApi.submitReview(courseId, { value, review });
      return data.data;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

const courseSlice = createSlice({
  name: 'courses',
  initialState,
  reducers: {
    setFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
    resetFilters(state) {
      state.filters = initialState.filters;
    },
    clearCurrentCourse(state) {
      state.currentCourse = null;
      state.isEnrolled = false;
      state.canReview = false;
      state.detailStatus = 'idle';
      state.detailError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCourses.pending, (state) => {
        state.listStatus = 'loading';
        state.listError = null;
      })
      .addCase(fetchCourses.fulfilled, (state, action) => {
        state.listStatus = 'succeeded';
        state.courses = action.payload.courses;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchCourses.rejected, (state, action) => {
        state.listStatus = 'failed';
        state.listError = action.payload;
      })

      .addCase(fetchCourseBySlug.pending, (state) => {
        state.detailStatus = 'loading';
        state.detailError = null;
      })
      .addCase(fetchCourseBySlug.fulfilled, (state, action) => {
        state.detailStatus = 'succeeded';
        state.currentCourse = action.payload.course;
        state.isEnrolled = action.payload.isEnrolled;
        state.canReview = action.payload.canReview;
      })
      .addCase(fetchCourseBySlug.rejected, (state, action) => {
        state.detailStatus = 'failed';
        state.detailError = action.payload;
      })

      .addCase(enrollInCourse.fulfilled, (state) => {
        state.isEnrolled = true;
        if (state.currentCourse) state.currentCourse.enrolledCount += 1;
      })

      .addCase(submitCourseReview.fulfilled, (state, action) => {
        if (!state.currentCourse) return;
        state.currentCourse.ratings = [action.payload.rating, ...(state.currentCourse.ratings || [])];
        state.currentCourse.averageRating = action.payload.averageRating;
        state.currentCourse.ratingsCount = action.payload.ratingsCount;
        state.canReview = false;
      });
  },
});

export const { setFilters, resetFilters, clearCurrentCourse } = courseSlice.actions;
export default courseSlice.reducer;

// Selectors
export const selectCourses = (state) => state.courses.courses;
export const selectCoursesPagination = (state) => state.courses.pagination;
export const selectCourseFilters = (state) => state.courses.filters;
export const selectCoursesListStatus = (state) => state.courses.listStatus;
export const selectCoursesListError = (state) => state.courses.listError;

export const selectCurrentCourse = (state) => state.courses.currentCourse;
export const selectIsEnrolledInCurrent = (state) => state.courses.isEnrolled;
export const selectCanReviewCurrent = (state) => state.courses.canReview;
export const selectCourseDetailStatus = (state) => state.courses.detailStatus;
export const selectCourseDetailError = (state) => state.courses.detailError;
