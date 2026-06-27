import { useState } from "react";
import Topbar from "../components/layout/Topbar.jsx";
import DataTable from "../components/ui/DataTable.jsx";
import Badge from "../components/ui/Badge.jsx";
import { useAuditLogs } from "../hooks/useReports.js";
import { useQuery } from "@tanstack/react-query";
import { employeeApi } from "../api/employee.api.js";

const emptyFilters = { user: "", action: "", from: "", to: "", page: 1 };

export default function AuditLog() {
  const [filters, setFilters] = useState(emptyFilters);

  const { data, isLoading } = useAuditLogs({ ...filters, limit: 20 });
  const { data: users = [] } = useQuery({
    queryKey: ["audit-users"],
    queryFn: async () => (await employeeApi.reportUsers()).data.data,
  });

  const hasActiveFilters = filters.user || filters.action || filters.from || filters.to;

  const columns = [
    { key: "timestamp", header: "Timestamp", render: (r) => new Date(r.timestamp).toLocaleString() },
    { key: "user", header: "User", render: (r) => r.user?.name || "System" },
    { key: "action", header: "Action", render: (r) => <Badge label={r.action} variant={r.action} /> },
    { key: "module", header: "Module", render: (r) => r.module },
    { key: "details", header: "Details", render: (r) => r.details },
    { key: "ip", header: "IP", render: (r) => r.ipAddress },
  ];

  return (
    <div>
      <Topbar title="Audit Log" />
      <div className="space-y-4 p-6">
        <div className="rounded-xl border bg-white p-4">
          <div className="grid gap-3 md:grid-cols-4">
            <select
              value={filters.user}
              onChange={(e) => setFilters({ ...filters, user: e.target.value, page: 1 })}
              className="rounded-lg border px-3 py-2 text-sm"
            >
              <option value="">All Users</option>
              {users.map((u) => (
                <option key={u._id} value={u._id}>{u.name}</option>
              ))}
            </select>
            <select
              value={filters.action}
              onChange={(e) => setFilters({ ...filters, action: e.target.value, page: 1 })}
              className="rounded-lg border px-3 py-2 text-sm"
            >
              <option value="">All Actions</option>
              {["LOGIN", "LOGOUT", "CREATE", "UPDATE", "DELETE", "PAYMENT", "BACKUP", "RESTORE"].map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
            <input
              type="date"
              value={filters.from}
              onChange={(e) => setFilters({ ...filters, from: e.target.value, page: 1 })}
              className="rounded-lg border px-3 py-2 text-sm"
            />
            <input
              type="date"
              value={filters.to}
              onChange={(e) => setFilters({ ...filters, to: e.target.value, page: 1 })}
              className="rounded-lg border px-3 py-2 text-sm"
            />
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => setFilters(emptyFilters)}
              className="mt-3 text-xs text-slate-500 hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>

        <DataTable
          columns={columns}
          data={data?.logs || []}
          loading={isLoading}
          pagination={data?.pagination}
          onPageChange={(page) => setFilters({ ...filters, page })}
          emptyMessage="No audit log entries match these filters"
        />
      </div>
    </div>
  );
}