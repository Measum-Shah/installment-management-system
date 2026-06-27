import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../context/AuthContext.jsx";
import { notificationApi } from "../../api/notification.api.js";

export default function Topbar({ title }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const { data } = useQuery({
    queryKey: ["notifications-count"],
    queryFn: async () => (await notificationApi.list()).data.data,
    refetchInterval: 60000,
  });

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
      <div>
        <h2 className="text-xl font-semibold text-slate-800">{title}</h2>
        <p className="text-xs text-green-600">● System Online</p>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate("/notifications")}
          className="relative rounded-lg border px-3 py-2 text-sm hover:bg-slate-50"
        >
          🔔
          {(data?.unreadCount || 0) > 0 && (
            <span className="absolute -right-1 -top-1 rounded-full bg-red-500 px-1.5 text-xs text-white">
              {data.unreadCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="rounded-lg bg-[#1a3a5c] px-4 py-2 text-sm text-white hover:bg-[#153049]"
        >
          Logout
        </button>
      </div>
    </header>
  );
}
