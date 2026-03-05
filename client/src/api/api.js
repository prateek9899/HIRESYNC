import axios from 'axios';

const API = axios.create({
    baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api'
});

// Attach JWT token to every request
API.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Auth
export const register = (data) => API.post('/auth/register', data);
export const login = (data) => API.post('/auth/login', data);
export const getMe = () => API.get('/auth/me');
export const updateProfile = (data) => API.put('/auth/profile', data);

// Resume Upload
export const uploadResume = (formData) => API.post('/auth/upload-resume', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
});

// Jobs
export const getJobs = (params) => API.get('/jobs', { params });
export const getMyJobs = () => API.get('/jobs/my');
export const getJob = (id) => API.get(`/jobs/${id}`);
export const createJob = (data) => API.post('/jobs', data);
export const updateJob = (id, data) => API.put(`/jobs/${id}`, data);
export const deleteJob = (id) => API.delete(`/jobs/${id}`);

// AI Auto-Filter — Top Candidates for a job
export const getTopCandidates = (jobId) => API.get(`/jobs/${jobId}/top-candidates`);

// Applications
export const applyToJob = (data) => API.post('/applications', data);
export const getMyApplications = () => API.get('/applications/my');
export const getJobApplications = (jobId) => API.get(`/applications/job/${jobId}`);
export const updateApplicationStatus = (id, status) => API.put(`/applications/${id}/status`, { status });

export default API;
export const getUserProfile = (id) => API.get('/auth/user/' + id);

export const acceptInvitation = (id) => API.post(`/applications/${id}/accept`);
export const declineInvitation = (id) => API.post(`/applications/${id}/decline`);
export const inviteCandidate = (data) => API.post('/applications/invite', data);
export const downloadResume = (filename) => API.get('/auth/resume/' + filename, { responseType: 'blob' });
export const getTrendingSkills = () => API.get('/jobs/trending');
