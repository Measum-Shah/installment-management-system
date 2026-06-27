import api from "./axios.js";

export const customerApi = {
  list: (params) => api.get("/customers", { params }),
  get: (id) => api.get(`/customers/${id}`),
  create: (formData) => api.post("/customers", formData),
  update: (id, formData) => api.put(`/customers/${id}`, formData),
  remove: (id) => api.delete(`/customers/${id}`),
  search: (q) => api.get("/customers/search", { params: { q } }),
  globalSearch: (q) => api.get("/customers/global", { params: { q } }),
};
