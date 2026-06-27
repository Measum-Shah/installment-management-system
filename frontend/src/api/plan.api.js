import api from "./axios.js";

export const planApi = {
  list: () => api.get("/plans"),
  get: (id) => api.get(`/plans/${id}`),
  create: (data) => api.post("/plans", data),
  update: (id, data) => api.put(`/plans/${id}`, data),
  toggle: (id) => api.patch(`/plans/${id}/toggle`),
};
