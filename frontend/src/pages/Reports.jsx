import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Topbar from "../components/layout/Topbar.jsx";
import StatCard from "../components/ui/StatCard.jsx";
import DataTable from "../components/ui/DataTable.jsx";
import { useDailyReport, useMonthlyReport, useEmployeeReport } from "../hooks/useReports.js";
import { reportApi } from "../api/report.api.js";
import { employeeApi } from "../api/employee.api.js";

const tabs = ["Daily", "Monthly", "Defaulter", "Employee"];

export default function Reports() {
  const [tab, setTab] = useState("Daily");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [employeeParams, setEmployeeParams] = useState({
    userId: "",
    from: "",
    to: "",
  });

  const daily = useDailyReport(date);
  const monthly = useMonthlyReport(month);
  const employee = useEmployeeReport(employeeParams);

  const { data: users = [] } = useQuery({
    queryKey: ["report-users"],
    queryFn: async () => (await employeeApi.reportUsers()).data.data,
  });

  const downloadDailyExcel = async () => {
    const res = await reportApi.dailyExcel({ date });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement("a");
    link.href = url;
    link.download = `daily-report-${date}.xlsx`;
    link.click();
  };

  const downloadMonthlyPdf = async () => {
    const res = await reportApi.monthlyPdf({ month });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement("a");
    link.href = url;
    link.download = `monthly-report-${month}.pdf`;
    link.click();
  };

  return (
    <div>
      <Topbar title="Reports" />
      <div className="space-y-6 p-6">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-lg px-4 py-2 text-sm ${tab === t ? "bg-[#1a3a5c] text-white" : "border bg-white"}`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === "Daily" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border px-3 py-2" />
              <button type="button" onClick={downloadDailyExcel} className="rounded-lg bg-green-600 px-4 py-2 text-sm text-white">
                Export Excel
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <StatCard title="Total Payments" value={daily.data?.summary?.totalPayments || 0} />
              <StatCard title="Total Collected" value={`PKR ${Number(daily.data?.summary?.totalCollected || 0).toLocaleString()}`} tone="green" />
            </div>
            <DataTable
              columns={[
                { key: "id", header: "Payment ID", render: (r) => r.paymentId },
                { key: "customer", header: "Customer", render: (r) => r.customer?.fullName },
                { key: "amount", header: "Amount", render: (r) => `PKR ${Number(r.amount).toLocaleString()}` },
                { key: "date", header: "Date", render: (r) => new Date(r.paymentDate).toLocaleString() },
              ]}
              data={daily.data?.payments || []}
              loading={daily.isLoading}
            />
          </div>
        )}

        {tab === "Monthly" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-lg border px-3 py-2" />
              <button type="button" onClick={downloadMonthlyPdf} className="rounded-lg bg-[#1a3a5c] px-4 py-2 text-sm text-white">
                Export PDF
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <StatCard title="Total Revenue" value={`PKR ${Number(monthly.data?.summary?.totalRevenue || 0).toLocaleString()}`} tone="green" />
              <StatCard title="Total Payments" value={monthly.data?.summary?.totalPayments || 0} />
              <StatCard title="New Accounts" value={monthly.data?.summary?.newAccounts || 0} tone="blue" />
            </div>
          </div>
        )}

        {tab === "Defaulter" && (
          <p className="text-sm text-slate-600">See the dedicated Defaulters page for full overdue analysis.</p>
        )}

        {tab === "Employee" && (
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-4">
              <select
                value={employeeParams.userId}
                onChange={(e) => setEmployeeParams({ ...employeeParams, userId: e.target.value })}
                className="rounded-lg border px-3 py-2"
              >
                <option value="">Select Employee</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>{u.name}</option>
                ))}
              </select>
              <input type="date" value={employeeParams.from} onChange={(e) => setEmployeeParams({ ...employeeParams, from: e.target.value })} className="rounded-lg border px-3 py-2" />
              <input type="date" value={employeeParams.to} onChange={(e) => setEmployeeParams({ ...employeeParams, to: e.target.value })} className="rounded-lg border px-3 py-2" />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <StatCard title="Collections" value={employee.data?.summary?.totalPayments || 0} />
              <StatCard title="Total Collected" value={`PKR ${Number(employee.data?.summary?.totalCollected || 0).toLocaleString()}`} tone="green" />
            </div>
            <DataTable
              columns={[
                { key: "id", header: "Payment ID", render: (r) => r.paymentId },
                { key: "customer", header: "Customer", render: (r) => r.customer?.fullName },
                { key: "amount", header: "Amount", render: (r) => `PKR ${Number(r.amount).toLocaleString()}` },
                { key: "date", header: "Date", render: (r) => new Date(r.paymentDate).toLocaleDateString() },
              ]}
              data={employee.data?.payments || []}
              loading={employee.isLoading}
            />
          </div>
        )}
      </div>
    </div>
  );
}
