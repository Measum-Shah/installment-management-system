import api from "./axios.js";

export const guarantorApi = {
  list: (params) => api.get("/guarantors", { params }),
  get: (id) => api.get(`/guarantors/${id}`),
  create: (formData) => api.post("/guarantors", formData),
  update: (id, formData) => api.put(`/guarantors/${id}`, formData),
};
