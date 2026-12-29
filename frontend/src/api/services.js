import { apiRequest } from "./client";

export const HealthAPI = {
  check: () => apiRequest("/api/health"),
};

export const AuthAPI = {
  login: (credentials) => apiRequest("/api/auth/login", { method: "POST", body: credentials }),
  register: (payload) => apiRequest("/api/auth/register", { method: "POST", body: payload }),
  me: () => apiRequest("/api/auth/me"),
  users: () => apiRequest("/api/auth/users"),
};

export const AnalyticsAPI = {
  dashboard: () => apiRequest("/api/analytics/dashboard"),
};

export const StudentsAPI = {
  list: (params) => apiRequest("/api/students", { params }),
  get: (id) => apiRequest(`/api/students/${id}`),
  profile: (id) => apiRequest(`/api/students/${id}/profile`),
  create: (payload) => apiRequest("/api/students", { method: "POST", body: payload }),
  update: (id, payload) => apiRequest(`/api/students/${id}`, { method: "PUT", body: payload }),
  remove: (id) => apiRequest(`/api/students/${id}`, { method: "DELETE" }),
  importCsv: (csvText) => apiRequest("/api/students/import/csv", { method: "POST", body: { csvText } }),
  exportUrl: "/api/students/export/csv",
};

export const CoursesAPI = {
  list: (params) => apiRequest("/api/courses", { params }),
  get: (id) => apiRequest(`/api/courses/${id}`),
  create: (payload) => apiRequest("/api/courses", { method: "POST", body: payload }),
  update: (id, payload) => apiRequest(`/api/courses/${id}`, { method: "PUT", body: payload }),
  remove: (id) => apiRequest(`/api/courses/${id}`, { method: "DELETE" }),
};

export const FacultyAPI = {
  list: (params) => apiRequest("/api/faculty", { params }),
  get: (id) => apiRequest(`/api/faculty/${id}`),
  create: (payload) => apiRequest("/api/faculty", { method: "POST", body: payload }),
  update: (id, payload) => apiRequest(`/api/faculty/${id}`, { method: "PUT", body: payload }),
  remove: (id) => apiRequest(`/api/faculty/${id}`, { method: "DELETE" }),
};

export const AttendanceAPI = {
  list: (params) => apiRequest("/api/attendance", { params }),
  summary: () => apiRequest("/api/attendance/summary"),
  mark: (payload) => apiRequest("/api/attendance", { method: "POST", body: payload }),
  bulkMark: (payload) => apiRequest("/api/attendance/bulk", { method: "POST", body: payload }),
  remove: (id) => apiRequest(`/api/attendance/${id}`, { method: "DELETE" }),
  exportUrl: "/api/attendance/export/csv",
};

export const GradesAPI = {
  list: (params) => apiRequest("/api/grades", { params }),
  transcript: (studentId) => apiRequest(`/api/grades/transcript/${studentId}`),
  create: (payload) => apiRequest("/api/grades", { method: "POST", body: payload }),
  update: (id, payload) => apiRequest(`/api/grades/${id}`, { method: "PUT", body: payload }),
  remove: (id) => apiRequest(`/api/grades/${id}`, { method: "DELETE" }),
  exportUrl: "/api/grades/export/csv",
};

export const FeesAPI = {
  list: (params) => apiRequest("/api/fees", { params }),
  create: (payload) => apiRequest("/api/fees", { method: "POST", body: payload }),
  recordPayment: (id, payload) => apiRequest(`/api/fees/${id}/payments`, { method: "POST", body: payload }),
  remove: (id) => apiRequest(`/api/fees/${id}`, { method: "DELETE" }),
  exportUrl: "/api/fees/export/csv",
};

export const AnnouncementsAPI = {
  list: (params) => apiRequest("/api/announcements", { params }),
  create: (payload) => apiRequest("/api/announcements", { method: "POST", body: payload }),
  update: (id, payload) => apiRequest(`/api/announcements/${id}`, { method: "PUT", body: payload }),
  togglePin: (id) => apiRequest(`/api/announcements/${id}/pin`, { method: "PATCH" }),
  remove: (id) => apiRequest(`/api/announcements/${id}`, { method: "DELETE" }),
};

export const AuditAPI = {
  list: (params) => apiRequest("/api/audit-logs", { params }),
};
