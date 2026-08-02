import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { courseApi, enrollmentApi } from '../../api/courseApi';

const initialState = {
  // "My Courses" / dashboard "Continue learning"
  myEnrollments: [],
  myEnrollmentsStatus: 'idle',
  myEnrollmentsError: null,

  // Active learning session (Learning.jsx)
  learningCourse: null,
  lessons: [],
  activeLessonId: null,
  progress: 0,
  certificateEligible: false,
  learningStatus: 'idle', // idle | loading | succeeded | failed
  learningError: null,
  progressUpdating: false,
};

function extractErrorMessage(err) {
  return err?.response?.data?.message || err?.message || 'Something went wrong.';
}

export const fetchMyEnrollments = createAsyncThunk(
  'enrollments/fetchMine',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await enrollmentApi.getMine();
      return data.data.enrollments;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

export const fetchLearningData = createAsyncThunk(
  'enrollments/fetchLearningData',
  async (courseId, { rejectWithValue }) => {
    try {
      const { data } = await courseApi.getLearningData(courseId);
      return data.data;
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

/**
 * Marks a lesson complete/incomplete. Takes courseId separately from
 * lessonId since the progress endpoint is nested under the course.
 */
export const updateLessonProgress = createAsyncThunk(
  'enrollments/updateProgress',
  async ({ courseId, lessonId, completed = true }, { rejectWithValue }) => {
    try {
      const { data } = await courseApi.updateProgress(courseId, { lessonId, completed });
      return { lessonId, completed, ...data.data };
    } catch (err) {
      return rejectWithValue(extractErrorMessage(err));
    }
  }
);

const enrollmentSlice = createSlice({
  name: 'enrollments',
  initialState,
  reducers: {
    setActiveLesson(state, action) {
      state.activeLessonId = action.payload;
    },
    clearLearningSession(state) {
      state.learningCourse = null;
      state.lessons = [];
      state.activeLessonId = null;
      state.progress = 0;
      state.certificateEligible = false;
      state.learningStatus = 'idle';
      state.learningError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // my enrollments
      .addCase(fetchMyEnrollments.pending, (state) => {
        state.myEnrollmentsStatus = 'loading';
      })
      .addCase(fetchMyEnrollments.fulfilled, (state, action) => {
        state.myEnrollmentsStatus = 'succeeded';
        state.myEnrollments = action.payload;
      })
      .addCase(fetchMyEnrollments.rejected, (state, action) => {
        state.myEnrollmentsStatus = 'failed';
        state.myEnrollmentsError = action.payload;
      })

      // learning data
      .addCase(fetchLearningData.pending, (state) => {
        state.learningStatus = 'loading';
        state.learningError = null;
      })
      .addCase(fetchLearningData.fulfilled, (state, action) => {
        state.learningStatus = 'succeeded';
        state.learningCourse = action.payload.course;
        state.lessons = action.payload.lessons;
        state.progress = action.payload.progress;
        state.certificateEligible = action.payload.certificateEligible;
        // Resume from lastWatchedLesson if present, otherwise start at lesson 1.
        state.activeLessonId =
          action.payload.lastWatchedLesson || action.payload.lessons[0]?._id || null;
      })
      .addCase(fetchLearningData.rejected, (state, action) => {
        state.learningStatus = 'failed';
        state.learningError = action.payload;
      })

      // progress update (optimistic-friendly: we update on fulfillment with server truth)
      .addCase(updateLessonProgress.pending, (state) => {
        state.progressUpdating = true;
      })
      .addCase(updateLessonProgress.fulfilled, (state, action) => {
        state.progressUpdating = false;
        state.progress = action.payload.progress;
        state.certificateEligible = action.payload.certificateEligible;
        const lesson = state.lessons.find((l) => l._id === action.payload.lessonId);
        if (lesson) lesson.isCompleted = action.payload.completed;
      })
      .addCase(updateLessonProgress.rejected, (state) => {
        state.progressUpdating = false;
      });
  },
});

export const { setActiveLesson, clearLearningSession } = enrollmentSlice.actions;
export default enrollmentSlice.reducer;

// Selectors
export const selectMyEnrollments = (state) => state.enrollments.myEnrollments;
export const selectMyEnrollmentsStatus = (state) => state.enrollments.myEnrollmentsStatus;

export const selectLearningCourse = (state) => state.enrollments.learningCourse;
export const selectLessons = (state) => state.enrollments.lessons;
export const selectActiveLessonId = (state) => state.enrollments.activeLessonId;
export const selectActiveLesson = (state) =>
  state.enrollments.lessons.find((l) => l._id === state.enrollments.activeLessonId) || null;
export const selectLearningProgress = (state) => state.enrollments.progress;
export const selectCertificateEligible = (state) => state.enrollments.certificateEligible;
export const selectLearningStatus = (state) => state.enrollments.learningStatus;
export const selectLearningError = (state) => state.enrollments.learningError;
export const selectProgressUpdating = (state) => state.enrollments.progressUpdating;
