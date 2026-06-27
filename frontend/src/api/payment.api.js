import api from "./axios.js";

export const paymentApi = {
  list: (params) => api.get("/payments", { params }),
  get: (id) => api.get(`/payments/${id}`),
  create: (data) => api.post("/payments", data),
};
