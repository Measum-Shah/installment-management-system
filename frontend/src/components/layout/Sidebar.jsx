import { NavLink } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../context/AuthContext.jsx";
import { notificationApi } from "../../api/notification.api.js";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: "📊", roles: ["admin", "employee"] },
  { to: "/customers", label: "Customers", icon: "👥", roles: ["admin", "employee"] },
  { to: "/guarantors", label: "Guarantors", icon: "🤝", roles: ["admin"] },
  { to: "/plans", label: "Plans", icon: "📋", roles: ["admin", "employee"] },
  { to: "/accounts", label: "Accounts", icon: "💼", roles: ["admin", "employee"] },
  { to: "/payments", label: "Payments", icon: "💰", roles: ["admin", "employee"] },
  { to: "/receipts", label: "Receipts", icon: "🧾", roles: ["admin", "employee"] },
  { to: "/search", label: "Search", icon: "🔍", roles: ["admin", "employee"] },
  { to: "/defaulters", label: "Defaulters", icon: "⚠️", roles: ["admin"] },
  { to: "/reports", label: "Reports", icon: "📈", roles: ["admin"] },
  { to: "/employees", label: "Employees", icon: "👤", roles: ["admin"] },
  { to: "/audit-log", label: "Audit Log", icon: "📝", roles: ["admin"] },
  { to: "/backup", label: "Backup", icon: "💾", roles: ["admin"] },
  { to: "/notifications", label: "Notifications", icon: "🔔", roles: ["admin", "employee"] },
  { to: "/settings", label: "Settings", icon: "⚙️", roles: ["admin"] },
];

export default function Sidebar() {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ["notifications-count"],
    queryFn: async () => (await notificationApi.list()).data.data,
    refetchInterval: 60000,
  });

  const unreadCount = data?.unreadCount || 0;
  const visibleItems = navItems.filter((item) => item.roles.includes(user?.role));

  return (
    <aside className="flex min-h-screen w-64 flex-col bg-[#1a3a5c] text-white">
      <div className="border-b border-white/10 px-5 py-6">
        <h1 className="text-xl font-bold">IMS</h1>
        <p className="mt-2 text-sm text-blue-100">{user?.name}</p>
        <p className="text-xs capitalize text-blue-200">{user?.role}</p>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {visibleItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm transition ${
                isActive
                  ? "bg-white/15 font-semibold text-white"
                  : "text-blue-100 hover:bg-white/10"
              }`
            }
          >
            <span className="flex items-center gap-3">
              <span>{item.icon}</span>
              {item.label}
            </span>
            {item.to === "/notifications" && unreadCount > 0 && (
              <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold">
                {unreadCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
