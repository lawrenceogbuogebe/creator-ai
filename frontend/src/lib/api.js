import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const api = axios.create({
  baseURL: API,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auth APIs
export const authAPI = {
  signup: (data) => api.post('/auth/signup', data),
  login: (data) => api.post('/auth/login', data),
};

// Composer APIs
export const composerAPI = {
  upload: (formData) => api.post('/composer/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  generateCaptions: (data) => api.post('/composer/generate-captions', data),
  generateThumbnail: (data) => api.post('/composer/generate-thumbnail', data),
  updateCaption: (postId, caption) => api.patch(`/composer/update-caption/${postId}`, { caption }),
  updatePlatforms: (postId, platforms) => api.patch(`/composer/update-platforms/${postId}`, { platforms }),
  schedule: (data) => api.post('/composer/schedule', data),
  publish: (postId) => api.post(`/composer/publish/${postId}`),
};

// Posts APIs
export const postsAPI = {
  getUserPosts: (userId, status) => api.get(`/posts/${userId}${status ? `?status=${status}` : ''}`),
  getPostDetail: (postId) => api.get(`/posts/detail/${postId}`),
  getCalendarPosts: (userId) => api.get(`/calendar/${userId}`),
};

// Analytics APIs
export const analyticsAPI = {
  getAnalytics: (userId) => api.get(`/analytics/${userId}`),
};

// Brand Kit APIs
export const brandKitAPI = {
  create: (data) => api.post('/brandkit', data),
  get: (userId) => api.get(`/brandkit/${userId}`),
  update: (userId, data) => api.put(`/brandkit/${userId}`, data),
};

// Social APIs
export const socialAPI = {
  getAccounts: (userId) => api.get(`/social/accounts/${userId}`),
  getOAuthUrl: (platform, userId) => api.get(`/social/oauth-url/${platform}?user_id=${userId}`),
  connect: (userId, platform) => api.post('/social/connect', { user_id: userId, platform }),
  disconnect: (accountId) => api.delete(`/social/disconnect/${accountId}`),
};

// Team APIs
export const teamAPI = {
  invite: (userId, memberEmail, role) => api.post('/team/invite', { user_id: userId, member_email: memberEmail, role }),
  getMembers: (userId) => api.get(`/team/${userId}`),
};
