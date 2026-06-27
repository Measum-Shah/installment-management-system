import api from "./axios.js";

export const accountApi = {
  list: (params) => api.get("/accounts", { params }),
  get: (id) => api.get(`/accounts/${id}`),
  create: (data) => api.post("/accounts", data),
  cancel: (id) => api.patch(`/accounts/${id}/cancel`),
  getPayments: (id) => api.get(`/accounts/${id}/payments`),
  getReceipts: (id) => api.get(`/accounts/${id}/receipts`),
  searchForPayment: (q) => api.get("/accounts/search/payment", { params: { q } }),
};
