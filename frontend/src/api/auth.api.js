import api from "./axios.js";

export const authApi = {
  login: (credentials) => api.post("/auth/login", credentials),
  logout: () => api.post("/auth/logout"),
  me: () => api.get("/auth/me"),
  changePassword: (data) => api.post("/auth/change-password", data),
  getSettings: () => api.get("/auth/settings"),
  updateSettings: (data) => api.put("/auth/settings", data),
  getActivity: () => api.get("/auth/activity"),
};
