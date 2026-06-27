import { useQuery } from "@tanstack/react-query";
import { reportApi } from "../api/report.api.js";

export function useDashboardStats() {
  return useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => (await reportApi.dashboard()).data.data,
  });
}

export function useDailyReport(date) {
  return useQuery({
    queryKey: ["daily-report", date],
    queryFn: async () => (await reportApi.daily({ date })).data.data,
    enabled: !!date,
  });
}

export function useMonthlyReport(month) {
  return useQuery({
    queryKey: ["monthly-report", month],
    queryFn: async () => (await reportApi.monthly({ month })).data.data,
    enabled: !!month,
  });
}

export function useDefaultersReport() {
  return useQuery({
    queryKey: ["defaulters-report"],
    queryFn: async () => (await reportApi.defaulters()).data.data,
  });
}

export function useEmployeeReport(params) {
  return useQuery({
    queryKey: ["employee-report", params],
    queryFn: async () => (await reportApi.employee(params)).data.data,
    enabled: !!params?.userId,
  });
}

export function useAuditLogs(params) {
  return useQuery({
    queryKey: ["audit-logs", params],
    queryFn: async () => (await reportApi.auditLogs(params)).data.data,
  });
}
