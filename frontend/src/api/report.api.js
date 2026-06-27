import api from "./axios.js";

export const reportApi = {
  dashboard: () => api.get("/reports/dashboard"),
  daily: (params) => api.get("/reports/daily", { params }),
  monthly: (params) => api.get("/reports/monthly", { params }),
  defaulters: () => api.get("/reports/defaulters"),
  employee: (params) => api.get("/reports/employee", { params }),
  dailyExcel: (params) =>
    api.get("/reports/daily/excel", { params, responseType: "blob" }),
  monthlyPdf: (params) =>
    api.get("/reports/monthly/pdf", { params, responseType: "blob" }),
  auditLogs: (params) => api.get("/reports/audit", { params }),
};
