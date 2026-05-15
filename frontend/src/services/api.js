import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
});

// Attach token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Auth ──────────────────────────────────────────
export const loginUser = (data) => API.post("/auth/login", data);
export const registerUser = (data) => API.post("/auth/register", data);
export const getProfile = () => API.get("/auth/me");
export const updateProfile = (data) => API.put("/auth/me", data);

export const authAPI = {
  login: loginUser,
  register: registerUser,
  getMe: getProfile,
};

// ── Resume ────────────────────────────────────────
export const uploadResume = (formData) =>
  API.post("/resume/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const getResumeHistory = () => API.get("/resume/history");
export const getResumeById = (id, includeRawText = false) =>
  API.get(`/resume/${id}?raw=${includeRawText}`);
export const deleteResume = (id) => API.delete(`/resume/${id}`);
export const matchJobDesc = (data) => API.post("/resume/match-jd", data);
export const improveResume = (resumeText) => API.post("/resume/improve", { resumeText });

export const resumeAPI = {
  upload: (file, jobDescription) => {
    const formData = new FormData();
    formData.append("resume", file);
    if (jobDescription) {
      formData.append("jobDescription", jobDescription);
    }
    return uploadResume(formData);
  },
  chat: (payload) => API.post("/chat", payload),
  improve: (resumeText) => improveResume(resumeText),
  matchJD: (resumeId, data) => matchJobDesc({ resumeId, ...data }),
  getResumeHistory,
  getResumeById,
  deleteResume,
  reportUrl: (resumeId) => `/api/resume/${resumeId}`,
};

export default API;