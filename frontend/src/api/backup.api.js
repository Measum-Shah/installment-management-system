import api from "./axios.js";

export const backupApi = {
  list: () => api.get("/backup/list"),
  manual: () => api.post("/backup/manual"),
  restore: (filename) => api.post(`/backup/restore/${filename}`),
  verify: (filename) => api.get(`/backup/verify/${filename}`),
};