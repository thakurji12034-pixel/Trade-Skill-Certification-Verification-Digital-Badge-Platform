import client, { API_BASE } from './client.js';

export const mediaUrls = {
  badgeSvg: (badgeCode) => `${API_BASE}/badges/${encodeURIComponent(badgeCode)}/image.svg`,
  badgeOgShare: (badgeCode) => `${API_BASE}/badges/${encodeURIComponent(badgeCode)}/share`,
  certificatePdf: (certificateId) => `${API_BASE}/verify/${encodeURIComponent(certificateId)}/pdf`,
  instituteLogo: (instituteId) => `${API_BASE}/media/institute/${instituteId}/logo`,
  userPhoto: (userId) => `${API_BASE}/media/user/${userId}/photo`,
};

export const authApi = {
  register: (data) => client.post('/auth/register', data).then((r) => r.data),
  login: (data) => client.post('/auth/login', data).then((r) => r.data),
  me: () => client.get('/auth/me').then((r) => r.data),
};

export const verifyApi = {
  overview: () => client.get('/verify/overview').then((r) => r.data),
  verify: (certificateId, method = 'ID_LOOKUP') =>
    client.get(`/verify/${encodeURIComponent(certificateId)}`, { params: { method } }).then((r) => r.data),
};

export const studentApi = {
  dashboard: () => client.get('/student/dashboard').then((r) => r.data),
  updateProfile: (data) => client.put('/student/profile', data).then((r) => r.data),
  uploadPhoto: (file) => {
    const fd = new FormData();
    fd.append('photo', file);
    return client.post('/student/photo', fd).then((r) => r.data);
  },
  markNotificationsRead: () => client.patch('/student/notifications/read').then((r) => r.data),
};

export const badgeApi = {
  myBadges: () => client.get('/badges/my').then((r) => r.data),
  getPublic: (badgeCode) => client.get(`/badges/${encodeURIComponent(badgeCode)}`).then((r) => r.data),
  recordShare: (badgeCode) => client.post(`/badges/${encodeURIComponent(badgeCode)}/share`).then((r) => r.data),
};

export const instituteApi = {
  dashboard: (params) => client.get('/institute/dashboard', { params }).then((r) => r.data),
  updateProfile: (data) => client.put('/institute/profile', data).then((r) => r.data),
  uploadLogo: (file) => {
    const fd = new FormData();
    fd.append('logo', file);
    return client.post('/institute/logo', fd).then((r) => r.data);
  },
  issueSingle: (data) => client.post('/institute/certificates', data).then((r) => r.data),
  bulkIssue: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return client.post('/institute/certificates/bulk', fd).then((r) => r.data);
  },
  revoke: (certificateId, reason) =>
    client.patch(`/institute/certificates/${encodeURIComponent(certificateId)}/revoke`, { reason }).then((r) => r.data),
  reissue: (certificateId, data) =>
    client.post(`/institute/certificates/${encodeURIComponent(certificateId)}/reissue`, data).then((r) => r.data),
};

export const adminApi = {
  analytics: () => client.get('/admin/analytics').then((r) => r.data),
  institutes: (params) => client.get('/admin/institutes', { params }).then((r) => r.data),
  decideInstitute: (id, data) => client.patch(`/admin/institutes/${id}/decision`, data).then((r) => r.data),
  users: (params) => client.get('/admin/users', { params }).then((r) => r.data),
  updateUserStatus: (id, status) => client.patch(`/admin/users/${id}/status`, { status }).then((r) => r.data),
  certificates: (params) => client.get('/admin/certificates', { params }).then((r) => r.data),
  revokeCertificate: (certificateId, reason) =>
    client.patch(`/admin/certificates/${encodeURIComponent(certificateId)}/revoke`, { reason }).then((r) => r.data),
  removeFraud: (certificateId) =>
    client.delete(`/admin/certificates/${encodeURIComponent(certificateId)}/fraud`).then((r) => r.data),
  logs: () => client.get('/admin/logs').then((r) => r.data),
  trades: () => client.get('/admin/trades').then((r) => r.data),
  createTrade: (data) => client.post('/admin/trades', data).then((r) => r.data),
};
