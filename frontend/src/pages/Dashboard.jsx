import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import Topbar from "../components/layout/Topbar.jsx";
import StatCard from "../components/ui/StatCard.jsx";
import Spinner from "../components/ui/Spinner.jsx";
import Badge from "../components/ui/Badge.jsx";
import { useDashboardStats } from "../hooks/useReports.js";

const COLORS = ["#1a3a5c", "#2563eb", "#16a34a", "#dc2626", "#ca8a04"];

export default function Dashboard() {
  const { data, isLoading } = useDashboardStats();

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const stats = data?.stats || {};
  const statusBreakdown = data?.statusBreakdown || [];
  const recentActivity = data?.recentActivity || [];

  return (
    <div>
      <Topbar title="Dashboard" />

      <div className="space-y-6 p-6">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total Customers" value={stats.totalCustomers || 0} tone="blue" />
          <StatCard title="Active Accounts" value={stats.activeAccounts || 0} tone="green" />
          <StatCard
            title="Outstanding Balance"
            value={`PKR ${Number(stats.outstandingBalance || 0).toLocaleString()}`}
            tone="amber"
          />
          <StatCard title="Defaulters" value={stats.defaulters || 0} tone="red" />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border bg-white p-4 shadow-sm">
            <h3 className="mb-4 font-semibold">Daily Collection (Last 7 Days)</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.dailyCollections || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tickFormatter={(v) => v.slice(5)} />
                  <YAxis />
                  <Tooltip formatter={(v) => `PKR ${Number(v).toLocaleString()}`} />
                  <Bar dataKey="amount" fill="#1a3a5c" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border bg-white p-4 shadow-sm">
            <h3 className="mb-4 font-semibold">Account Status Breakdown</h3>
            <div className="h-72">
              {statusBreakdown.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-slate-400">
                  No account data yet
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusBreakdown} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={90} label>
                      {statusBreakdown.map((entry, index) => (
                        <Cell key={entry.status} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Legend />
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-xl border bg-white p-4 shadow-sm">
          <h3 className="mb-4 font-semibold">Recent Activity</h3>
          {recentActivity.length === 0 ? (
            <p className="text-sm text-slate-400">No recent activity</p>
          ) : (
            <div className="space-y-3">
              {recentActivity.map((log) => (
                <div key={log._id} className="flex items-center justify-between rounded-lg border px-4 py-3">
                  <div>
                    <p className="font-medium text-slate-800">
                      {log.user?.name || "System"} — {log.module}
                    </p>
                    <p className="text-sm text-slate-500">{log.details}</p>
                  </div>
                  <div className="text-right">
                    <Badge label={log.action} variant={log.action} />
                    <p className="mt-1 text-xs text-slate-400">
                      {new Date(log.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}