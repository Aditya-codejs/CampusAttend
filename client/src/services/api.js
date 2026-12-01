import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor - attach token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestPath = error.config?.url?.split('?')[0]?.replace(/\/+$/, '') || '';
    const isLoginRequest = requestPath.endsWith('/auth/login');
    if (error.response?.status === 401 && !isLoginRequest) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = `${import.meta.env.BASE_URL}login`;
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  registerStudent: (data) => api.post('/auth/register/student', data),
  registerFaculty: (data) => api.post('/auth/register/faculty', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/me', data),
  changePassword: (data) => api.put('/auth/me/password', data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.put(`/auth/reset-password/${token}`, { password }),
};

// Attendance
export const attendanceAPI = {
  mark: (data) => api.post('/attendance', data),
  getMy: () => api.get('/attendance/my'),
  getMySubject: (subjectId) => api.get(`/attendance/my/subject/${subjectId}`),
  getClass: (sectionId, subjectId, params) => api.get(`/attendance/class/${sectionId}/${subjectId}`, { params }),
  edit: (id, data) => api.put(`/attendance/${id}`, data),
  getDefaulters: (sectionId, params) => api.get(`/attendance/defaulters/${sectionId}`, { params }),
  whatif: (params) => api.get('/attendance/whatif', { params }),
};

// Leave
export const leaveAPI = {
  submit: (data) => api.post('/leave', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getMy: () => api.get('/leave/my'),
  getPending: (params) => api.get('/leave/pending', { params }),
  review: (id, data) => api.put(`/leave/${id}/review`, data),
  verify: (code) => api.get(`/leave/verify/${code}`),
};

// Corrections
export const correctionAPI = {
  submit: (data) => api.post('/correction', data),
  getMy: () => api.get('/correction/my'),
  getPending: (params) => api.get('/correction/pending', { params }),
  reply: (id, data) => api.put(`/correction/${id}/reply`, data),
};

// Admin
export const adminAPI = {
  getFacultyApprovals: (params) => api.get('/admin/faculty-approvals', { params }),
  reviewFaculty: (id, data) => api.put(`/admin/faculty-approvals/${id}`, data),
  getAttendanceRegistry: (params) => api.get('/admin/attendance', { params }),
  approveEdit: (id, data) => api.put(`/admin/attendance/${id}/approve-edit`, data),
  condone: (studentId, data) => api.put(`/admin/attendance/${studentId}/condone`, data),
  getUsers: (params) => api.get('/admin/users', { params }),
  toggleActive: (id) => api.put(`/admin/users/${id}/toggle-active`),
  updateFacultyAssignments: (id, data) => api.put(`/admin/users/${id}/assignments`, data),
  getAuditLogs: (params) => api.get('/admin/audit-logs', { params }),
  getStats: () => api.get('/admin/stats'),
};

// Academic
export const academicAPI = {
  getDepartments: () => api.get('/academic/departments'),
  createDepartment: (data) => api.post('/academic/departments', data),
  updateDepartment: (id, data) => api.put(`/academic/departments/${id}`, data),
  deleteDepartment: (id) => api.delete(`/academic/departments/${id}`),

  getCourses: (params) => api.get('/academic/courses', { params }),
  createCourse: (data) => api.post('/academic/courses', data),
  updateCourse: (id, data) => api.put(`/academic/courses/${id}`, data),
  deleteCourse: (id) => api.delete(`/academic/courses/${id}`),

  getSubjects: (params) => api.get('/subjects', { params }),
  createSubject: (data) => api.post('/subjects', data),
  updateSubject: (id, data) => api.put(`/subjects/${id}`, data),
  deleteSubject: (id) => api.delete(`/subjects/${id}`),

  getSections: (params) => api.get('/academic/sections', { params }),
  createSection: (data) => api.post('/academic/sections', data),
  updateSection: (id, data) => api.put(`/academic/sections/${id}`, data),
  deleteSection: (id) => api.delete(`/academic/sections/${id}`),

  getSemesters: () => api.get('/academic/semesters'),
  createSemester: (data) => api.post('/academic/semesters', data),
  updateSemester: (id, data) => api.put(`/academic/semesters/${id}`, data),

  getTimetables: (params) => api.get('/academic/timetables', { params }),
  createTimetable: (data) => api.post('/academic/timetables', data),
  updateTimetable: (id, data) => api.put(`/academic/timetables/${id}`, data),
  deleteTimetable: (id) => api.delete(`/academic/timetables/${id}`),
};

// Notifications
export const notificationAPI = {
  getAll: () => api.get('/notifications'),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
};

// Reports
export const reportAPI = {
  studentPDF: () => api.get('/reports/student/pdf', { responseType: 'blob' }),
  studentCSV: () => api.get('/reports/student/csv', { responseType: 'blob' }),
  adminPDF: (params) => api.get('/reports/admin/pdf', { params, responseType: 'blob' }),
  adminCSV: (params) => api.get('/reports/admin/csv', { params, responseType: 'blob' }),
};

export default api;
