import api from "./axios.js";

export const receiptApi = {
  list: (params) => api.get("/receipts", { params }),
  get: (id) => api.get(`/receipts/${id}`),
  downloadPdf: (id) =>
    api.get(`/receipts/${id}/pdf`, { responseType: "blob" }),
};
