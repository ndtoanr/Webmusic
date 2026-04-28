import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to headers
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth services
export const authService = {
  register: (userData) => apiClient.post('/auth/register', userData),
  login: (email, password) => apiClient.post('/auth/login', { email, password }),
  verify: () => apiClient.post('/auth/verify'),
};

// User services
export const userService = {
  getProfile: () => apiClient.get('/users/profile'),
  updateProfile: (userData) => apiClient.put('/users/profile', userData),
  updatePersonalProfile: (profileData) => apiClient.put('/users/profile/personal', profileData),
  addFavoriteSong: (songId) => apiClient.post(`/users/favorite-song/${songId}`),
  removeFavoriteSong: (songId) => apiClient.delete(`/users/favorite-song/${songId}`),
  updateGenrePreferences: (genres) => apiClient.put('/users/preferences/genres', { genres }),
  updateArtistPreferences: (artists) => apiClient.put('/users/preferences/artists', { artists }),
};

// Listening History services
export const listeningService = {
  trackPlay: (songId) => apiClient.post('/users/listening-history', { songId }),
  updatePlay: (id, data) => apiClient.put(`/users/listening-history/${id}`, data),
  getHistory: (params) => apiClient.get('/users/listening-history', { params }),
};

// Song services
export const songService = {
  getAllSongs: (params) => apiClient.get('/songs', { params }),
  getSongById: (id) => apiClient.get(`/songs/${id}`),
  getGenres: () => apiClient.get('/songs/data/genres'),
  getGenreList: () => apiClient.get('/songs/data/genre-list'),
  getArtists: () => apiClient.get('/songs/data/artists'),
};

// Recommendation services
export const recommendationService = {
  getUserStatus: () => apiClient.get('/recommendations/user-status'),
  getSmartRecommendations: (limit = 20) =>
    apiClient.get('/recommendations/smart', { params: { limit } }),
  getHybridRecommendations: (limit = 20) =>
    apiClient.get('/recommendations/hybrid', { params: { limit } }),
  getDemographicRecommendations: (limit = 10) =>
    apiClient.get('/recommendations/demographic', { params: { limit } }),
  getBehaviorRecommendations: (limit = 10) =>
    apiClient.get('/recommendations/behavior', { params: { limit } }),
  getContentBasedRecommendations: (limit = 10) =>
    apiClient.get('/recommendations/content-based', { params: { limit } }),
  getCollaborativeRecommendations: (limit = 10) =>
    apiClient.get('/recommendations/collaborative', { params: { limit } }),
  getGenreBasedRecommendations: (limit = 10) =>
    apiClient.get('/recommendations/genres', { params: { limit } }),
  getTrendingRecommendations: (limit = 10) =>
    apiClient.get('/recommendations/trending', { params: { limit } }),
  getNextSuggestions: (songId, limit = 5) =>
    apiClient.get(`/recommendations/next/${songId}`, { params: { limit } }),
};

// Upload services
export const uploadService = {
  uploadAudio: (songId, file) => {
    const formData = new FormData();
    formData.append('audio', file);
    return apiClient.post(`/upload/audio/${songId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  uploadCoverImage: (songId, file) => {
    const formData = new FormData();
    formData.append('cover', file);
    return apiClient.post(`/upload/cover/${songId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

// Rating services
export const ratingService = {
  createRating: (ratingData) => apiClient.post('/ratings', ratingData),
  getUserRatings: (userId) => apiClient.get(`/ratings/user/${userId}`),
  getSongRatings: (songId) => apiClient.get(`/ratings/song/${songId}`),
  deleteRating: (ratingId) => apiClient.delete(`/ratings/${ratingId}`),
};

// Admin services
export const adminService = {
  // Stats
  getStats: () => apiClient.get('/admin/stats'),

  // Genres
  getGenres: () => apiClient.get('/admin/genres'),
  createGenre: (data) => apiClient.post('/admin/genres', data),
  updateGenre: (id, data) => apiClient.put(`/admin/genres/${id}`, data),
  deleteGenre: (id) => apiClient.delete(`/admin/genres/${id}`),

  // Songs
  getSongs: (params) => apiClient.get('/admin/songs', { params }),
  createSong: (formData) =>
    apiClient.post('/admin/songs', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateSong: (id, formData) =>
    apiClient.put(`/admin/songs/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteSong: (id) => apiClient.delete(`/admin/songs/${id}`),

  // Users
  getUsers: (params) => apiClient.get('/admin/users', { params }),
  getUserHistory: (id, params) => apiClient.get(`/admin/users/${id}/history`, { params }),

  // Features AI
  generateFeatures: (overwrite = false) => apiClient.post('/admin/generate-features', { overwrite }),
  getFeaturesOverview: () => apiClient.get('/admin/features-overview'),
  getUserHabits: () => apiClient.get('/admin/user-habits'),
};

