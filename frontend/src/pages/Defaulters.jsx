import Topbar from "../components/layout/Topbar.jsx";
import StatCard from "../components/ui/StatCard.jsx";
import DataTable from "../components/ui/DataTable.jsx";
import Badge from "../components/ui/Badge.jsx";
import { useDefaultersReport } from "../hooks/useReports.js";

export default function Defaulters() {
  const { data, isLoading } = useDefaultersReport();
  const stats = data?.stats || {};

  const columns = [
    { key: "customer", header: "Customer", render: (r) => r.account.customer?.fullName || "-" },
    { key: "account", header: "Account", render: (r) => r.account.accountNumber },
    { key: "product", header: "Product", render: (r) => r.account.productName },
    {
      key: "overdueSince",
      header: "Overdue Since",
      render: (r) => (r.account.nextDueDate ? new Date(r.account.nextDueDate).toLocaleDateString() : "-"),
    },
    {
      key: "days",
      header: "Days Overdue",
      render: (r) => <Badge label={`${r.daysOverdue} days`} variant={r.daysOverdue >= 60 ? "defaulted" : "defaulter"} />,
    },
    { key: "outstanding", header: "Outstanding", render: (r) => `PKR ${Number(r.outstanding).toLocaleString()}` },
    { key: "guarantor", header: "Guarantor", render: (r) => r.account.guarantor?.fullName || "-" },
    {
      key: "contact",
      header: "Contact",
      render: (r) =>
        r.account.customer?.phone ? (
          <a href={`tel:${r.account.customer.phone}`} className="text-blue-600 hover:underline">
            Call
          </a>
        ) : (
          "-"
        ),
    },
  ];

  return (
    <div>
      <Topbar title="Defaulters" />
      <div className="space-y-6 p-6">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total Defaulters" value={stats.total || 0} tone="red" />
          <StatCard title="30-60 Days" value={stats.days30to60 || 0} tone="amber" />
          <StatCard title="60+ Days" value={stats.days60Plus || 0} tone="red" />
          <StatCard title="Total Outstanding" value={`PKR ${Number(stats.totalOutstanding || 0).toLocaleString()}`} tone="blue" />
        </div>

        <DataTable
          columns={columns}
          data={data?.defaulters || []}
          loading={isLoading}
          emptyMessage="No overdue accounts — great job staying on top of collections!"
        />
      </div>
    </div>
  );
}