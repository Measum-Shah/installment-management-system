import api from "./axios.js";

export const employeeApi = {
  list: () => api.get("/employees"),
  create: (data) => api.post("/employees", data),
  update: (id, data) => api.put(`/employees/${id}`, data),
  disable: (id) => api.patch(`/employees/${id}/disable`),
  resetPassword: (id, data) => api.patch(`/employees/${id}/reset-password`, data),
  reportUsers: () => api.get("/employees/reports/users"),
};
