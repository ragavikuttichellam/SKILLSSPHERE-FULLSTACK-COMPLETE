import api from './axios';

export const courseApi = {
  // Public catalog
  list: (params) => api.get('/courses', { params }),
  getBySlug: (slug) => api.get(`/courses/${slug}`),

  // Instructor course management
  getMine: () => api.get('/courses/instructor/mine'),
  create: (payload) => api.post('/courses', payload),
  update: (id, payload) => api.patch(`/courses/${id}`, payload),
  remove: (id) => api.delete(`/courses/${id}`),

  // Lesson management (instructor)
  listLessons: (courseId) => api.get(`/courses/${courseId}/lessons`),
  createLesson: (courseId, payload) => api.post(`/courses/${courseId}/lessons`, payload),
  updateLesson: (lessonId, payload) => api.patch(`/lessons/${lessonId}`, payload),
  deleteLesson: (lessonId) => api.delete(`/lessons/${lessonId}`),

  // Enrollment & learning (student)
  enroll: (courseId) => api.post(`/courses/${courseId}/enroll`),
  getLearningData: (courseId) => api.get(`/courses/${courseId}/learning`),
  updateProgress: (courseId, payload) => api.patch(`/courses/${courseId}/progress`, payload),
  submitReview: (courseId, payload) => api.post(`/courses/${courseId}/reviews`, payload),
};

export const enrollmentApi = {
  getMine: () => api.get('/enrollments/mine'),
};
